import { readFileBytes } from '../../utils/readFile';

export interface PDFToWordOptions {
  onProgress?: (current: number, total: number, percent: number, statusText: string) => void;
  onCancel?: (cancelFn: () => void) => void;
  detectTables?: boolean;
  detectColumns?: boolean;
}

export interface PDFToWordSummary {
  pageCount: number;
  wordCount: number;
  paragraphCount: number;
  tableCount: number;
  imageCount: number;
  isScan: boolean;
  durationMs: number;
}

export interface PDFToWordResult {
  docxBlob: Blob;
  summary: PDFToWordSummary;
}

/**
 * Converts a PDF file into an editable Microsoft Word (.docx) document 100% client-side.
 * Reconstructs layout structures: paragraphs, headings, bulleted/numbered lists,
 * multi-column reading order, data tables, hyperlinks, embedded images, and page breaks.
 */
export async function convertPDFToWord(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array,
  options: PDFToWordOptions = {}
): Promise<PDFToWordResult> {
  const bytes = await readFileBytes(fileOrData);

  // If in browser Web Worker supported environment:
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

    if (options.onCancel) {
      options.onCancel(() => {
        cleanup();
        reject(new Error('Conversion was cancelled by user.'));
      });
    }

    try {
      worker = new Worker(new URL('../../workers/pdfToWord.worker.ts', import.meta.url), {
        type: 'module',
      });

      const id = Math.random().toString(36).substring(2);

      worker.onmessage = (e: MessageEvent) => {
        const data = e.data;
        if (!data) return;

        if (data.type === 'progress') {
          if (options.onProgress) {
            options.onProgress(data.current, data.total, data.percent, data.statusText);
          }
        } else if (data.type === 'success') {
          cleanup();
          const docxBytes = new Uint8Array(data.docxBytes);
          const docxBlob = new Blob([docxBytes], {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          });

          resolve({
            docxBlob,
            summary: data.summary,
          });
        } else if (data.type === 'error') {
          cleanup();
          reject(new Error(data.error || 'Failed to convert PDF to Word.'));
        }
      };

      worker.onerror = (err) => {
        cleanup();
        reject(new Error(err.message || 'Worker thread error during conversion.'));
      };

      const transferable = new Uint8Array(bytes.length);
      transferable.set(bytes);

      worker.postMessage(
        {
          id,
          fileBytes: transferable,
          options: {
            detectTables: options.detectTables ?? true,
            detectColumns: options.detectColumns ?? true,
          },
        },
        [transferable.buffer]
      );
    } catch (err: any) {
      cleanup();
      reject(new Error(err?.message || 'Failed to initialize conversion worker.'));
    }
  });
}

