import * as XLSX from 'xlsx';
import { readFileBytes } from '../../utils/readFile';

export interface SheetMetadata {
  name: string;
  rowCount: number;
  colCount: number;
  isEmpty: boolean;
  suggestedOrientation?: 'portrait' | 'landscape';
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

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface PageDimensions {
  width: number;
  height: number;
}

export interface ColumnBand {
  /** 1-based worksheet column numbers included in this band */
  cols: number[];
  /** Computed point width for each column in `cols` */
  widths: number[];
  /** Font scale factor (<= 1) when fitting wide tables onto one page */
  scaleFactor: number;
}

export type TextScript = 'latin' | 'devanagari' | 'arabic' | 'cjk';

export interface UnicodeTextRun {
  text: string;
  script: TextScript;
  isRtl: boolean;
}

/**
 * Strips a leading UTF-8 Byte Order Mark (\uFEFF) so CSV headers never carry a hidden glyph.
 */
export function stripUtf8Bom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * Detects whether raw bytes represent an OpenXML ZIP (.xlsx), legacy OLE2 (.xls), or text (.csv).
 */
export function detectSpreadsheetFormat(bytes: Uint8Array): 'xlsx' | 'xls' | 'csv' {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return 'xlsx';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  ) {
    return 'xls';
  }
  return 'csv';
}

/**
 * Converts a 0-based column index into an Excel column label (0 -> A, 25 -> Z, 26 -> AA).
 */
export function columnIndexToLetter(zeroBasedCol: number): string {
  let col = Math.floor(zeroBasedCol);
  if (col < 0) return 'A';
  let result = '';
  while (col >= 0) {
    result = String.fromCharCode((col % 26) + 65) + result;
    col = Math.floor(col / 26) - 1;
  }
  return result;
}

/**
 * Converts an Excel column label (case-insensitive) to a 1-based column number (A -> 1, AA -> 27).
 */
export function columnLetterToIndex(letters: string): number {
  const upper = letters.trim().toUpperCase();
  if (!/^[A-Z]+$/.test(upper)) return -1;
  let col = 0;
  for (let i = 0; i < upper.length; i++) {
    col = col * 26 + (upper.charCodeAt(i) - 64);
  }
  return col;
}

/**
 * Parses an Excel range string such as "A1:D10", "$AA$2:$AC$5", or "B3" into 1-based coordinates.
 */
export function parseRangeRef(
  ref: string
): { sR: number; sC: number; eR: number; eC: number } | null {
  if (!ref || typeof ref !== 'string') return null;
  const parts = ref.trim().split(':');
  const parseCell = (cellRef: string): { r: number; c: number } | null => {
    const match = cellRef.trim().match(/^\$?([A-Za-z]+)\$?(\d+)$/);
    if (!match) return null;
    const c = columnLetterToIndex(match[1]);
    const r = parseInt(match[2], 10);
    if (c < 1 || r < 1 || Number.isNaN(r)) return null;
    return { r, c };
  };

  if (parts.length === 1) {
    const cell = parseCell(parts[0]);
    if (!cell) return null;
    return { sR: cell.r, sC: cell.c, eR: cell.r, eC: cell.c };
  }
  if (parts.length === 2) {
    const start = parseCell(parts[0]);
    const end = parseCell(parts[1]);
    if (!start || !end) return null;
    return {
      sR: Math.min(start.r, end.r),
      sC: Math.min(start.c, end.c),
      eR: Math.max(start.r, end.r),
      eC: Math.max(start.c, end.c),
    };
  }
  return null;
}

/**
 * Parses an Excel ARGB/RGB color string or object into normalized [0..1] RGB components.
 * Returns null for missing, malformed, or fully transparent (alpha === 00) colors.
 */
