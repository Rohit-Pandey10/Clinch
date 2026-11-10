import { PDFDocument, degrees } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';

export interface PageConfig {
  originalIndex: number; // 0-based index from source document
  rotation: number;      // degrees to add (0, 90, 180, 270)
}

export async function organizePDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  pageConfigs: PageConfig[],
  onProgress?: (current: number, total: number) => void,
  signal?: AbortSignal
): Promise<Uint8Array> {
  if (pageConfigs.length === 0) {
    throw new Error('The organized document must contain at least one page.');
  }

  if (signal?.aborted) {
    throw new DOMException('Operation cancelled', 'AbortError');
  }

  const bytes = await readFileBytes(fileOrBuffer);
  // Requirement 4: remove ignoreEncryption: true
  const srcDoc = await PDFDocument.load(bytes);
  const newDoc = await PDFDocument.create();

  const total = pageConfigs.length;
  for (let i = 0; i < total; i++) {
    if (signal?.aborted) {
      throw new DOMException('Operation cancelled', 'AbortError');
    }

    const config = pageConfigs[i];
    const [copiedPage] = await newDoc.copyPages(srcDoc, [config.originalIndex]);
    const currentAngle = copiedPage.getRotation().angle;
    const finalAngle = (currentAngle + config.rotation + 360) % 360;
    copiedPage.setRotation(degrees(finalAngle));
    newDoc.addPage(copiedPage);

    if (onProgress) {
      onProgress(i + 1, total);
    }
  }

  return await newDoc.save({ useObjectStreams: true });
}
