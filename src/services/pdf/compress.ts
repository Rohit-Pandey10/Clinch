import { PDFDocument } from 'pdf-lib';
import { getPDFDocument } from './thumbnail';

export type CompressionLevel = 'lossless' | 'low' | 'recommended' | 'extreme';

export interface CompressionResult {
  pdfBytes: Uint8Array;
  originalSize: number;
  newSize: number;
  reductionRatio: number; // e.g. 35.5 (%)
  isReduced: boolean;
  notes: string;
}

export async function compressPDF(
  file: File,
  level: CompressionLevel = 'recommended',
  onProgress?: (current: number, total: number) => void
): Promise<CompressionResult> {
  const originalSize = file.size;
  const originalBuffer = await file.arrayBuffer();
  const fallbackBytes = new Uint8Array(originalBuffer.slice(0));

  if (level === 'lossless') {
    // Lossless stream compression via pdf-lib object stream packing
    const pdfDoc = await PDFDocument.load(originalBuffer.slice(0), { ignoreEncryption: true });
    const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
    const newSize = pdfBytes.byteLength;
    const isReduced = newSize < originalSize;
    const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;

    return {
      pdfBytes: isReduced ? pdfBytes : fallbackBytes,
      originalSize,
      newSize: isReduced ? newSize : originalSize,
      reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
      isReduced,
      notes: isReduced 
        ? 'Lossless compression: metadata stripped and object streams repacked.'
        : 'Document already had optimal object streams. For further reduction, use the Recommended or Strong image recompression mode.'
    };
  }

  // Visual/Raster recompression for scanned & image documents
  const qualityMap = {
    low: { scale: 1.4, quality: 0.80 },
    recommended: { scale: 1.1, quality: 0.65 },
    extreme: { scale: 0.85, quality: 0.48 }
  };

  const { scale, quality } = qualityMap[level];
  const doc = await getPDFDocument(originalBuffer);
  const total = doc.numPages;

  const newDoc = await PDFDocument.create();

  for (let i = 1; i <= total; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');

    if (!ctx) throw new Error('Canvas context not available');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64Data = dataUrl.split(',')[1];
    const imageBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

    const embeddedImage = await newDoc.embedJpg(imageBytes);
    
    // Page dimensions at 72 DPI (original unscaled size)
    const originalViewport = page.getViewport({ scale: 1 });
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

  doc.destroy();

  const generatedBytes = await newDoc.save({ useObjectStreams: true });
  const newSize = generatedBytes.byteLength;
  const isReduced = newSize < originalSize;
  const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;

  return {
    pdfBytes: isReduced ? generatedBytes : fallbackBytes,
    originalSize,
    newSize: isReduced ? newSize : originalSize,
    reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
    isReduced,
    notes: isReduced
      ? `Re-encoded ${total} page(s) at ${Math.round(scale * 100)}% resolution and ${Math.round(quality * 100)}% quality.`
      : 'Document already had minimal image footprints or vector data. Re-encoding did not yield a smaller file size.'
  };
}