export function parseExcelColor(colorObj: any): RgbColor | null {
  if (!colorObj) return null;
  const raw = typeof colorObj === 'string' ? colorObj : colorObj.argb;
  if (!raw || typeof raw !== 'string') return null;
  let hex = raw.trim().replace(/^#/, '');
  if (hex.length === 8) {
    const alpha = parseInt(hex.substring(0, 2), 16);
    if (Number.isNaN(alpha) || alpha === 0) return null;
    hex = hex.substring(2);
  }
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  if (hex.length !== 6) return null;
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return { r: r / 255, g: g / 255, b: b / 255 };
}

/**
 * Computes WCAG relative luminance (0 = black, 1 = white) for an RGB color.
 */
export function relativeLuminance(color: RgbColor): number {
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(color.r) + 0.7152 * toLinear(color.g) + 0.0722 * toLinear(color.b);
}

/**
 * Returns the solid fill color of an ExcelJS cell only if a visible fill pattern is active.
 */
export function hasSolidFill(fill: any): RgbColor | null {
  if (!fill || typeof fill !== 'object') return null;
  if (fill.type !== 'pattern') return null;
  if (!fill.pattern || fill.pattern === 'none') return null;
  return parseExcelColor(fill.fgColor);
}

function stripFormatMetadata(section: string): string {
  // Remove bracketed color/locale tokens like [Red], [$USD-409], [>=100]
  return section
    .replace(/\[\$([^\]-]+)(?:-[^\]]+)?\]/g, '$1')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/"([^"]*)"/g, '$1')
    .replace(/\\(.)/g, '$1')
    .replace(/_./g, '')
    .replace(/\*./g, '');
}

function splitFormatSections(numFmt: string): string[] {
  const sections: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < numFmt.length; i++) {
    const ch = numFmt[i];
    if (ch === '\\' && i + 1 < numFmt.length) {
      current += ch + numFmt[++i];
      continue;
    }
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
      continue;
    }
    if (ch === ';' && !inQuotes) {
      sections.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  sections.push(current);
  return sections;
}

