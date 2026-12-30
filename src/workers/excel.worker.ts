import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {
  columnIndexToLetter,
  detectSpreadsheetFormat,
  formatCellValue,
  friendlySpreadsheetError,
  getPageDimensions,
  hasSolidFill,
  paginateColumns,
  parseExcelColor,
  parseRangeRef,
  relativeLuminance,
  resolveSheetOrientation,
  segmentUnicodeRuns,
  stripUnsupportedEmoji,
  stripUtf8Bom,
  wrapTextLines,
  type ExcelToPDFOptions,
  type TextScript,
} from '../services/pdf/excel';

export interface ExcelWorkerRequest {
  id: string;
  fileBytes: Uint8Array;
  options: ExcelToPDFOptions;
}

export type ExcelWorkerMessage =
  | { type: 'progress'; current: number; total: number; sheetName: string; percent: number }
  | {
      type: 'success';
      id: string;
      pdfBytes: Uint8Array;
      summary?: { sheetCount: number; pageCount: number; chartsSkipped: number };
    }
  | { type: 'error'; id: string; error: string };

interface MergeInfo {
  isMaster: boolean;
  startR: number;
  endR: number;
  startC: number;
  endC: number;
}

interface FontBundle {
  sans: PDFFont;
  sansBold: PDFFont;
  sansItalic: PDFFont;
  sansBoldItalic: PDFFont;
  serif: PDFFont;
  serifBold: PDFFont;
  serifItalic: PDFFont;
  mono: PDFFont;
  monoBold: PDFFont;
  getUnicodeFont: (script: TextScript) => Promise<PDFFont | null>;
}

const ctx: Worker = self as any;

const FALLBACK_FONT_FILES: Record<Exclude<TextScript, 'latin'>, string> = {
  devanagari: '/fonts/NotoSansDevanagari-Regular.woff',
  arabic: '/fonts/NotoSansArabic-Regular.woff',
  cjk: '/fonts/NotoSansSC-Regular.woff',
};

async function loadFontBytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

function getCellFont(fontInfo: any, fonts: FontBundle): PDFFont {
  const name = String(fontInfo?.name || '').toLowerCase();
  const bold = !!fontInfo?.bold;
  const italic = !!fontInfo?.italic;

  if (name.includes('times') || name.includes('cambria') || name.includes('georgia') || name.includes('serif')) {
    if (bold) return fonts.serifBold;
    if (italic) return fonts.serifItalic;
    return fonts.serif;
  }
  if (name.includes('courier') || name.includes('consolas') || name.includes('mono') || name.includes('menlo')) {
    if (bold) return fonts.monoBold;
    return fonts.mono;
  }
  if (bold && italic) return fonts.sansBoldItalic;
  if (bold) return fonts.sansBold;
  if (italic) return fonts.sansItalic;
  return fonts.sans;
}

function safeMeasureText(font: PDFFont, text: string, size: number): number {
  if (!text) return 0;
  try {
    return font.widthOfTextAtSize(text, size);
  } catch {
    return Array.from(text).length * (size * 0.56);
  }
}

function needsUnicodeFallback(text: string): boolean {
  if (!text) return false;
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (!cp) continue;
    if (
      (cp >= 0x0900 && cp <= 0x097f) || // Devanagari
      (cp >= 0xa8e0 && cp <= 0xa8ff) ||
      (cp >= 0x0600 && cp <= 0x06ff) || // Arabic
      (cp >= 0x0750 && cp <= 0x077f) ||
      (cp >= 0x08a0 && cp <= 0x08ff) ||
      (cp >= 0xfb50 && cp <= 0xfdff) ||
      (cp >= 0xfe70 && cp <= 0xfeff) ||
      (cp >= 0x4e00 && cp <= 0x9fff) || // CJK
      (cp >= 0x3400 && cp <= 0x4dbf) ||
      (cp >= 0x3000 && cp <= 0x303f) ||
      (cp >= 0xff00 && cp <= 0xffef)
    ) {
      return true;
    }
  }
  return false;
}

async function measureMixedTextWidth(
  text: string,
  size: number,
  primaryFont: PDFFont,
  fonts: FontBundle
): Promise<number> {
  const cleaned = stripUnsupportedEmoji(text);
  if (!cleaned) return 0;
  if (!needsUnicodeFallback(cleaned)) {
    return safeMeasureText(primaryFont, cleaned, size);
  }
  const runs = segmentUnicodeRuns(cleaned);
  let total = 0;
  for (const run of runs) {
    const f = run.script === 'latin' ? primaryFont : (await fonts.getUnicodeFont(run.script)) || primaryFont;
    total += safeMeasureText(f, run.text, size);
  }
  return total;
}

