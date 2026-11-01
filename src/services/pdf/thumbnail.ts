import { pdfjsLib } from './pdfjsConfig';
import type { PDFPageInfo } from '../../types';

export async function getPDFDocument(fileOrBuffer: File | ArrayBuffer) {
  const data = fileOrBuffer instanceof File 
    ? await fileOrBuffer.arrayBuffer() 
    : fileOrBuffer;

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(data.slice(0)),
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/',
    cMapPacked: true,
  });

  return await loadingTask.promise;
}

export async function getPageCount(fileOrBuffer: File | ArrayBuffer): Promise<number> {
  const doc = await getPDFDocument(fileOrBuffer);
  const count = doc.numPages;
  doc.destroy();
  return count;
}

export async function renderPageThumbnail(
  fileOrBuffer: File | ArrayBuffer,
  pageNumber: number,
  targetWidth: number = 220
): Promise<string> {
  const doc = await getPDFDocument(fileOrBuffer);
  const page = await doc.getPage(pageNumber);

  const initialViewport = page.getViewport({ scale: 1 });
  const scale = targetWidth / initialViewport.width;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas 2D context not available');
  }

  // Draw clean white background first
  context.fillStyle = '#FFFFFF';
  context.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: context,
    viewport: viewport,
  }).promise;

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  doc.destroy();
  return dataUrl;
}

export async function renderAllPageThumbnails(
  fileOrBuffer: File | ArrayBuffer,
  targetWidth: number = 220,
  onProgress?: (loaded: number, total: number) => void
): Promise<PDFPageInfo[]> {
  const doc = await getPDFDocument(fileOrBuffer);
  const total = doc.numPages;
  const pages: PDFPageInfo[] = [];

  for (let i = 1; i <= total; i++) {
    const page = await doc.getPage(i);
    const initialViewport = page.getViewport({ scale: 1 });
    const scale = targetWidth / initialViewport.width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const context = canvas.getContext('2d');

    if (context) {
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({
        canvasContext: context,
        viewport,
      }).promise;

      pages.push({
        pageNumber: i,
        rotation: 0,
        originalIndex: i - 1,
        thumbnailUrl: canvas.toDataURL('image/jpeg', 0.82),
        width: initialViewport.width,
        height: initialViewport.height,
      });
    }

    if (onProgress) {
      onProgress(i, total);
    }
  }

  doc.destroy();
  return pages;
}
