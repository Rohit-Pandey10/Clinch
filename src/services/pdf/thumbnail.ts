import { pdfjsLib } from './pdfjsConfig';
import { getIsolatedPdfBytes } from '../../utils/readFile';
import type { PDFPageInfo } from '../../types';

export async function getPDFDocument(fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array) {
  const bytes = await getIsolatedPdfBytes(fileOrBuffer);

  const loadingTask = pdfjsLib.getDocument({
    data: bytes,
    cMapPacked: true,
  });

  return await loadingTask.promise;
}

export async function getPageCount(fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array): Promise<number> {
  const doc = await getPDFDocument(fileOrBuffer);
  try {
    return doc.numPages;
  } finally {
    doc.destroy();
  }
}

export async function renderPageThumbnail(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  pageNumber: number,
  targetWidth: number = 220
): Promise<string> {
  const doc = await getPDFDocument(fileOrBuffer);
  try {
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

    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    doc.destroy();
  }
}

export async function renderAllPageThumbnails(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  targetWidth: number = 220,
  onProgress?: (loaded: number, total: number) => void
): Promise<PDFPageInfo[]> {
  const doc = await getPDFDocument(fileOrBuffer);
  try {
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

    return pages;
  } finally {
    doc.destroy();
  }
}