async function drawMixedText(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  primaryFont: PDFFont,
  fonts: FontBundle,
  color: { r: number; g: number; b: number }
): Promise<void> {
  const cleaned = stripUnsupportedEmoji(text);
  if (!cleaned) return;

  if (!needsUnicodeFallback(cleaned)) {
    try {
      page.drawText(cleaned, {
        x,
        y,
        size,
        font: primaryFont,
        color: rgb(color.r, color.g, color.b),
      });
    } catch {
      // Fallback: filter to characters encodable by the primary font
      const safeChars = Array.from(cleaned).filter((ch) => {
        try {
          primaryFont.widthOfTextAtSize(ch, size);
          return true;
        } catch {
          return false;
        }
      });
      if (safeChars.length > 0) {
        try {
          page.drawText(safeChars.join(''), {
            x,
            y,
            size,
            font: primaryFont,
            color: rgb(color.r, color.g, color.b),
          });
        } catch {
          // Ignore completely unencodable glyph
        }
      }
    }
    return;
  }

  const runs = segmentUnicodeRuns(cleaned);
  const hasRtl = runs.some((r) => r.isRtl);
  const ordered = hasRtl ? [...runs].reverse() : runs;
  let offsetX = 0;

  for (const run of ordered) {
    const f = run.script === 'latin' ? primaryFont : (await fonts.getUnicodeFont(run.script)) || primaryFont;
    const width = safeMeasureText(f, run.text, size);
    try {
      page.drawText(run.text, {
        x: x + offsetX,
        y,
        size,
        font: f,
        color: rgb(color.r, color.g, color.b),
      });
    } catch {
      // Skip individual unencodable run without dropping the rest of the cell
    }
    offsetX += width;
  }
}

