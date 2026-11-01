import { PDFDocument, PDFName, PDFRawStream, PDFNumber } from 'pdf-lib';
import { getPDFDocument } from './thumbnail';
import { readFileBytes } from '../../utils/readFile';

export type CompressionMode = 'keep_text' | 'maximum';
export type CompressionLevel = 'low' | 'recommended' | 'extreme';

export interface CompressionResult {
  pdfBytes: Uint8Array;
  originalSize: number;
  newSize: number;
  reductionRatio: number; // e.g. 35.5 (%)
  isReduced: boolean;
  notes: string;
}

export interface CompressOptions {
  mode?: CompressionMode;
  level?: CompressionLevel;
  onProgress?: (current: number, total: number) => void;
  signal?: AbortSignal;
}

/**
 * Attempts to recompress an individual image stream (e.g. JPEG) in-memory
 * without modifying the enclosing PDF document or any text streams.
 */
async function recompressImageStream(rawBytes: Uint8Array, quality: number = 0.65): Promise<Uint8Array | null> {
  if (rawBytes.length < 1000) return null; // Skip tiny thumbnails/glyphs

  try {
    if (typeof createImageBitmap !== 'undefined') {
      const blob = new Blob([rawBytes as any]);
      const bitmap = await createImageBitmap(blob);
      const canvas = typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(bitmap.width, bitmap.height)
        : document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        bitmap.close();
        return null;
      }
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();

      let recompressed: Uint8Array;
      if ('convertToBlob' in canvas) {
        const outBlob = await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/jpeg', quality });
        recompressed = await readFileBytes(outBlob);
      } else {
        const dataUrl = (canvas as HTMLCanvasElement).toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        recompressed = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      }

      if (recompressed.byteLength < rawBytes.byteLength) {
        return recompressed;
      }
    }
  } catch {
    // Unsupported image format or decode error, safely keep original stream
  }
  return null;
}

/**
 * Analyzes whether a document is text-heavy to warn users if rasterizing would discard selectable text.
 */
export async function detectTextHeavy(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array
): Promise<{ isTextHeavy: boolean; charCount: number }> {
  try {
    const doc = await getPDFDocument(fileOrBuffer);
    try {
      const pagesToScan = Math.min(doc.numPages, 3);
      let charCount = 0;
      for (let i = 1; i <= pagesToScan; i++) {
        const page = await doc.getPage(i);
        const textContent = await page.getTextContent();
        for (const item of textContent.items) {
          if ('str' in item) {
            charCount += (item as any).str.trim().length;
          }
        }
      }
      return {
        isTextHeavy: charCount > 120,
        charCount,
      };
    } finally {
      doc.destroy();
    }
  } catch {
    return { isTextHeavy: false, charCount: 0 };
  }
}

