import { PDFDocument } from 'pdf-lib';

export interface PDFMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string[];
  producer?: string;
  creator?: string;
  creationDate?: Date;
  modificationDate?: Date;
  pageCount: number;
}

export async function readPDFMetadata(fileOrBuffer: File | ArrayBuffer): Promise<PDFMetadata> {
  const arrayBuffer = fileOrBuffer instanceof File ? await fileOrBuffer.arrayBuffer() : fileOrBuffer;
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

  return {
    title: pdfDoc.getTitle() || '',
    author: pdfDoc.getAuthor() || '',
    subject: pdfDoc.getSubject() || '',
    keywords: pdfDoc.getKeywords() ? pdfDoc.getKeywords()?.split(/[,;]\s*/) : [],
    producer: pdfDoc.getProducer() || '',
    creator: pdfDoc.getCreator() || '',
    creationDate: pdfDoc.getCreationDate(),
    modificationDate: pdfDoc.getModificationDate(),
    pageCount: pdfDoc.getPageCount(),
  };
}

export async function updatePDFMetadata(
  fileOrBuffer: File | ArrayBuffer,
  metadata: Partial<PDFMetadata>
): Promise<Uint8Array> {
  const arrayBuffer = fileOrBuffer instanceof File ? await fileOrBuffer.arrayBuffer() : fileOrBuffer;
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

  if (metadata.title !== undefined) pdfDoc.setTitle(metadata.title);
  if (metadata.author !== undefined) pdfDoc.setAuthor(metadata.author);
  if (metadata.subject !== undefined) pdfDoc.setSubject(metadata.subject);
  if (metadata.keywords !== undefined) pdfDoc.setKeywords(metadata.keywords);
  if (metadata.producer !== undefined) pdfDoc.setProducer(metadata.producer);
  if (metadata.creator !== undefined) pdfDoc.setCreator(metadata.creator);

  pdfDoc.setModificationDate(new Date());

  return await pdfDoc.save({ useObjectStreams: true });
}

