import { PDFDocument } from 'pdf-lib';
import { getPDFDocument } from './thumbnail';
import { readFileBytes } from '../../utils/readFile';

export type CompressionLevel = 'low' | 'recommended' | 'extreme';

export interface CompressionResult {
  pdfBytes: Uint8Array;
  originalSize: number;
  newSize: number;
  reductionRatio: number; // e.g. 35.5 (%)
  isReduced: boolean;
  notes: string;
}

export interface CompressOptions {
  level: CompressionLevel;
  onProgress?: (current: number, total: number) => void;
  signal?: AbortSignal;
}

export async function compressPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  options: CompressOptions
): Promise<CompressionResult> {
  const { level = 'recommended', onProgress, signal } = options;
  const originalBytes = await readFileBytes(fileOrBuffer);
  const originalSize = originalBytes.byteLength;

  if (signal?.aborted) {
    throw new Error('Operation cancelled by user.');
  }

  // Exact presets per Step 2:
  // Low: scale 1.5, JPEG 0.8
  // Recommended: scale 1.25, JPEG 0.6
  // Extreme: scale 1.0, JPEG 0.4
  const presets: Record<CompressionLevel, { scale: number; quality: number; label: string }> = {
    low: { scale: 1.5, quality: 0.80, label: 'Low (1.5x scale, 80% JPEG)' },
    recommended: { scale: 1.25, quality: 0.60, label: 'Recommended (1.25x scale, 60% JPEG)' },
    extreme: { scale: 1.0, quality: 0.40, label: 'Extreme (1.0x scale, 40% JPEG)' },
  };

  const { scale, quality, label } = presets[level];
  const doc = await getPDFDocument(originalBytes);

  try {
    const total = doc.numPages;
    const newDoc = await PDFDocument.create();

    for (let i = 1; i <= total; i++) {
      if (signal?.aborted) {
        throw new Error('Compression cancelled by user.');
      }

      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale });

      // Use OffscreenCanvas where supported for performance, fallback to document.createElement
      const canvas = typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height)))
        : document.createElement('canvas');

      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context not available for compression');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx as any,
        viewport,
      }).promise;

      let imageBytes: Uint8Array;
      if ('convertToBlob' in canvas) {
        const blob = await (canvas as OffscreenCanvas).convertToBlob({
          type: 'image/jpeg',
          quality,
        });
        const arrayBuffer = await blob.arrayBuffer();
        imageBytes = new Uint8Array(arrayBuffer);
      } else {
        const dataUrl = (canvas as HTMLCanvasElement).toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        imageBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      }

      const embeddedImage = await newDoc.embedJpg(imageBytes);

      // Preserve original page dimensions at 72 DPI (scale 1.0)
      const originalViewport = page.getViewport({ scale: 1.0 });
      const newPage = newDoc.addPage([originalViewport.width, originalViewport.height]);

      newPage.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: originalViewport.width,
        height: originalViewport.height,
      });

      if (onProgress) {
        onProgress(i, total);
      }
    }

    const generatedBytes = await newDoc.save({ useObjectStreams: true });
    const newSize = generatedBytes.byteLength;
    const isReduced = newSize < originalSize;
    const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;

    return {
      pdfBytes: isReduced ? generatedBytes : originalBytes,
      originalSize,
      newSize: isReduced ? newSize : originalSize,
      reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
      isReduced,
      notes: isReduced
        ? `Compressed ${total} page(s) using ${label}. Saved ${parseFloat(reductionRatio.toFixed(1))}% of original size.`
        : 'The re-compressed output was larger than the original document. The original file has been preserved to avoid unnecessary bloat.',
    };
  } finally {
    doc.destroy();
  }
}
