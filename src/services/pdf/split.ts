import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { readFileBytes } from '../../utils/readFile';

/**
 * Parses a page range string such as "1-5, 8, 11-14" into 1-based page numbers.
 */
export function parsePageRangeString(rangeStr: string, maxPages: number): number[] {
  const clean = rangeStr.replace(/\s+/g, '');
  if (!clean) return [];

  const parts = clean.split(',');
  const pageSet = new Set<number>();

  for (const part of parts) {
    if (!part) continue;
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);

      if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
        throw new Error(`Invalid page range expression: "${part}". Ensure numbers are valid and start <= end.`);
      }

      for (let p = start; p <= Math.min(end, maxPages); p++) {
        pageSet.add(p);
      }
    } else {
      const page = parseInt(part, 10);
      if (isNaN(page) || page < 1 || page > maxPages) {
        throw new Error(`Page number "${part}" is out of bounds (1-${maxPages}).`);
      }
      pageSet.add(page);
    }
  }

  return Array.from(pageSet).sort((a, b) => a - b);
}

/**
 * Parses comma-separated ranges for multi-document split: "1-5, 6-10"
 * Returns array of arrays of 1-based page numbers.
 */
export function parseMultiRangeGroups(rangeStr: string, maxPages: number): number[][] {
  const parts = rangeStr.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length === 0) return [];

  return parts.map(part => parsePageRangeString(part, maxPages));
}

/**
 * Extract selected pages into a single merged PDF.
 */
export async function extractPagesToSinglePDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  pageNumbers: number[], // 1-based
  signal?: AbortSignal
): Promise<Uint8Array> {
  if (signal?.aborted) {
    throw new DOMException('Operation cancelled', 'AbortError');
  }

  const bytes = await readFileBytes(fileOrBuffer);
  // Requirement 4: remove ignoreEncryption: true
  const srcDoc = await PDFDocument.load(bytes);
  const newDoc = await PDFDocument.create();

  const zeroBasedIndices = pageNumbers.map(p => p - 1);
  const copiedPages = await newDoc.copyPages(srcDoc, zeroBasedIndices);

  for (const page of copiedPages) {
    if (signal?.aborted) {
      throw new DOMException('Operation cancelled', 'AbortError');
    }
    newDoc.addPage(page);
  }

  return await newDoc.save({ useObjectStreams: true });
}

/**
 * Split every selected page or page group into individual PDF files packaged in a ZIP.
 */
export async function splitPDFToZip(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  pageGroups: number[][], // array of 1-based page numbers per file
  baseName: string = 'document',
  onProgress?: (current: number, total: number) => void,
  signal?: AbortSignal
): Promise<Blob> {
  if (signal?.aborted) {
    throw new DOMException('Operation cancelled', 'AbortError');
  }

  const bytes = await readFileBytes(fileOrBuffer);
  // Requirement 4: remove ignoreEncryption: true
  const srcDoc = await PDFDocument.load(bytes);
  const zip = new JSZip();

  const total = pageGroups.length;
  for (let i = 0; i < total; i++) {
    if (signal?.aborted) {
      throw new DOMException('Operation cancelled', 'AbortError');
    }

    const group = pageGroups[i];
    if (group.length === 0) continue;

    const newDoc = await PDFDocument.create();
    const zeroBasedIndices = group.map(p => p - 1);
    const copiedPages = await newDoc.copyPages(srcDoc, zeroBasedIndices);

    for (const page of copiedPages) {
      if (signal?.aborted) {
        throw new DOMException('Operation cancelled', 'AbortError');
      }
      newDoc.addPage(page);
    }

    const pdfBytes = await newDoc.save({ useObjectStreams: true });
    const rangeLabel = group.length === 1 ? `page_${group[0]}` : `pages_${group[0]}-${group[group.length - 1]}`;
    zip.file(`${baseName}_${rangeLabel}.pdf`, pdfBytes);

    if (onProgress) {
      onProgress(i + 1, total);
    }
  }

  return await zip.generateAsync({ type: 'blob' });
}