function formatDateValue(date: Date, numFmt?: string): string {
  if (Number.isNaN(date.getTime())) return '';
  // ExcelJS parses Excel serial dates into UTC midnight Date objects.
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  const mm = String(m).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  const hh = date.getUTCHours();
  const min = date.getUTCMinutes();
  const fmt = numFmt ? stripFormatMetadata(numFmt).trim() : '';

  if (fmt && fmt !== 'General' && fmt !== '@') {
    const lower = fmt.toLowerCase();
    const hasDate = lower.includes('y') || lower.includes('d') || lower.includes('m');
    const hasTime = lower.includes('h') || lower.includes(':ss');
    if (hasTime && !lower.includes('y') && !lower.includes('d')) {
      return `${String(hh).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    }
    if (hasDate) {
      if (lower.includes('d/m/y') || lower.includes('dd/mm/yy')) {
        return `${dd}/${mm}/${y}`;
      }
      if (lower.includes('m/d/y') || lower.includes('mm/dd/yy') || lower.includes('/')) {
        return `${mm}/${dd}/${y}`;
      }
      if (lower.includes('mmm')) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${months[m - 1]} ${dd}, ${y}`;
      }
      if (hasTime && (hh !== 0 || min !== 0)) {
        return `${y}-${mm}-${dd} ${String(hh).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      }
      return `${y}-${mm}-${dd}`;
    }
  }

  return `${y}-${mm}-${dd}`;
}

function formatNumberWithSection(val: number, rawSection: string, isNegativeSection: boolean): string {
  const cleaned = stripFormatMetadata(rawSection).trim();
  if (!cleaned || cleaned === 'General' || cleaned === '@') {
    return Number.isInteger(val) ? val.toLocaleString('en-US') : String(Number(val.toPrecision(12)));
  }

  // Literal dash/text placeholder for zero section (e.g. "-")
  if (!/[0#?]/.test(cleaned)) {
    return cleaned;
  }

  const isPercent = cleaned.includes('%');
  const currencyMatch = cleaned.match(/[$€£¥₹]/);
  const symbol = currencyMatch ? currencyMatch[0] : '';
  const hasParens = cleaned.includes('(') && cleaned.includes(')');
  const hasComma = cleaned.includes(',');
  const decMatch = cleaned.match(/\.([0#]+)/);
  let minDec = 0;
  let maxDec = 0;
  if (decMatch) {
    const frac = decMatch[1];
    maxDec = frac.length;
    minDec = (frac.match(/0/g) || []).length;
  }

  const isNeg = val < 0;
  const scaled = isPercent ? Math.abs(val) * 100 : Math.abs(val);
  const formattedNumber = hasComma
    ? scaled.toLocaleString('en-US', {
        minimumFractionDigits: minDec,
        maximumFractionDigits: maxDec,
      })
    : maxDec > 0
    ? scaled.toFixed(maxDec).replace(
        new RegExp(`(\\.\\d{${minDec}}\\d*?)0+$`),
        (_m, keep) => (keep.endsWith('.') ? keep.slice(0, -1) : keep)
      )
    : Math.round(scaled).toString();

  const body = isPercent ? `${formattedNumber}%` : `${symbol}${formattedNumber}`;
  if (isNeg) {
    if (hasParens) return `(${body})`;
    if (isNegativeSection && cleaned.includes('-')) return `-${body}`;
    return `-${body}`;
  }
  return body;
}

/**
 * Formats an ExcelJS cell value cleanly as display text.
 * Handles primitives, booleans, rich text, formula/shared-formula cached results,
 * error cells, hyperlinks, UTC-safe dates, and sectioned Excel number formats.
 */
export function formatCellValue(val: any, numFmt?: string): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';

  if (typeof val === 'object') {
    if (val instanceof Date) {
      return formatDateValue(val, numFmt);
    }
    if (Array.isArray(val.richText)) {
      return val.richText.map((part: any) => (part && part.text != null ? String(part.text) : '')).join('');
    }
    if ('formula' in val || 'sharedFormula' in val) {
      return val.result !== undefined && val.result !== null ? formatCellValue(val.result, numFmt) : '';
    }
    if (typeof val.error === 'string') {
      return val.error;
    }
    if (typeof val.hyperlink === 'string') {
      return val.text !== undefined && val.text !== null ? String(val.text) : val.hyperlink;
    }
    if (val.text !== undefined && val.text !== null && typeof val.text !== 'object') {
      return String(val.text);
    }
    return '';
  }

  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return '';
    if (!numFmt || numFmt === 'General' || numFmt === '@') {
      return Number.isInteger(val) ? val.toLocaleString('en-US') : String(Number(val.toPrecision(12)));
    }
    const sections = splitFormatSections(numFmt);
    if (val === 0 && sections.length >= 3) {
      return formatNumberWithSection(0, sections[2], false);
    }
    if (val < 0 && sections.length >= 2) {
      return formatNumberWithSection(val, sections[1], true);
    }
    return formatNumberWithSection(val, sections[0], false);
  }

  return String(val);
}

/**
 * Turns low-level parsing errors into concise, user-friendly messages.
 */
export function friendlySpreadsheetError(err: any): string {
  const raw = String(err?.message || err || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('password') ||
    lower.includes('encrypted') ||
    lower.includes('ecma-376') ||
    lower.includes('is password-protected')
  ) {
    return 'This spreadsheet is password-protected. Remove the password in Excel, Numbers, or Google Sheets, then try again.';
  }
  if (lower.includes('out of memory') || lower.includes('allocation failed') || lower.includes('heap')) {
    return 'This spreadsheet is too large for browser memory. Try converting fewer sheets at a time or splitting it into smaller files.';
  }
  if (
    lower.includes('corrupted') ||
    lower.includes('end of central directory') ||
    lower.includes('invalid zip') ||
    lower.includes('cfb') ||
    lower.includes('bad uncompressed size')
  ) {
    return 'This spreadsheet file appears to be corrupted or incomplete. Re-save it as .xlsx or .csv and try again.';
  }
  if (lower.includes('empty')) {
    return raw;
  }
  return raw || 'Failed to read spreadsheet file.';
}

/**
 * Parses an XLSX, XLS, or CSV byte buffer into a SheetJS workbook.
 */
export function parseSpreadsheetWorkbook(bytes: Uint8Array): XLSX.WorkBook {
  if (!bytes || bytes.length === 0) {
    throw new Error('This spreadsheet file is empty.');
  }

  const format = detectSpreadsheetFormat(bytes);

  if (format === 'csv') {
    const rawText = new TextDecoder('utf-8').decode(bytes);
    const text = stripUtf8Bom(rawText);
    if (!text.trim()) {
      throw new Error('This spreadsheet file is empty.');
    }
    return XLSX.read(text, {
      type: 'string',
      cellDates: true,
      dense: true,
      raw: false,
    });
  }

  return XLSX.read(bytes, {
    type: 'array',
    cellDates: true,
    dense: true,
  });
}

/**
 * Returns PDF page dimensions in points for A4 or Letter.
 */
export function getPageDimensions(
  paperSize: 'A4' | 'Letter' = 'A4',
  isLandscape: boolean = false
): PageDimensions {
  const baseWidth = paperSize === 'Letter' ? 612 : 595.28;
  const baseHeight = paperSize === 'Letter' ? 792 : 841.89;
  return isLandscape
    ? { width: baseHeight, height: baseWidth }
    : { width: baseWidth, height: baseHeight };
}

/**
 * Chooses portrait vs landscape orientation based on user choice, sheet page setup, and table width.
 */
export function resolveSheetOrientation(
  option: 'auto' | 'portrait' | 'landscape' | undefined,
  sheetOrientation: string | undefined,
  visibleColCount: number,
  naturalTotalWidth?: number
): boolean {
  if (option === 'landscape') return true;
  if (option === 'portrait') return false;
  if (sheetOrientation === 'landscape') return true;
  if (visibleColCount > 7) return true;
  if (naturalTotalWidth !== undefined && naturalTotalWidth > 540) return true;
  return false;
}

/**
 * Computes scaled column widths and a font scale factor for fit-to-width tables.
 */
export function estimateColumnWidths(
  naturalWidths: number[],
  usableWidth: number,
  layoutMode: 'fit' | 'split'
): { colWidths: number[]; scaleFactor: number } {
  if (naturalWidths.length === 0) {
    return { colWidths: [], scaleFactor: 1 };
  }
  const safeUsable = Math.max(100, usableWidth);
  const clamped = naturalWidths.map((w) => Math.max(32, Math.min(240, Number.isFinite(w) ? w : 65)));
  const total = clamped.reduce((a, b) => a + b, 0);

  if (layoutMode === 'split') {
    const colWidths = clamped.map((w) => Math.min(w, safeUsable));
    return { colWidths, scaleFactor: 1 };
  }

  // Fit mode: scale all columns proportionally to usableWidth
  const rawScale = safeUsable / total;
  const colWidths = clamped.map((w) => w * rawScale);
  const scaleFactor = rawScale < 1 ? Math.max(0.55, rawScale) : 1;
  return { colWidths, scaleFactor };
}

/**
 * Partitions visible columns into horizontal bands for rendering.
 * - 'fit': single band containing every column scaled to fit usableWidth.
 * - 'split': multiple bands packed cleanly within usableWidth without squishing text.
 */
export function paginateColumns(
  visibleCols: number[],
  naturalWidths: number[],
  usableWidth: number,
  layoutMode: 'fit' | 'split'
): ColumnBand[] {
  if (visibleCols.length === 0) return [];
  const safeUsable = Math.max(100, usableWidth);

  if (layoutMode !== 'split') {
    const { colWidths, scaleFactor } = estimateColumnWidths(naturalWidths, safeUsable, 'fit');
    return [{ cols: [...visibleCols], widths: colWidths, scaleFactor }];
  }

  const bands: ColumnBand[] = [];
  let currentCols: number[] = [];
  let currentWidths: number[] = [];
  let currentSum = 0;

  for (let i = 0; i < visibleCols.length; i++) {
    const colNum = visibleCols[i];
    const natW = Math.max(36, Math.min(240, Number.isFinite(naturalWidths[i]) ? naturalWidths[i] : 65));
    const clampedW = Math.min(natW, safeUsable);

    if (currentCols.length > 0 && currentSum + clampedW > safeUsable + 0.5) {
      bands.push({ cols: currentCols, widths: currentWidths, scaleFactor: 1 });
      currentCols = [colNum];
      currentWidths = [clampedW];
      currentSum = clampedW;
    } else {
      currentCols.push(colNum);
      currentWidths.push(clampedW);
      currentSum += clampedW;
    }
  }

  if (currentCols.length > 0) {
    bands.push({ cols: currentCols, widths: currentWidths, scaleFactor: 1 });
  }

  return bands;
}

/**
 * Detects the script family for a Unicode code point for font fallback selection.
 */
export function detectTextScript(codePoint: number): TextScript | 'common' | 'unsupported' {
  if (
    (codePoint >= 0x1f300 && codePoint <= 0x1faff) ||
    (codePoint >= 0x1f600 && codePoint <= 0x1f64f) ||
    (codePoint >= 0x1f680 && codePoint <= 0x1f6ff) ||
    (codePoint >= 0x2600 && codePoint <= 0x27bf) ||
    (codePoint >= 0xfe00 && codePoint <= 0xfe0f) ||
    codePoint === 0x200d
  ) {
    return 'unsupported';
  }
  if (
    (codePoint >= 0x0900 && codePoint <= 0x097f) ||
    (codePoint >= 0xa8e0 && codePoint <= 0xa8ff)
  ) {
    return 'devanagari';
  }
  if (
    (codePoint >= 0x0600 && codePoint <= 0x06ff) ||
    (codePoint >= 0x0750 && codePoint <= 0x077f) ||
    (codePoint >= 0x08a0 && codePoint <= 0x08ff) ||
    (codePoint >= 0xfb50 && codePoint <= 0xfdff) ||
    (codePoint >= 0xfe70 && codePoint <= 0xfeff)
  ) {
    return 'arabic';
  }
  if (
    (codePoint >= 0x4e00 && codePoint <= 0x9fff) ||
    (codePoint >= 0x3400 && codePoint <= 0x4dbf) ||
    (codePoint >= 0x3000 && codePoint <= 0x303f) ||
    (codePoint >= 0xff00 && codePoint <= 0xffef)
  ) {
    return 'cjk';
  }
  if (
    (codePoint >= 0x0020 && codePoint <= 0x0040) ||
    (codePoint >= 0x005b && codePoint <= 0x0060) ||
    (codePoint >= 0x007b && codePoint <= 0x007e) ||
    (codePoint >= 0x2000 && codePoint <= 0x206f)
  ) {
    return 'common';
  }
  return 'latin';
}

/**
 * Strips pictographic emoji characters that embedded PDF text fonts cannot render.
 */
export function stripUnsupportedEmoji(text: string): string {
  if (!text) return '';
  let out = '';
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (detectTextScript(cp) !== 'unsupported') {
      out += ch;
    }
  }
  return out;
}

/**
 * Segments text into contiguous runs of uniform Unicode script.
 */
export function segmentUnicodeRuns(text: string): UnicodeTextRun[] {
  const cleaned = stripUnsupportedEmoji(text);
  const chars = Array.from(cleaned);
  if (chars.length === 0) return [];

  const rawRuns: { text: string; script: TextScript | 'common' }[] = [];
  let currentScript: TextScript | 'common' | null = null;
  let currentText = '';

  for (const ch of chars) {
    const cp = ch.codePointAt(0)!;
    const script = detectTextScript(cp);
    const effective: TextScript | 'common' = script === 'unsupported' ? 'common' : script;

    if (currentScript === null) {
      currentScript = effective;
      currentText = ch;
    } else if (effective === 'common' || currentScript === 'common' || effective === currentScript) {
      if (currentScript === 'common' && effective !== 'common') {
        currentScript = effective;
      }
      currentText += ch;
    } else {
      rawRuns.push({ text: currentText, script: currentScript });
      currentScript = effective;
      currentText = ch;
    }
  }

  if (currentText) {
    rawRuns.push({ text: currentText, script: currentScript ?? 'latin' });
  }

  return rawRuns.map((r, idx) => {
    let script: TextScript = 'latin';
    if (r.script !== 'common') {
      script = r.script;
    } else {
      const prev = rawRuns[idx - 1]?.script;
      const next = rawRuns[idx + 1]?.script;
      if (prev && prev !== 'common') script = prev;
      else if (next && next !== 'common') script = next;
    }
    return {
      text: r.text,
      script,
      isRtl: script === 'arabic',
    };
  });
}

function breakOversizedWord(
  word: string,
  maxWidth: number,
  measureWidth: (t: string) => number
): string[] {
  const chunks: string[] = [];
  const chars = Array.from(word);
  let current = '';

  for (const ch of chars) {
    const candidate = current + ch;
    if (current && measureWidth(candidate) > maxWidth) {
      chunks.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [word];
}

/**
 * Wraps cell text into lines fitting inside `maxWidth`.
 * Respects explicit line breaks (\r?\n), breaks overly long single words by character,
 * and optionally caps lines with a trailing ellipsis.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (t: string) => number,
  maxLines?: number
): string[] {
  if (!text) return [''];
  const safeMaxWidth = Math.max(8, maxWidth);
  const paragraphs = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    if (measureWidth(trimmed) <= safeMaxWidth) {
      lines.push(trimmed);
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureWidth(candidate) <= safeMaxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }
        if (measureWidth(word) <= safeMaxWidth) {
          currentLine = word;
        } else {
          const broken = breakOversizedWord(word, safeMaxWidth, measureWidth);
          for (let i = 0; i < broken.length - 1; i++) {
            lines.push(broken[i]);
          }
          currentLine = broken[broken.length - 1] || '';
        }
      }
    }
    if (currentLine) lines.push(currentLine);
  }

  if (lines.length === 0) return [''];

  if (maxLines !== undefined && maxLines > 0 && lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    let last = clipped[clipped.length - 1];
    while (last.length > 0 && measureWidth(`${last}…`) > safeMaxWidth) {
      last = last.slice(0, -1);
    }
    clipped[clipped.length - 1] = last ? `${last}…` : '…';
    return clipped;
  }

  return lines;
}

/**
 * Strips the original file extension and appends .pdf cleanly.
 */
export function sanitizePdfFilename(originalName: string): string {
  const base = (originalName || 'spreadsheet').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'spreadsheet'}.pdf`;
}

/**
 * Quickly inspects a spreadsheet file and returns sheet names and metrics.
 */
export async function parseSpreadsheetSheets(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array
): Promise<SheetMetadata[]> {
  const bytes = await readFileBytes(fileOrData);

  let workbook: XLSX.WorkBook;
  try {
    workbook = parseSpreadsheetWorkbook(bytes);
  } catch (err) {
    throw new Error(friendlySpreadsheetError(err), { cause: err });
  }

  const sheets: SheetMetadata[] = [];
  const sheetNames = workbook.SheetNames || [];

  for (const name of sheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet || !sheet['!ref']) {
      sheets.push({
        name,
        rowCount: 0,
        colCount: 0,
        isEmpty: true,
        suggestedOrientation: 'portrait',
      });
      continue;
    }

    const rawRows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      raw: false,
      defval: '',
      blankrows: false,
    }) as string[][];

    let actualRowCount = 0;
    let maxUsedCol = 0;

    for (const row of rawRows) {
      if (!row || row.length === 0) continue;
      let lastNonEmpty = -1;
      for (let c = row.length - 1; c >= 0; c--) {
        const val = row[c];
        if (val !== '' && val !== null && val !== undefined) {
          lastNonEmpty = c;
          break;
        }
      }
      if (lastNonEmpty >= 0) {
        actualRowCount++;
        if (lastNonEmpty + 1 > maxUsedCol) {
          maxUsedCol = lastNonEmpty + 1;
        }
      }
    }

    const isEmpty = actualRowCount === 0;
    sheets.push({
      name,
      rowCount: actualRowCount,
      colCount: isEmpty ? 0 : maxUsedCol,
      isEmpty,
      suggestedOrientation: resolveSheetOrientation('auto', undefined, isEmpty ? 0 : maxUsedCol)
        ? 'landscape'
        : 'portrait',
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
  let cancelled = false;
  let settled = false;
  let worker: Worker | null = null;
  let rejectFn: ((reason?: any) => void) | null = null;

  const cleanup = () => {
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
      worker = null;
    }
  };

  const cancelNow = () => {
    if (cancelled || settled) return;
    cancelled = true;
    settled = true;
    cleanup();
    if (rejectFn) {
      rejectFn(new Error('Conversion was cancelled by user.'));
    }
  };

  if (registerCancel) {
    registerCancel(cancelNow);
  }

  let bytes: Uint8Array;
  try {
    bytes = await readFileBytes(fileOrData);
  } catch (err) {
    throw new Error(friendlySpreadsheetError(err), { cause: err });
  }

  if (cancelled) {
    throw new Error('Conversion was cancelled by user.');
  }

  return new Promise((resolve, reject) => {
    rejectFn = reject;

    try {
      worker = new Worker(new URL('../../workers/excel.worker.ts', import.meta.url), {
        type: 'module',
      });

      const id = Math.random().toString(36).substring(2);

      worker.onmessage = (e: MessageEvent) => {
        if (settled) return;
        const data = e.data;
        if (!data) return;

        if (data.type === 'progress') {
          if (onProgress) {
            onProgress(data.current, data.total, data.sheetName, data.percent);
          }
        } else if (data.type === 'success') {
          settled = true;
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
          settled = true;
          cleanup();
          reject(new Error(friendlySpreadsheetError(data.error)));
        }
      };

      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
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
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error(err?.message || 'Failed to initialize conversion worker.'));
      }
    }
  });
}
