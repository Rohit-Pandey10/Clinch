import { Document, Paragraph, TextRun, Packer, HeadingLevel } from 'docx';
import mammoth from 'mammoth';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getPDFDocument } from './thumbnail';
import { readFileBytes } from '../../utils/readFile';
import { convertPDFToWord as convertPDFToWordService } from './pdfToWord';

/**
 * Extracts text content from each page of a PDF and packages it into a styled DOCX.
 */
export async function convertPDFToWord(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  const result = await convertPDFToWordService(fileOrBuffer, {
    onProgress: (curr, tot) => {
      if (onProgress) onProgress(curr, tot);
    },
  });
  return result.docxBlob;
}

/**
 * Client-side Word (.docx) to PDF conversion using mammoth text extraction & pdf-lib layout engine.
 */
export async function convertWordToPDF(
  file: File,
  onProgress?: (percent: number) => void
): Promise<Uint8Array> {
  const bytes = await readFileBytes(file);
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

  if (onProgress) onProgress(20);
  const result = await mammoth.extractRawText({ arrayBuffer });
  const rawText = result.value;

  if (onProgress) onProgress(50);

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4 width
  const pageHeight = 841.89; // A4 height
  const margin = 50;
  const contentWidth = pageWidth - margin * 2;
  const fontSize = 11;
  const lineHeight = 16;

  const rawLines = rawText.split('\n');
  const wrappedLines: { text: string; isHeading?: boolean }[] = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      wrappedLines.push({ text: '' });
      continue;
    }

    // Basic heuristic for section heading
    const isHeading = trimmed.length < 50 && (rawLine === rawLine.toUpperCase() || /^[0-9]+\.\s/.test(trimmed));

    // Word wrap
    const words = trimmed.split(' ');
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const activeFont = isHeading ? fontBold : font;
      const testWidth = activeFont.widthOfTextAtSize(testLine, fontSize);

      if (testWidth > contentWidth && currentLine) {
        wrappedLines.push({ text: currentLine, isHeading });
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      wrappedLines.push({ text: currentLine, isHeading });
    }
  }

  if (onProgress) onProgress(75);

  let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - margin;

  for (const item of wrappedLines) {
    if (cursorY < margin + lineHeight) {
      currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - margin;
    }

    if (!item.text) {
      cursorY -= lineHeight * 0.7;
      continue;
    }

    const activeFont = item.isHeading ? fontBold : font;
    const activeColor = item.isHeading ? rgb(0.1, 0.1, 0.1) : rgb(0.15, 0.15, 0.15);

    currentPage.drawText(item.text, {
      x: margin,
      y: cursorY - fontSize,
      size: fontSize,
      font: activeFont,
      color: activeColor,
    });

    cursorY -= lineHeight;
  }

  if (onProgress) onProgress(100);

  return await pdfDoc.save({ useObjectStreams: true });
}

