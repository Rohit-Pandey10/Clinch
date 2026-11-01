import { PDFDocument, degrees } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';

export async function rotatePDFPages(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  rotations: Map<number, number> | number // Map of 0-based index -> extra degrees, or single uniform rotation angle
): Promise<Uint8Array> {
  const bytes = await readFileBytes(fileOrBuffer);
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  pages.forEach((page, index) => {
    const extra = typeof rotations === 'number' 
      ? rotations 
      : (rotations.get(index) || 0);

    if (extra !== 0) {
      const currentRotation = page.getRotation().angle;
      const newAngle = (currentRotation + extra + 360) % 360;
      page.setRotation(degrees(newAngle));
    }
  });

  return await pdfDoc.save({ useObjectStreams: true });
}
