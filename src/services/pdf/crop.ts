import { PDFDocument } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';
import { getPageFrame } from './geometry';

export interface CropMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
  pages: 'all' | number[];
}

export async function cropPDFPages(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  margins: CropMargins
): Promise<Uint8Array> {
  const bytes = await readFileBytes(fileOrBuffer);
  // Requirement 4: remove ignoreEncryption: true
  const pdfDoc = await PDFDocument.load(bytes);
  const pages = pdfDoc.getPages();

  const targetIndices = new Set(
    margins.pages === 'all'
      ? pages.map((_, i) => i)
      : margins.pages.map(p => p - 1)
  );

  pages.forEach((page, index) => {
    if (!targetIndices.has(index)) return;

    // Requirement 3: Use getPageFrame(page) to compute crop bounds relative to existing frame
    const frame = getPageFrame(page);
    const newX = frame.x + margins.left;
    const newY = frame.y + margins.bottom;
    const newWidth = Math.max(20, frame.width - margins.left - margins.right);
    const newHeight = Math.max(20, frame.height - margins.top - margins.bottom);

    page.setCropBox(newX, newY, newWidth, newHeight);
  });

  return await pdfDoc.save({ useObjectStreams: true });
}