export async function compressPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  options: CompressOptions
): Promise<CompressionResult> {
  const { mode = 'keep_text', level = 'recommended', onProgress, signal } = options;
  const originalBytes = await readFileBytes(fileOrBuffer);
  const originalSize = originalBytes.byteLength;

  if (signal?.aborted) {
    throw new Error('Operation cancelled by user.');
  }

  // MODE A: "Keep text selectable" (Lossless stream & image recompression without rasterizing pages)
  if (mode === 'keep_text') {
    if (onProgress) onProgress(20, 100);

    const pdfDoc = await PDFDocument.load(originalBytes, { ignoreEncryption: true });
    let imagesRecompressed = 0;

    for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
      if (signal?.aborted) throw new Error('Operation cancelled by user.');

      if (obj instanceof PDFRawStream) {
        const subtype = obj.dict.get(PDFName.of('Subtype'));
        if (subtype === PDFName.of('Image')) {
          const recompressed = await recompressImageStream(obj.contents, 0.65);
          if (recompressed && recompressed.byteLength < obj.contents.byteLength) {
            (obj as any).contents = recompressed;
            obj.dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
            obj.dict.set(PDFName.of('Length'), PDFNumber.of(recompressed.byteLength));
            imagesRecompressed++;
          }
        }
      }
    }

    if (onProgress) onProgress(70, 100);
    let generatedBytes = await pdfDoc.save({ useObjectStreams: true });

    // Try additional qpdf lossless object stream compression if available
    try {
      const { getPdfToolkit } = await import('./protect');
      const toolkit = await getPdfToolkit();
      const qpdfOptimized = await toolkit.compress(generatedBytes);
      if (qpdfOptimized.byteLength < generatedBytes.byteLength) {
        generatedBytes = qpdfOptimized;
      }
    } catch {
      // Use pdf-lib object stream output
    }

    if (onProgress) onProgress(100, 100);

    const newSize = generatedBytes.byteLength;
    const isReduced = newSize < originalSize;
    const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;

    return {
      pdfBytes: isReduced ? generatedBytes : originalBytes,
      originalSize,
      newSize: isReduced ? newSize : originalSize,
      reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
      isReduced,
      notes: isReduced
        ? `Preserved 100% of selectable text and fonts. Recompressed ${imagesRecompressed} image(s) and packed object streams. Saved ${parseFloat(reductionRatio.toFixed(1))}% of original size.`
        : 'This document contains mostly vector text or already-optimized data. Recompressing streams without converting text to images did not reduce file size. The original file has been preserved to avoid unnecessary bloat.',
    };
  }

  // MODE B: "Maximum compression (scanned documents)" (Full-page canvas rasterization)
  const presets: Record<CompressionLevel, { scale: number; quality: number; label: string }> = {
    low: { scale: 1.5, quality: 0.80, label: 'Low (1.5x scale, 80% JPEG)' },
    recommended: { scale: 1.25, quality: 0.60, label: 'Recommended (1.25x scale, 60% JPEG)' },
    extreme: { scale: 1.0, quality: 0.40, label: 'Extreme (1.0x scale, 40% JPEG)' },
  };

  const { scale, quality, label } = presets[level];
  const doc = await getPDFDocument(originalBytes);

  try {
    const total = doc.numPages;
    const newDoc = await PDFDocument.create();

    for (let i = 1; i <= total; i++) {
      if (signal?.aborted) {
        throw new Error('Compression cancelled by user.');
      }

      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale });

      const canvas = typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height)))
        : document.createElement('canvas');

      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context not available for compression');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx as any,
        viewport,
      }).promise;

      let imageBytes: Uint8Array;
      if ('convertToBlob' in canvas) {
        const blob = await (canvas as OffscreenCanvas).convertToBlob({
          type: 'image/jpeg',
          quality,
        });
        imageBytes = await readFileBytes(blob);
      } else {
        const dataUrl = (canvas as HTMLCanvasElement).toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        imageBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      }

      const embeddedImage = await newDoc.embedJpg(imageBytes);

      // Preserve original page dimensions at 72 DPI (scale 1.0)
      const originalViewport = page.getViewport({ scale: 1.0 });
      const newPage = newDoc.addPage([originalViewport.width, originalViewport.height]);

      newPage.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: originalViewport.width,
        height: originalViewport.height,
      });

      if (onProgress) {
        onProgress(i, total);
      }
    }

    const generatedBytes = await newDoc.save({ useObjectStreams: true });
    const newSize = generatedBytes.byteLength;
    const isReduced = newSize < originalSize;
    const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;

    return {
      pdfBytes: isReduced ? generatedBytes : originalBytes,
      originalSize,
      newSize: isReduced ? newSize : originalSize,
      reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
      isReduced,
      notes: isReduced
        ? `Compressed ${total} page(s) using ${label}. Saved ${parseFloat(reductionRatio.toFixed(1))}% of original size. (Pages are converted to images; text is not selectable).`
        : 'The re-compressed output was larger than the original document. The original file has been preserved to avoid unnecessary bloat.',
    };
  } finally {
    doc.destroy();
  }
}
