import { PDFDocument, PageSizes } from 'pdf-lib';
import JSZip from 'jszip';
import { getPDFDocument } from './thumbnail';
import { readFileBytes } from '../../utils/readFile';
import { checkCanvasLimits } from '../../utils/capacityGuardrails';

export interface ImageToPDFOptions {
  orientation: 'portrait' | 'landscape';
  pageSize: 'a4' | 'letter' | 'fit';
  margin: number; // in points
}

/**
 * Normalizes an image File into JPEG or PNG ArrayBuffer and detects format.
 */
async function getImageDataAndType(file: File): Promise<{ data: Uint8Array; type: 'jpg' | 'png' }> {
  if (file.type === 'image/jpeg' || file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg')) {
    const bytes = await readFileBytes(file);
    return { data: bytes, type: 'jpg' };
  }
  if (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) {
    const bytes = await readFileBytes(file);
    return { data: bytes, type: 'png' };
  }

  // Convert WebP, BMP, GIF, etc. via canvas
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject(new Error('Canvas context unavailable'));
      }
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob(async (blob) => {
        if (!blob) return reject(new Error('Failed to convert image'));
        const bytes = await readFileBytes(blob);
        resolve({ data: bytes, type: 'jpg' });
      }, 'image/jpeg', 0.92);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to load image: ${file.name}`));
    };
    img.src = url;
  });
}

export async function convertImagesToPDF(
  imageFiles: File[],
  options: ImageToPDFOptions,
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const total = imageFiles.length;

  for (let i = 0; i < total; i++) {
    const file = imageFiles[i];
    const { data, type } = await getImageDataAndType(file);
    const image = type === 'png' ? await pdfDoc.embedPng(data) : await pdfDoc.embedJpg(data);

    let pageWidth: number;
    let pageHeight: number;

    if (options.pageSize === 'fit') {
      pageWidth = image.width + options.margin * 2;
      pageHeight = image.height + options.margin * 2;
    } else {
      const baseSize = options.pageSize === 'letter' ? PageSizes.Letter : PageSizes.A4;
      if (options.orientation === 'landscape') {
        pageWidth = baseSize[1];
        pageHeight = baseSize[0];
      } else {
        pageWidth = baseSize[0];
        pageHeight = baseSize[1];
      }
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    // Available draw area within margin
    const availWidth = Math.max(10, pageWidth - options.margin * 2);
    const availHeight = Math.max(10, pageHeight - options.margin * 2);

    // Scale image maintaining aspect ratio
    const imgRatio = image.width / image.height;
    const boxRatio = availWidth / availHeight;

    let drawWidth: number;
    let drawHeight: number;

    if (imgRatio > boxRatio) {
      drawWidth = availWidth;
      drawHeight = availWidth / imgRatio;
    } else {
      drawHeight = availHeight;
      drawWidth = availHeight * imgRatio;
    }

    // Centered placement
    const x = options.margin + (availWidth - drawWidth) / 2;
    const y = options.margin + (availHeight - drawHeight) / 2;

    page.drawImage(image, {
      x,
      y,
      width: drawWidth,
      height: drawHeight,
    });

    if (onProgress) {
      onProgress(i + 1, total);
    }
  }

  return await pdfDoc.save({ useObjectStreams: true });
}

export interface RenderedPageImage {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
}

export async function convertPDFToImages(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.9,
  scale: number = 1.5,
  onProgress?: (current: number, total: number) => void,
  signal?: AbortSignal
): Promise<RenderedPageImage[]> {
  if (signal?.aborted) {
    throw new DOMException('Operation cancelled', 'AbortError');
  }
  const doc = await getPDFDocument(fileOrBuffer);
  try {
    const total = doc.numPages;
    const results: RenderedPageImage[] = [];

    for (let i = 1; i <= total; i++) {
      if (signal?.aborted) {
        throw new DOMException('Operation cancelled', 'AbortError');
      }
      const page = await doc.getPage(i);
      const unscaledViewport = page.getViewport({ scale: 1.0 });
      const { safeScale } = checkCanvasLimits(unscaledViewport.width, unscaledViewport.height, scale);
      const viewport = page.getViewport({ scale: safeScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Canvas 2D context not available');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      const dataUrl = canvas.toDataURL(format, quality);
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b || new Blob()), format, quality);
      });

      // Free canvas backing memory immediately to prevent mobile/Safari memory exhaustion
      canvas.width = 0;
      canvas.height = 0;

      results.push({
        pageNumber: i,
        blob,
        dataUrl,
      });

      if (onProgress) {
        onProgress(i, total);
      }
    }

    return results;
  } finally {
    doc.destroy();
  }
}

export async function packageImagesAsZip(
  images: RenderedPageImage[],
  baseName: string = 'document',
  formatExt: string = 'jpg'
): Promise<Blob> {
  const zip = new JSZip();
  images.forEach((img) => {
    const filename = `${baseName}_page_${String(img.pageNumber).padStart(3, '0')}.${formatExt}`;
    zip.file(filename, img.blob);
  });
  return await zip.generateAsync({ type: 'blob' });
}
