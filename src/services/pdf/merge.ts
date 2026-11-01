import { PDFDocument } from 'pdf-lib';

export async function mergePDFs(
  files: (File | ArrayBuffer)[],
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error('At least two PDF files are required to merge.');
  }

  const mergedPdf = await PDFDocument.create();
  const totalFiles = files.length;

  for (let i = 0; i < totalFiles; i++) {
    const file = files[i];
    const arrayBuffer = file instanceof File ? await file.arrayBuffer() : file;

    const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());

    for (const page of copiedPages) {
      mergedPdf.addPage(page);
    }

    if (onProgress) {
      onProgress(i + 1, totalFiles);
    }
  }

  return await mergedPdf.save({ useObjectStreams: true });
}

