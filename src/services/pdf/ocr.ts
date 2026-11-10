import { createWorker } from 'tesseract.js';
import { getPDFDocument } from './thumbnail';
import { checkCanvasLimits } from '../../utils/capacityGuardrails';

export interface OCRResult {
  text: string;
  confidence: number;
}

export async function runOCROnPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  language: string = 'eng',
  onProgress?: (progress: number, statusText: string) => void,
  signal?: AbortSignal
): Promise<{ fullText: string; pageResults: { page: number; text: string }[] }> {
  if (signal?.aborted) {
    throw new DOMException('Operation cancelled', 'AbortError');
  }

  const doc = await getPDFDocument(fileOrBuffer);
  let worker: any = null;

  const abortHandler = () => {
    if (worker) {
      try {
        worker.terminate();
      } catch {}
    }
  };
  signal?.addEventListener('abort', abortHandler, { once: true });

  try {
    const total = doc.numPages;

    if (onProgress) onProgress(5, 'Loading local OCR engine...');

    if (signal?.aborted) {
      throw new DOMException('Operation cancelled', 'AbortError');
    }

    // Use strictly local bundled assets so no network requests leave origin
    worker = await createWorker(language, 1, {
      workerPath: '/tesseract/worker.min.js',
      corePath: '/tesseract/core',
      langPath: '/tesseract/lang',
      gzip: true,
      logger: (m) => {
        if (m.status === 'loading tesseract core') {
          if (onProgress) onProgress(10, 'Loading OCR neural core...');
        } else if (m.status === 'initializing tesseract') {
          if (onProgress) onProgress(20, 'Initializing OCR engine...');
        } else if (m.status === 'loading language traineddata') {
          if (onProgress) onProgress(30, 'Loading language model...');
        } else if (m.status === 'recognizing text') {
          const recProg = Math.round((m.progress || 0) * 100);
          if (onProgress) onProgress(35 + Math.round(recProg * 0.6), `Recognizing text (${recProg}%)...`);
        }
      },
    });

    const pageResults: { page: number; text: string }[] = [];
    let fullText = '';

    for (let i = 1; i <= total; i++) {
      if (signal?.aborted) {
        throw new DOMException('Operation cancelled', 'AbortError');
      }

      if (onProgress) onProgress(35 + Math.round(((i - 1) / total) * 60), `Rendering page ${i} of ${total}...`);

      const page = await doc.getPage(i);
      const unscaledViewport = page.getViewport({ scale: 1.0 });
      const { safeScale } = checkCanvasLimits(unscaledViewport.width, unscaledViewport.height, 2.0);
      const viewport = page.getViewport({ scale: safeScale }); // High res for OCR accuracy clamped to safe memory

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');

      if (!ctx) continue;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      if (signal?.aborted) {
        canvas.width = 0;
        canvas.height = 0;
        throw new DOMException('Operation cancelled', 'AbortError');
      }

      if (onProgress) onProgress(40 + Math.round(((i - 0.5) / total) * 60), `Recognizing text on page ${i} of ${total}...`);

      const { data: { text } } = await worker.recognize(canvas);
      
      // Explicitly free canvas memory between pages
      canvas.width = 0;
      canvas.height = 0;

      pageResults.push({ page: i, text: text.trim() });
      fullText += `--- Page ${i} ---\n${text.trim()}\n\n`;
    }

    if (onProgress) onProgress(100, 'Complete');

    return { fullText, pageResults };
  } finally {
    signal?.removeEventListener('abort', abortHandler);
    if (worker) {
      await worker.terminate();
    }
    doc.destroy();
  }
}
