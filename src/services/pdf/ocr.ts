import { createWorker } from 'tesseract.js';
import { getPDFDocument } from './thumbnail';

export interface OCRResult {
  text: string;
  confidence: number;
}

export async function runOCROnPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  language: string = 'eng',
  onProgress?: (progress: number, statusText: string) => void
): Promise<{ fullText: string; pageResults: { page: number; text: string }[] }> {
  const doc = await getPDFDocument(fileOrBuffer);
  let worker: any = null;

  try {
    const total = doc.numPages;

    if (onProgress) onProgress(5, 'Initializing OCR engine...');
    worker = await createWorker(language);

    const pageResults: { page: number; text: string }[] = [];
    let fullText = '';

    for (let i = 1; i <= total; i++) {
      if (onProgress) onProgress(10 + Math.round((i / total) * 80), `Reading page ${i} of ${total}...`);

      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 }); // High res for OCR accuracy

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');

      if (!ctx) continue;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      const { data: { text } } = await worker.recognize(canvas);
      pageResults.push({ page: i, text: text.trim() });
      fullText += `--- Page ${i} ---\n${text.trim()}\n\n`;
    }

    if (onProgress) onProgress(100, 'Complete');

    return { fullText, pageResults };
  } finally {
    if (worker) {
      await worker.terminate();
    }
    doc.destroy();
  }
}
