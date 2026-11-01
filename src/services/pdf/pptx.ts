import { readFileBytes } from '../../utils/readFile';
import { SkippedElementsSummary } from '../../workers/pptx.worker';

export interface PptxConversionResult {
  pdfBytes: Uint8Array;
  slideCount: number;
  skippedElements: SkippedElementsSummary;
}

/**
 * Converts a PowerPoint presentation (.pptx) into a paginated PDF document.
 * Runs locally inside a dedicated Web Worker off the main UI thread with progress reporting and cancellation.
 */
export async function convertPptxToPDF(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array,
  onProgress?: (currentSlide: number, totalSlides: number, percent: number) => void,
  registerCancel?: (cancelFn: () => void) => void
): Promise<PptxConversionResult> {
  const bytes = await readFileBytes(fileOrData);

  return new Promise((resolve, reject) => {
    let worker: Worker | null = null;
    let isTerminated = false;

    const cleanup = () => {
      if (worker && !isTerminated) {
        isTerminated = true;
        worker.terminate();
        worker = null;
      }
    };

    if (registerCancel) {
      registerCancel(() => {
        cleanup();
        reject(new Error('Conversion was cancelled by user.'));
      });
    }

    try {
      worker = new Worker(new URL('../../workers/pptx.worker.ts', import.meta.url), {
        type: 'module',
      });

      const id = Math.random().toString(36).substring(2);

      worker.onmessage = (e: MessageEvent) => {
        const data = e.data;
        if (!data) return;

        if (data.type === 'progress') {
          if (onProgress) {
            onProgress(data.current, data.total, data.percent);
          }
        } else if (data.type === 'success') {
          cleanup();
          resolve({
            pdfBytes: new Uint8Array(data.pdfBytes),
            slideCount: data.slideCount,
            skippedElements: data.skippedElements,
          });
        } else if (data.type === 'error') {
          cleanup();
          reject(new Error(data.error || 'Failed to convert presentation to PDF.'));
        }
      };

      worker.onerror = (err) => {
        cleanup();
        reject(new Error(err.message || 'Worker thread execution error.'));
      };

      // Transfer fresh isolated buffer to worker
      const transferableBytes = new Uint8Array(bytes.length);
      transferableBytes.set(bytes);

      worker.postMessage(
        {
          id,
          fileBytes: transferableBytes,
        },
        [transferableBytes.buffer]
      );
    } catch (err: any) {
      cleanup();
      reject(new Error(err?.message || 'Failed to initialize PowerPoint conversion worker.'));
    }
  });
}

