import { PDFDocument, degrees } from 'pdf-lib';

export async function rotatePDFPages(
  fileOrBuffer: File | ArrayBuffer,
  rotations: Map<number, number> | number // Map of 0-based index -> extra degrees, or single uniform rotation angle
): Promise<Uint8Array> {
  const arrayBuffer = fileOrBuffer instanceof File ? await fileOrBuffer.arrayBuffer() : fileOrBuffer;
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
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