function loadWithSheetJsIntoExcelJs(fileBytes: Uint8Array, format: 'xlsx' | 'xls' | 'csv'): {
  worksheets: ExcelJS.Worksheet[];
  isPlainTabular: boolean;
} {
  const isCsv = format === 'csv';
  const input = isCsv ? stripUtf8Bom(new TextDecoder('utf-8').decode(fileBytes)) : fileBytes;
  if (isCsv && !(input as string).trim()) {
    throw new Error('This spreadsheet file is empty.');
  }

  const sWb = XLSX.read(input, {
    type: isCsv ? 'string' : 'array',
    cellDates: true,
    cellNF: true,
    raw: false,
  });

  const wb = new ExcelJS.Workbook();
  for (const name of sWb.SheetNames) {
    const sWs = sWb.Sheets[name];
    const ws = wb.addWorksheet(name || 'Sheet');
    if (!sWs || !sWs['!ref']) continue;

    const rows = XLSX.utils.sheet_to_json(sWs, {
      header: 1,
      raw: false,
      defval: '',
    }) as string[][];

    rows.forEach((r) => {
      ws.addRow(Array.isArray(r) ? r : []);
    });

    // Apply numeric 1-based merge ranges so columns beyond Z (AA, AB, ...) never break.
    if (Array.isArray(sWs['!merges'])) {
      for (const m of sWs['!merges']) {
        try {
          ws.mergeCells(m.s.r + 1, m.s.c + 1, m.e.r + 1, m.e.c + 1);
        } catch {
          // Ignore overlapping/invalid merge declarations
        }
      }
    }

    // Preserve explicit column widths when SheetJS exposes them (!cols)
    if (Array.isArray(sWs['!cols'])) {
      sWs['!cols'].forEach((cInfo: any, idx: number) => {
        if (!cInfo) return;
        const col = ws.getColumn(idx + 1);
        if (typeof cInfo.wch === 'number' && cInfo.wch > 0) {
          col.width = cInfo.wch;
        } else if (typeof cInfo.wpx === 'number' && cInfo.wpx > 0) {
          col.width = cInfo.wpx / 7.5;
        }
        if (cInfo.hidden) col.hidden = true;
      });
    }

    // Style row 1 cleanly as header for plain CSV/XLS exports
    if (ws.rowCount > 0) {
      const firstRow = ws.getRow(1);
      firstRow.eachCell({ includeEmpty: false }, (cell) => {
        cell.font = { bold: true, size: 9.5, color: { argb: 'FF181715' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEFECE4' },
        };
      });
    }
  }

  return { worksheets: wb.worksheets, isPlainTabular: true };
}

function estimateNaturalColumnWidths(
  ws: ExcelJS.Worksheet,
  visibleCols: number[],
  visibleRows: number[],
  font: PDFFont
): number[] {
  const sampleRows = visibleRows.slice(0, 100);
  return visibleCols.map((cNum) => {
    const col = ws.getColumn(cNum);
    if (typeof col.width === 'number' && col.width > 0) {
      return Math.max(36, Math.min(240, col.width * 7.0 + 10));
    }

    let maxW = 38;
    for (const rNum of sampleRows) {
      const cell = ws.getRow(rNum).getCell(cNum);
      const text = formatCellValue(cell.value, cell.numFmt);
      if (!text) continue;
      // Use longest single line for width estimation
      const lines = text.split(/\r?\n/);
      for (const line of lines) {
        const w = safeMeasureText(font, line.slice(0, 48), 9) + 12;
        if (w > maxW) maxW = w;
      }
    }
    return Math.max(36, Math.min(220, maxW));
  });
}

function buildMergeMap(ws: ExcelJS.Worksheet): Map<string, MergeInfo> {
  const mergeMap = new Map<string, MergeInfo>();
  const merges: string[] = Array.isArray(ws.model?.merges) ? ws.model.merges : [];

  for (const rawRef of merges) {
    const parsed = parseRangeRef(rawRef);
    if (!parsed) continue;
    const { sR, sC, eR, eC } = parsed;
    if (sR === eR && sC === eC) continue;

    for (let r = sR; r <= eR; r++) {
      for (let c = sC; c <= eC; c++) {
        mergeMap.set(`${r},${c}`, {
          isMaster: r === sR && c === sC,
          startR: sR,
          endR: eR,
          startC: sC,
          endC: eC,
        });
      }
    }
  }
  return mergeMap;
}

function resolveCellText(cell: ExcelJS.Cell): string {
  const val = cell.value as any;
  if (val && typeof val === 'object' && ('formula' in val || 'sharedFormula' in val)) {
    if (val.result !== undefined && val.result !== null) {
      return formatCellValue(val.result, cell.numFmt);
    }
    return '';
  }
  return formatCellValue(val, cell.numFmt);
}

function isCellNumeric(cell: ExcelJS.Cell): boolean {
  const val = cell.value as any;
  if (typeof val === 'number') return true;
  if (val && typeof val === 'object' && ('formula' in val || 'sharedFormula' in val)) {
    return typeof val.result === 'number';
  }
  return false;
}

async function drawPlaceholderPage(
  pdfDoc: PDFDocument,
  sheetName: string,
  message: string,
  pageSize: { width: number; height: number },
  margin: number,
  fonts: FontBundle,
  includePageNumbers: boolean
): Promise<void> {
  const page = pdfDoc.addPage([pageSize.width, pageSize.height]);
  await drawMixedText(
    page,
    `Sheet: ${sheetName}`,
    margin,
    pageSize.height - margin - 16,
    13,
    fonts.sansBold,
    fonts,
    { r: 0.094, g: 0.09, b: 0.082 }
  );
  await drawMixedText(
    page,
    message,
    margin,
    pageSize.height - margin - 42,
    9.5,
    fonts.sans,
    fonts,
    { r: 0.41, g: 0.38, b: 0.35 }
  );
  if (includePageNumbers) {
    const footerY = Math.max(14, margin - 18);
    await drawMixedText(
      page,
      `Sheet: ${sheetName}`,
      margin,
      footerY,
      7.5,
      fonts.sans,
      fonts,
      { r: 0.45, g: 0.42, b: 0.39 }
    );
    const label = 'Page 1 of 1';
    const lw = safeMeasureText(fonts.sans, label, 7.5);
    page.drawText(label, {
      x: pageSize.width - margin - lw,
      y: footerY,
      size: 7.5,
      font: fonts.sans,
      color: rgb(0.45, 0.42, 0.39),
    });
  }
}

ctx.onmessage = async (event: MessageEvent<ExcelWorkerRequest>) => {
  const { id, fileBytes, options } = event.data;

  try {
    if (!fileBytes || fileBytes.length === 0) {
      throw new Error('This spreadsheet file is empty.');
    }

    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    const [
      sansBytes,
      sansBoldBytes,
      sansItalicBytes,
      sansBoldItalicBytes,
      serifBytes,
      serifBoldBytes,
      serifItalicBytes,
      monoBytes,
      monoBoldBytes,
    ] = await Promise.all([
      loadFontBytes('/fonts/LiberationSans-Regular.ttf'),
      loadFontBytes('/fonts/LiberationSans-Bold.ttf'),
      loadFontBytes('/fonts/LiberationSans-Italic.ttf'),
      loadFontBytes('/fonts/LiberationSans-BoldItalic.ttf'),
      loadFontBytes('/fonts/LiberationSerif-Regular.ttf'),
      loadFontBytes('/fonts/LiberationSerif-Bold.ttf'),
      loadFontBytes('/fonts/LiberationSerif-Italic.ttf'),
      loadFontBytes('/fonts/LiberationMono-Regular.ttf'),
      loadFontBytes('/fonts/LiberationMono-Bold.ttf'),
    ]);

    const sans = sansBytes
      ? await pdfDoc.embedFont(sansBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.Helvetica);
    const sansBold = sansBoldBytes
      ? await pdfDoc.embedFont(sansBoldBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.HelveticaBold);
    const sansItalic = sansItalicBytes
      ? await pdfDoc.embedFont(sansItalicBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.HelveticaOblique);
    const sansBoldItalic = sansBoldItalicBytes
      ? await pdfDoc.embedFont(sansBoldItalicBytes)
      : sansBold;
    const serif = serifBytes
      ? await pdfDoc.embedFont(serifBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.TimesRoman);
    const serifBold = serifBoldBytes
      ? await pdfDoc.embedFont(serifBoldBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.TimesRomanBold);
    const serifItalic = serifItalicBytes
      ? await pdfDoc.embedFont(serifItalicBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.TimesRomanItalic);
    const mono = monoBytes
      ? await pdfDoc.embedFont(monoBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.Courier);
    const monoBold = monoBoldBytes
      ? await pdfDoc.embedFont(monoBoldBytes)
      : await pdfDoc.embedStandardFont(StandardFonts.CourierBold);

    const unicodeCache = new Map<TextScript, PDFFont | null>();
    const getUnicodeFont = async (script: TextScript): Promise<PDFFont | null> => {
      if (script === 'latin') return sans;
      if (unicodeCache.has(script)) return unicodeCache.get(script) || null;
      const bytes = await loadFontBytes(FALLBACK_FONT_FILES[script]);
      if (!bytes) {
        unicodeCache.set(script, null);
        return null;
      }
      try {
        const embedded = await pdfDoc.embedFont(bytes, { subset: true });
        unicodeCache.set(script, embedded);
        return embedded;
      } catch {
        unicodeCache.set(script, null);
        return null;
      }
    };

    const fonts: FontBundle = {
      sans,
      sansBold,
      sansItalic,
      sansBoldItalic,
      serif,
      serifBold,
      serifItalic,
      mono,
      monoBold,
      getUnicodeFont,
    };

    const margin = Math.max(24, Math.min(72, options.margins ?? 36));
    const includePageNumbers = options.includePageNumbers !== false;
    const showGridLines = options.showGridLines !== false;
    const repeatHeader = options.repeatHeader !== false;
    const layoutMode = options.layoutMode === 'split' ? 'split' : 'fit';
    const format = detectSpreadsheetFormat(fileBytes);

    let worksheets: ExcelJS.Worksheet[] = [];
    const chartsSkippedTotal = 0;

    if (format === 'xlsx') {
      const isolated = fileBytes.slice().buffer;
      try {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(isolated);
        worksheets = wb.worksheets;
      } catch (excelJsErr: any) {
        const msg = String(excelJsErr?.message || '').toLowerCase();
        if (msg.includes('password') || msg.includes('encrypted') || msg.includes('ecma-376')) {
          throw new Error(friendlySpreadsheetError(excelJsErr), { cause: excelJsErr });
        }
        // Fallback to SheetJS for quirky third-party .xlsx files that trip ExcelJS
        const fallback = loadWithSheetJsIntoExcelJs(fileBytes, 'xlsx');
        worksheets = fallback.worksheets;
      }
    } else {
      const loaded = loadWithSheetJsIntoExcelJs(fileBytes, format);
      worksheets = loaded.worksheets;
    }

    if (options.selectedSheets && options.selectedSheets.length > 0) {
      worksheets = worksheets.filter((ws) => options.selectedSheets!.includes(ws.name));
    }

    if (worksheets.length === 0) {
      throw new Error('No valid sheets found or selected for conversion.');
    }

    const totalSheets = worksheets.length;

    for (let sIdx = 0; sIdx < totalSheets; sIdx++) {
      const ws = worksheets[sIdx];
      const basePercent = Math.round((sIdx / totalSheets) * 100);
      ctx.postMessage({
        type: 'progress',
        current: sIdx + 1,
        total: totalSheets,
        sheetName: ws.name,
        percent: basePercent,
      });

      const visibleCols: number[] = [];
      for (let c = 1; c <= ws.columnCount; c++) {
        if (!ws.getColumn(c).hidden) visibleCols.push(c);
      }

      const visibleRows: number[] = [];
      for (let r = 1; r <= ws.rowCount; r++) {
        if (!ws.getRow(r).hidden) visibleRows.push(r);
      }

      // Trim trailing completely empty columns/rows for cleaner layout
      let lastContentColIdx = -1;
      for (let i = visibleCols.length - 1; i >= 0; i--) {
        const cNum = visibleCols[i];
        let hasData = false;
        for (let ri = 0; ri < visibleRows.length; ri++) {
          const val = resolveCellText(ws.getRow(visibleRows[ri]).getCell(cNum));
          if (val !== '') {
            hasData = true;
            break;
          }
        }
        if (hasData) {
          lastContentColIdx = i;
          break;
        }
      }

      const activeCols = lastContentColIdx >= 0 ? visibleCols.slice(0, lastContentColIdx + 1) : [];
      const defaultDims = getPageDimensions(
        options.paperSize,
        resolveSheetOrientation(options.orientation, ws.pageSetup?.orientation, activeCols.length)
      );

      if (ws.rowCount === 0 || ws.columnCount === 0 || visibleRows.length === 0 || activeCols.length === 0) {
        await drawPlaceholderPage(
          pdfDoc,
          ws.name,
          '(This sheet contains no visible data.)',
          defaultDims,
          margin,
          fonts,
          includePageNumbers
        );
        continue;
      }

      const naturalWidths = estimateNaturalColumnWidths(ws, activeCols, visibleRows, fonts.sans);
      const totalNaturalWidth = naturalWidths.reduce((a, b) => a + b, 0);

      const isLandscape = resolveSheetOrientation(
        options.orientation,
        ws.pageSetup?.orientation,
        activeCols.length,
        totalNaturalWidth
      );
      const pageDims = getPageDimensions(options.paperSize, isLandscape);
      const pageWidth = pageDims.width;
      const pageHeight = pageDims.height;
      const usableWidth = pageWidth - 2 * margin;
      const footerReserve = includePageNumbers ? 22 : 10;
      const titleReserve = 24;
      const bodyTopStart = pageHeight - margin - titleReserve;
      const bodyBottomLimit = margin + footerReserve;
      const maxBodyHeight = Math.max(80, bodyTopStart - bodyBottomLimit);

      const bands = paginateColumns(activeCols, naturalWidths, usableWidth, layoutMode);
      const mergeMap = buildMergeMap(ws);
      const headerRowNum = visibleRows[0];

      // Track pages rendered for this sheet so every footer gets exact "Page X of Y"
      const sheetPages: { page: PDFPage; bandLabel?: string }[] = [];

      const renderCellContent = async (
        page: PDFPage,
        row: ExcelJS.Row,
        cNum: number,
        x: number,
        topY: number,
        w: number,
        h: number,
        scaleFactor: number,
        isRepeatedHeader: boolean,
        skipBorders: boolean
      ) => {
        const cell = row.getCell(cNum);
        const padX = Math.max(2, 4 * scaleFactor);
        const padY = 3;

        // A. Fill
        const explicitFill = hasSolidFill(cell.fill);
        if (explicitFill) {
          page.drawRectangle({
            x,
            y: topY - h,
            width: w,
            height: h,
            color: rgb(explicitFill.r, explicitFill.g, explicitFill.b),
          });
        } else if (isRepeatedHeader) {
          // Archival warm inset tint for repeated headers
          page.drawRectangle({
            x,
            y: topY - h,
            width: w,
            height: h,
            color: rgb(0.937, 0.925, 0.894),
          });
        }

        // B. Borders or subtle gridlines
        if (!skipBorders) {
          const border = cell.border;
          const hasAnyBorder = !!(border && (border.top || border.bottom || border.left || border.right));

          if (hasAnyBorder && border) {
            if (border.top) {
              const bCol = parseExcelColor(border.top.color) || { r: 0.25, g: 0.24, b: 0.22 };
              page.drawLine({
                start: { x, y: topY },
                end: { x: x + w, y: topY },
                thickness: border.top.style === 'thick' ? 1.25 : 0.65,
                color: rgb(bCol.r, bCol.g, bCol.b),
              });
            }
            if (border.bottom) {
              const bCol = parseExcelColor(border.bottom.color) || { r: 0.25, g: 0.24, b: 0.22 };
              const isDbl = border.bottom.style === 'double';
              page.drawLine({
                start: { x, y: topY - h },
                end: { x: x + w, y: topY - h },
                thickness: isDbl ? 0.5 : border.bottom.style === 'thick' ? 1.25 : 0.65,
                color: rgb(bCol.r, bCol.g, bCol.b),
              });
              if (isDbl) {
                page.drawLine({
                  start: { x, y: topY - h + 1.6 },
                  end: { x: x + w, y: topY - h + 1.6 },
                  thickness: 0.5,
                  color: rgb(bCol.r, bCol.g, bCol.b),
                });
              }
            }
            if (border.left) {
              const bCol = parseExcelColor(border.left.color) || { r: 0.25, g: 0.24, b: 0.22 };
              page.drawLine({
                start: { x, y: topY },
                end: { x, y: topY - h },
                thickness: border.left.style === 'thick' ? 1.25 : 0.65,
                color: rgb(bCol.r, bCol.g, bCol.b),
              });
            }
            if (border.right) {
              const bCol = parseExcelColor(border.right.color) || { r: 0.25, g: 0.24, b: 0.22 };
              page.drawLine({
                start: { x: x + w, y: topY },
                end: { x: x + w, y: topY - h },
                thickness: border.right.style === 'thick' ? 1.25 : 0.65,
                color: rgb(bCol.r, bCol.g, bCol.b),
              });
            }
            // Add subtle fallback gridline on missing sides so structured tables remain legible
            if (showGridLines) {
              const gridCol = rgb(0.86, 0.84, 0.80);
              if (!border.top) {
                page.drawLine({ start: { x, y: topY }, end: { x: x + w, y: topY }, thickness: 0.35, color: gridCol });
              }
              if (!border.bottom) {
                page.drawLine({ start: { x, y: topY - h }, end: { x: x + w, y: topY - h }, thickness: 0.35, color: gridCol });
              }
              if (!border.left) {
                page.drawLine({ start: { x, y: topY }, end: { x, y: topY - h }, thickness: 0.35, color: gridCol });
              }
              if (!border.right) {
                page.drawLine({ start: { x: x + w, y: topY }, end: { x: x + w, y: topY - h }, thickness: 0.35, color: gridCol });
              }
            }
          } else if (showGridLines || isRepeatedHeader) {
            page.drawRectangle({
              x,
              y: topY - h,
              width: w,
              height: h,
              borderColor: isRepeatedHeader ? rgb(0.75, 0.72, 0.67) : rgb(0.85, 0.83, 0.79),
              borderWidth: isRepeatedHeader ? 0.55 : 0.4,
            });
          }
        }

        // C. Text
        const text = resolveCellText(cell);
        if (!text) return;

        const baseFontSize = Math.max(7, Math.min(16, cell.font?.size || 9.2));
        const fontSize = Math.max(6, Math.min(16, baseFontSize * scaleFactor));
        const lineHeight = fontSize * 1.24;
        const cellFont = isRepeatedHeader ? fonts.sansBold : getCellFont(cell.font, fonts);

        let textColor = parseExcelColor(cell.font?.color);
        if (!textColor) {
          if (explicitFill && relativeLuminance(explicitFill) < 0.35) {
            textColor = { r: 0.96, g: 0.95, b: 0.92 };
          } else {
            textColor = { r: 0.094, g: 0.09, b: 0.082 };
          }
        }

        const innerW = Math.max(6, w - padX * 2);
        const maxLinesForHeight = Math.max(1, Math.floor((h - padY * 1.5) / lineHeight));
        const lines = wrapTextLines(
          text,
          innerW,
          (t) => safeMeasureText(cellFont, stripUnsupportedEmoji(t), fontSize),
          maxLinesForHeight
        );

        const alignH =
          cell.alignment?.horizontal ||
          (isCellNumeric(cell) ? 'right' : 'left');
        const alignV = cell.alignment?.vertical || 'middle';
        const totalTextHeight = lines.length * lineHeight;

        let firstLineY: number;
        if (alignV === 'top') {
          firstLineY = topY - padY - fontSize * 0.82;
        } else if (alignV === 'bottom') {
          firstLineY = topY - h + padY + (lines.length - 1) * lineHeight + fontSize * 0.2;
        } else {
          firstLineY = topY - (h - totalTextHeight) / 2 - fontSize * 0.82;
        }

        for (let lIdx = 0; lIdx < lines.length; lIdx++) {
          const line = lines[lIdx];
          if (!line) continue;
          const lineWidth = await measureMixedTextWidth(line, fontSize, cellFont, fonts);
          let textX = x + padX;
          if (alignH === 'center') {
            textX = x + Math.max(padX, (w - lineWidth) / 2);
          } else if (alignH === 'right') {
            textX = Math.max(x + padX, x + w - lineWidth - padX);
          }
          const textY = firstLineY - lIdx * lineHeight;
          await drawMixedText(page, line, textX, textY, fontSize, cellFont, fonts, textColor);
        }
      };

      const computeRowHeightForBand = (
        row: ExcelJS.Row,
        bandCols: number[],
        bandWidths: number[],
        scaleFactor: number
      ): number => {
        const minRowH = row.height ? Math.max(14, row.height * 1.05 * Math.max(0.75, scaleFactor)) : Math.max(14, 17 * Math.max(0.8, scaleFactor));
        let maxNeeded = minRowH;
        const padX = Math.max(2, 4 * scaleFactor);

        for (let cIdx = 0; cIdx < bandCols.length; cIdx++) {
          const cNum = bandCols[cIdx];
          const mergeInfo = mergeMap.get(`${row.number},${cNum}`);
          if (mergeInfo && !mergeInfo.isMaster) continue;

          const cell = row.getCell(cNum);
          const text = resolveCellText(cell);
          if (!text) continue;

          let cellW = bandWidths[cIdx];
          if (mergeInfo && mergeInfo.isMaster) {
            let spanW = 0;
            for (let mc = mergeInfo.startC; mc <= mergeInfo.endC; mc++) {
              const idx = bandCols.indexOf(mc);
              if (idx !== -1) spanW += bandWidths[idx];
            }
            if (spanW > 0) cellW = spanW;
          }

          const baseFontSize = Math.max(7, Math.min(16, cell.font?.size || 9.2));
          const fontSize = Math.max(6, Math.min(16, baseFontSize * scaleFactor));
          const lineHeight = fontSize * 1.24;
          const cellFont = getCellFont(cell.font, fonts);
          const innerW = Math.max(6, cellW - padX * 2);

          // Wrap lines whenever text contains newlines, wrapText is set, or text exceeds cell width.
          const needsWrap =
            cell.alignment?.wrapText ||
            text.includes('\n') ||
            text.includes('\r') ||
            safeMeasureText(cellFont, stripUnsupportedEmoji(text), fontSize) > innerW;

          if (needsWrap) {
            const lines = wrapTextLines(
              text,
              innerW,
              (t) => safeMeasureText(cellFont, stripUnsupportedEmoji(t), fontSize)
            );
            const needed = lines.length * lineHeight + 6;
            if (needed > maxNeeded) maxNeeded = needed;
          }
        }

        // Prevent a single cell from exceeding usable page height (which would loop forever).
        return Math.min(maxBodyHeight, maxNeeded);
      };

      const renderBandHeaderRow = async (
        page: PDFPage,
        topY: number,
        bandCols: number[],
        bandWidths: number[],
        scaleFactor: number,
        headerHeight: number
      ) => {
        const hRow = ws.getRow(headerRowNum);
        let hX = margin;
        for (let cIdx = 0; cIdx < bandCols.length; cIdx++) {
          const cNum = bandCols[cIdx];
          const mergeInfo = mergeMap.get(`${headerRowNum},${cNum}`);

          // Check if slave of a merge whose master is inside this same band
          if (mergeInfo && !mergeInfo.isMaster) {
            const masterInBand = bandCols.indexOf(mergeInfo.startC) !== -1 && mergeInfo.startR === headerRowNum;
            if (masterInBand) {
              hX += bandWidths[cIdx];
              continue;
            }
          }

          let w = bandWidths[cIdx];
          if (mergeInfo && mergeInfo.isMaster && mergeInfo.endC > mergeInfo.startC) {
            w = 0;
            for (let mc = mergeInfo.startC; mc <= mergeInfo.endC; mc++) {
              const idx = bandCols.indexOf(mc);
              if (idx !== -1) w += bandWidths[idx];
            }
            if (w <= 0) w = bandWidths[cIdx];
          }

          await renderCellContent(page, hRow, cNum, hX, topY, w, headerHeight, scaleFactor, true, false);
          hX += bandWidths[cIdx];
        }
      };

      // Render each horizontal column band across pages
      let currentPage: PDFPage | null = null;
      let currentY = bodyTopStart;

      for (let bIdx = 0; bIdx < bands.length; bIdx++) {
        const band = bands[bIdx];
        const firstColLetter = columnIndexToLetter(band.cols[0] - 1);
        const lastColLetter = columnIndexToLetter(band.cols[band.cols.length - 1] - 1);
        const bandLabel =
          bands.length > 1 ? `Cols ${firstColLetter}–${lastColLetter}` : undefined;

        const rowHeights = visibleRows.map((rNum) =>
          computeRowHeightForBand(ws.getRow(rNum), band.cols, band.widths, band.scaleFactor)
        );
        const headerHeight = Math.min(maxBodyHeight * 0.35, rowHeights[0]);

        const startPage = async (): Promise<PDFPage> => {
          const page = pdfDoc.addPage([pageWidth, pageHeight]);
          const titleText = bandLabel ? `Sheet: ${ws.name}  (${bandLabel})` : `Sheet: ${ws.name}`;
          await drawMixedText(
            page,
            titleText,
            margin,
            pageHeight - margin - 12,
            10.5,
            fonts.sansBold,
            fonts,
            { r: 0.094, g: 0.09, b: 0.082 }
          );
          // Thin archival rule beneath sheet header
          page.drawLine({
            start: { x: margin, y: pageHeight - margin - 18 },
            end: { x: pageWidth - margin, y: pageHeight - margin - 18 },
            thickness: 0.5,
            color: rgb(0.84, 0.82, 0.77),
          });
          currentY = bodyTopStart;
          sheetPages.push({ page, bandLabel });
          return page;
        };

        currentPage = await startPage();

        // Track which row indices belong to each page slice for safe vertical merge heights
        let pageStartRowIdx = 0;
        const chunkSize = 200;

        for (let i = 0; i < visibleRows.length; i++) {
          if (i > 0 && i % chunkSize === 0) {
            await new Promise((resolve) => setTimeout(resolve, 0));
            const frac = (bIdx + i / visibleRows.length) / bands.length;
            const percent = Math.min(99, Math.round(((sIdx + frac) / totalSheets) * 100));
            ctx.postMessage({
              type: 'progress',
              current: sIdx + 1,
              total: totalSheets,
              sheetName: ws.name,
              percent,
            });
          }

          const rNum = visibleRows[i];
          const row = ws.getRow(rNum);
          const rowHeight = rowHeights[i];

          // Paginate when row won't fit on current page
          if (i > pageStartRowIdx && currentY - rowHeight < bodyBottomLimit) {
            currentPage = await startPage();
            pageStartRowIdx = i;

            if (repeatHeader && rNum !== headerRowNum && headerHeight < maxBodyHeight * 0.5) {
              await renderBandHeaderRow(
                currentPage,
                currentY,
                band.cols,
                band.widths,
                band.scaleFactor,
                headerHeight
              );
              currentY -= headerHeight;
            }
          }

          // Compute row index where this page will break so vertical merges stay within page bounds
          let predictedY = currentY - rowHeight;
          let maxRowIdxOnPage = i;
          for (let look = i + 1; look < visibleRows.length; look++) {
            if (predictedY - rowHeights[look] < bodyBottomLimit) break;
            predictedY -= rowHeights[look];
            maxRowIdxOnPage = look;
          }

          let currentX = margin;
          for (let cIdx = 0; cIdx < band.cols.length; cIdx++) {
            const cNum = band.cols[cIdx];
            const mergeInfo = mergeMap.get(`${rNum},${cNum}`);

            if (mergeInfo && !mergeInfo.isMaster) {
              // If the master cell is both on this band AND within rows above on this page, skip drawing
              const masterColIdx = band.cols.indexOf(mergeInfo.startC);
              const masterRowIdx = visibleRows.indexOf(mergeInfo.startR);
              const masterOnThisPage =
                masterColIdx !== -1 && masterRowIdx >= pageStartRowIdx && masterRowIdx <= i;
              if (masterOnThisPage) {
                currentX += band.widths[cIdx];
                continue;
              }
            }

            let cellW = band.widths[cIdx];
            let cellH = rowHeight;
            let drawRowNum = rNum;
            let drawColNum = cNum;

            if (mergeInfo && mergeInfo.isMaster) {
              // Sum widths for spanned columns inside this band
              let spanW = 0;
              for (let mc = mergeInfo.startC; mc <= mergeInfo.endC; mc++) {
                const idx = band.cols.indexOf(mc);
                if (idx !== -1) spanW += band.widths[idx];
              }
              if (spanW > 0) cellW = spanW;

              // Sum heights for spanned visible rows that fit on the current page
              let spanH = 0;
              for (let mrIdx = i; mrIdx <= maxRowIdxOnPage; mrIdx++) {
                if (visibleRows[mrIdx] > mergeInfo.endR) break;
                spanH += rowHeights[mrIdx];
              }
              if (spanH > 0) cellH = spanH;
            } else if (mergeInfo && !mergeInfo.isMaster) {
              // Vertical merge continued from a previous page or horizontal merge from previous band:
              // draw fill/border cleanly with empty text so the table grid stays intact.
              drawRowNum = mergeInfo.startR;
              drawColNum = mergeInfo.startC;
              const contCell = ws.getRow(drawRowNum).getCell(drawColNum);
              const contFill = hasSolidFill(contCell.fill);
              if (contFill) {
                currentPage.drawRectangle({
                  x: currentX,
                  y: currentY - cellH,
                  width: cellW,
                  height: cellH,
                  color: rgb(contFill.r, contFill.g, contFill.b),
                });
              }
              if (showGridLines) {
                currentPage.drawRectangle({
                  x: currentX,
                  y: currentY - cellH,
                  width: cellW,
                  height: cellH,
                  borderColor: rgb(0.85, 0.83, 0.79),
                  borderWidth: 0.4,
                });
              }
              currentX += band.widths[cIdx];
              continue;
            }

            await renderCellContent(
              currentPage,
              row,
              drawColNum,
              currentX,
              currentY,
              cellW,
              cellH,
              band.scaleFactor,
              false,
              false
            );

            currentX += band.widths[cIdx];
          }

          currentY -= rowHeight;
        }
      }

      // Render embedded raster images cleanly BELOW the table (never overlapping row 1!)
      if (ws.getImages && currentPage) {
        const images = ws.getImages();
        for (const img of images) {
          try {
            const media = (ws as any).workbook?.getImage?.(img.imageId);
            if (!media || !media.buffer) continue;
            const ext = String(media.extension || '').toLowerCase();
            if (ext !== 'png' && ext !== 'jpg' && ext !== 'jpeg') continue;

            const embImg =
              ext === 'png'
                ? await pdfDoc.embedPng(media.buffer)
                : await pdfDoc.embedJpg(media.buffer);

            const natW = embImg.width || 100;
            const natH = embImg.height || 60;
            const anyImg = img as any;
            let imgW = anyImg.ext?.width ? anyImg.ext.width * 0.75 : natW * 0.75;
            let imgH = anyImg.ext?.height ? anyImg.ext.height * 0.75 : natH * 0.75;

            const scale = Math.min(1, usableWidth / imgW, maxBodyHeight / imgH);
            imgW *= scale;
            imgH *= scale;

            if (currentY - imgH - 12 < bodyBottomLimit) {
              const imgPage = pdfDoc.addPage([pageWidth, pageHeight]);
              await drawMixedText(
                imgPage,
                `Sheet: ${ws.name} (Image)`,
                margin,
                pageHeight - margin - 12,
                10.5,
                fonts.sansBold,
                fonts,
                { r: 0.094, g: 0.09, b: 0.082 }
              );
              currentPage = imgPage;
              currentY = bodyTopStart;
              sheetPages.push({ page: imgPage });
            } else {
              currentY -= 12;
            }

            currentPage.drawImage(embImg, {
              x: margin,
              y: currentY - imgH,
              width: imgW,
              height: imgH,
            });
            currentY -= imgH + 8;
          } catch {
            // Skip unsupported or corrupt embedded images without breaking table export
          }
        }
      }

      // Draw exact "Page X of Y" footers across every page rendered for this sheet
      if (includePageNumbers) {
        const footerY = Math.max(14, margin - 18);
        const totalSheetPages = sheetPages.length;
        for (let pIdx = 0; pIdx < totalSheetPages; pIdx++) {
          const entry = sheetPages[pIdx];
          const leftLabel = entry.bandLabel
            ? `Sheet: ${ws.name} (${entry.bandLabel})`
            : `Sheet: ${ws.name}`;
          await drawMixedText(
            entry.page,
            leftLabel,
            margin,
            footerY,
            7.5,
            fonts.sans,
            fonts,
            { r: 0.45, g: 0.42, b: 0.39 }
          );
          const rightLabel = `Page ${pIdx + 1} of ${totalSheetPages}`;
          const rightW = safeMeasureText(fonts.sans, rightLabel, 7.5);
          entry.page.drawText(rightLabel, {
            x: pageWidth - margin - rightW,
            y: footerY,
            size: 7.5,
            font: fonts.sans,
            color: rgb(0.45, 0.42, 0.39),
          });
        }
      }
    }

    if (pdfDoc.getPageCount() === 0) {
      throw new Error('No pages could be generated from this spreadsheet.');
    }

    const pdfBytes = await pdfDoc.save();
    const transferable =
      pdfBytes.byteOffset === 0 && pdfBytes.byteLength === pdfBytes.buffer.byteLength
        ? pdfBytes
        : pdfBytes.slice();

    ctx.postMessage(
      {
        type: 'success',
        id,
        pdfBytes: transferable,
        summary: {
          sheetCount: totalSheets,
          pageCount: pdfDoc.getPageCount(),
          chartsSkipped: chartsSkippedTotal,
        },
      },
      [transferable.buffer]
    );
  } catch (err: any) {
    ctx.postMessage({
      type: 'error',
      id,
      error: friendlySpreadsheetError(err),
    });
  }
};
