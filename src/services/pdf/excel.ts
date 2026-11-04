import * as XLSX from 'xlsx';
import { readFileBytes } from '../../utils/readFile';

export interface SheetMetadata {
  name: string;
  rowCount: number;
  colCount: number;
  isEmpty: boolean;
}

export interface ExcelToPDFOptions {
  selectedSheets?: string[];
  orientation?: 'portrait' | 'landscape' | 'auto';
  paperSize?: 'A4' | 'Letter';
  layoutMode?: 'fit' | 'split';
  repeatHeader?: boolean;
  showGridLines?: boolean;
  includePageNumbers?: boolean;
  margins?: number;
}

export interface ExcelConversionSummary {
  sheetCount: number;
  pageCount: number;
  chartsSkipped: number;
}

export interface ExcelConversionOutput {
  pdfBytes: Uint8Array;
  summary: ExcelConversionSummary;
}

function parseSpreadsheetWorkbook(bytes: Uint8Array): XLSX.WorkBook {
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // PK (xlsx)
  const isOle = bytes[0] === 0xd0 && bytes[1] === 0xcf; // OLE (xls)

  if (!isZip && !isOle) {
    try {
      const text = new TextDecoder('utf-8').decode(bytes);
      return XLSX.read(text, { type: 'string', cellDates: true, dense: true });
    } catch {
      // Fallback
    }
  }

  return XLSX.read(bytes, { type: 'array', cellDates: true, dense: true });
}

/**
 * Quickly inspects a spreadsheet file and returns sheet names and metrics.
 */
export async function parseSpreadsheetSheets(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array
): Promise<SheetMetadata[]> {
  const bytes = await readFileBytes(fileOrData);

  const workbook = parseSpreadsheetWorkbook(bytes);

  const sheets: SheetMetadata[] = [];
  const sheetNames = workbook.SheetNames || [];

  for (const name of sheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet) {
      sheets.push({ name, rowCount: 0, colCount: 0, isEmpty: true });
      continue;
    }

    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1:A1');
    const rowCount = sheet['!ref'] ? range.e.r - range.s.r + 1 : 0;
    const colCount = sheet['!ref'] ? range.e.c - range.s.c + 1 : 0;

    // Check if truly empty
    const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' }) as string[][];
    const actualRowCount = rawRows.filter(r => r && r.some(c => c !== '' && c !== null && c !== undefined)).length;

    sheets.push({
      name,
      rowCount: actualRowCount,
      colCount: actualRowCount > 0 ? colCount : 0,
      isEmpty: actualRowCount === 0,
    });
  }

  return sheets;
}

/**
 * Converts spreadsheet sheets to a paginated PDF document.
 * Runs in a dedicated Web Worker off the main UI thread with progress callbacks and cancellation.
 */
export async function convertExcelToPDF(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array,
  options: ExcelToPDFOptions,
  onProgress?: (current: number, total: number, sheetName: string, percent: number) => void,
  registerCancel?: (cancelFn: () => void) => void
): Promise<ExcelConversionOutput> {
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
      worker = new Worker(new URL('../../workers/excel.worker.ts', import.meta.url), {
        type: 'module',
      });

      const id = Math.random().toString(36).substring(2);

      worker.onmessage = (e: MessageEvent) => {
        const data = e.data;
        if (!data) return;

        if (data.type === 'progress') {
          if (onProgress) {
            onProgress(data.current, data.total, data.sheetName, data.percent);
          }
        } else if (data.type === 'success') {
          cleanup();
          resolve({
            pdfBytes: new Uint8Array(data.pdfBytes),
            summary: data.summary || {
              sheetCount: options.selectedSheets?.length || 1,
              pageCount: 1,
              chartsSkipped: 0,
            },
          });
        } else if (data.type === 'error') {
          cleanup();
          reject(new Error(data.error || 'Failed to convert spreadsheet.'));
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
          options,
        },
        [transferableBytes.buffer]
      );
    } catch (err: any) {
      cleanup();
      reject(new Error(err?.message || 'Failed to initialize conversion worker.'));
    }
  });
}
