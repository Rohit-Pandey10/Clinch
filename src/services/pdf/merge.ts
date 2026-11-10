import { PDFDocument } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';

export async function mergePDFs(
  files: (File | Blob | ArrayBuffer | Uint8Array)[],
  onProgress?: (current: number, total: number) => void,
  signal?: AbortSignal
): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error('At least two PDF files are required to merge.');
  }

  const mergedPdf = await PDFDocument.create();
  const totalFiles = files.length;

  for (let i = 0; i < totalFiles; i++) {
    if (signal?.aborted) {
      throw new DOMException('Operation cancelled', 'AbortError');
    }

    const bytes = await readFileBytes(files[i]);
    // Requirement 4: remove ignoreEncryption: true
    const pdf = await PDFDocument.load(bytes);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());

    for (const page of copiedPages) {
      if (signal?.aborted) {
        throw new DOMException('Operation cancelled', 'AbortError');
      }
      mergedPdf.addPage(page);
    }

    if (onProgress) {
      onProgress(i + 1, totalFiles);
    }
  }

  return await mergedPdf.save({ useObjectStreams: true });
}
