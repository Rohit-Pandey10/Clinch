import { PDFDocument, degrees } from 'pdf-lib';

export interface PageConfig {
  originalIndex: number; // 0-based index from source document
  rotation: number;      // degrees to add (0, 90, 180, 270)
}

export async function organizePDF(
  fileOrBuffer: File | ArrayBuffer,
  pageConfigs: PageConfig[]
): Promise<Uint8Array> {
  if (pageConfigs.length === 0) {
    throw new Error('The organized document must contain at least one page.');
  }

  const arrayBuffer = fileOrBuffer instanceof File ? await fileOrBuffer.arrayBuffer() : fileOrBuffer;
  const srcDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const newDoc = await PDFDocument.create();

  for (const config of pageConfigs) {
    const [copiedPage] = await newDoc.copyPages(srcDoc, [config.originalIndex]);
    const currentAngle = copiedPage.getRotation().angle;
    const finalAngle = (currentAngle + config.rotation + 360) % 360;
    copiedPage.setRotation(degrees(finalAngle));
    newDoc.addPage(copiedPage);
  }

  return await newDoc.save({ useObjectStreams: true });
}

