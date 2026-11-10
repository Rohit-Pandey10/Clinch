import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';
import { getPageFrame } from './geometry';

export interface PageNumberOptions {
  position: 'top' | 'bottom';
  align: 'left' | 'center' | 'right';
  startFrom: number;
  format: 'simple' | 'page_of_total' | 'page_n';
  fontSize: number;
  margin: number;
  pages: 'all' | number[]; // 'all' or 1-based page numbers
}

export async function addPageNumbersToPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  options: PageNumberOptions
): Promise<Uint8Array> {
  const bytes = await readFileBytes(fileOrBuffer);
  // Requirement 4: remove ignoreEncryption: true
  const pdfDoc = await PDFDocument.load(bytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const color = rgb(0.2, 0.2, 0.2); // subtle dark gray

  const pages = pdfDoc.getPages();
  const totalPages = pages.length;
  const targetIndices = new Set(
    options.pages === 'all'
      ? pages.map((_, i) => i)
      : options.pages.map(p => p - 1)
  );

  let currentNumber = options.startFrom;

  pages.forEach((page, index) => {
    if (!targetIndices.has(index)) {
      return;
    }

    // Requirement 3: Use getPageFrame(page) to respect CropBox, rotation, and non-zero origins
    const frame = getPageFrame(page);

    let text = `${currentNumber}`;
    if (options.format === 'page_of_total') {
      text = `Page ${currentNumber} of ${totalPages}`;
    } else if (options.format === 'page_n') {
      text = `Page ${currentNumber}`;
    }

    const textWidth = font.widthOfTextAtSize(text, options.fontSize);
    const textHeight = font.heightAtSize(options.fontSize);

    // Calculate X within frame
    let x = frame.x + options.margin;
    if (options.align === 'center') {
      x = frame.x + (frame.width - textWidth) / 2;
    } else if (options.align === 'right') {
      x = frame.x + frame.width - options.margin - textWidth;
    }

    // Calculate Y within frame
    let y = frame.y + options.margin;
    if (options.position === 'top') {
      y = frame.y + frame.height - options.margin - textHeight;
    }

    page.drawText(text, {
      x,
      y,
      size: options.fontSize,
      font,
      color,
    });

    currentNumber++;
  });

  return await pdfDoc.save({ useObjectStreams: true });
}
