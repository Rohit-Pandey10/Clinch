import { PDFDocument } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';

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
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  const targetIndices = new Set(
    margins.pages === 'all'
      ? pages.map((_, i) => i)
      : margins.pages.map(p => p - 1)
  );

  pages.forEach((page, index) => {
    if (!targetIndices.has(index)) return;

    const { width, height } = page.getSize();
    const newX = margins.left;
    const newY = margins.bottom;
    const newWidth = Math.max(20, width - margins.left - margins.right);
    const newHeight = Math.max(20, height - margins.top - margins.bottom);

    page.setCropBox(newX, newY, newWidth, newHeight);
  });

  return await pdfDoc.save({ useObjectStreams: true });
}
