import * as docxPreview from 'docx-preview';
import JSZip from 'jszip';
import { PDFDocument, rgb, RGB, PDFFont, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { readFileBytes } from '../../utils/readFile';
import {
  getOrEmbedFont as getScriptFont,
  getScriptForCodePoint,
  segmentTextRuns,
  ScriptType,
} from './fontManager';

export type WordPaperSize = 'auto' | 'A4' | 'Letter';
export type WordMarginPreset = 'auto' | 'normal' | 'narrow' | 'wide';

export type WordErrorCode =
  | 'LEGACY_DOC'
  | 'MACRO_ENABLED'
  | 'ENCRYPTED_DOCX'
  | 'EMPTY_FILE'
  | 'INVALID_ZIP'
  | 'WRONG_OFFICE_FORMAT'
  | 'MISSING_XML'
  | 'EMPTY_DOCUMENT'
  | 'CANCELLED';

export class WordValidationError extends Error {
  readonly code: WordErrorCode;

  constructor(code: WordErrorCode, message: string) {
    super(message);
    this.name = 'WordValidationError';
    this.code = code;
  }
}

export interface WordConversionOptions {
  onProgress?: (percent: number, statusText: string) => void;
  onCancel?: (cancelFn: () => void) => void;
  signal?: AbortSignal;
  engine?: 'vector' | 'raster';
  paperSize?: WordPaperSize;
  margins?: WordMarginPreset;
}

export interface WordConversionSummary {
  pageCount: number;
  wordCount: number;
  imageCount: number;
  tableCount: number;
  engineUsed: 'vector' | 'raster';
  durationMs: number;
  warnings: string[];
}

export interface WordConversionResult {
  pdfBytes: Uint8Array;
  summary: WordConversionSummary;
}

export interface ParsedCssColor {
  color: RGB;
  alpha: number;
}

export interface NumberingRule {
  id: string;
  level: number;
  levelText: string;
  numFormat: string;
  start: number;
  suffix: string;
  isBullet: boolean;
  listStyleType: string;
}

/** Paper dimensions in CSS px at 96 DPI (1 in = 96 px = 72 pt) */
export const PAPER_SIZES_PX: Record<Exclude<WordPaperSize, 'auto'>, { width: number; height: number }> = {
  A4: { width: 793.7, height: 1122.52 },
  Letter: { width: 816, height: 1056 },
};

/** Margin presets in CSS px at 96 DPI */
export const MARGIN_PRESETS_PX: Record<Exclude<WordMarginPreset, 'auto'>, number> = {
  normal: 96, // 1.0 in (72 pt)
  narrow: 48, // 0.5 in (36 pt)
  wide: 144,  // 1.5 in (108 pt)
};

// In-memory font buffer cache to avoid re-fetching across pages/conversions
const fontBufferCache = new Map<string, ArrayBuffer>();

async function loadFontBuffer(url: string): Promise<ArrayBuffer | null> {
  if (fontBufferCache.has(url)) {
    return fontBufferCache.get(url)!;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    fontBufferCache.set(url, buf);
    return buf;
  } catch (e) {
    console.warn(`Could not load font from ${url}:`, e);
    return null;
  }
}

/** Checks for OLE2 Compound File Binary magic bytes (legacy .doc/.ppt/.xls or encrypted OOXML). */
export function isOle2Bytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  );
}

/** Checks for ZIP local file header magic bytes (50 4B 03 04). */
export function isZipBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

export function isDocmFilename(name?: string): boolean {
  return !!name && /\.docm$/i.test(name.trim());
}

export function isLegacyDocFilename(name?: string): boolean {
  return !!name && /\.(doc|dot)$/i.test(name.trim());
}

/** Detects image format from binary magic bytes with MIME/extension fallback. */
export function detectImageFormat(bytes: Uint8Array, src: string = ''): 'png' | 'jpg' | 'other' {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }
  const lower = src.toLowerCase();
  if (lower.startsWith('data:image/png')) return 'png';
  if (lower.startsWith('data:image/jpeg') || lower.startsWith('data:image/jpg')) return 'jpg';
  return 'other';
}

/** Detects whether an OLE2 buffer looks like an encrypted modern Office package. */
function looksLikeEncryptedOoxml(bytes: Uint8Array): boolean {
  try {
    const sample = new TextDecoder('utf-16le').decode(bytes.subarray(0, Math.min(bytes.length, 8192)));
    return sample.includes('EncryptedPackage') || sample.includes('EncryptionInfo');
  } catch {
    return false;
  }
}

/** Validates DOCX bytes and ZIP/OpenXML container integrity before rendering. */
export async function validateDocxContainer(
  bytes: Uint8Array,
  fileName?: string
): Promise<{ valid: true; hasMacros: boolean; mediaCount: number }> {
  if (bytes.length === 0) {
    throw new WordValidationError(
      'EMPTY_FILE',
      'The selected file is empty (0 bytes). Choose a valid Word (.docx) document.'
    );
  }

  if (isDocmFilename(fileName)) {
    throw new WordValidationError(
      'MACRO_ENABLED',
      'Macro-enabled Word files (.docm) are not supported. Open the document in Word, choose Save As, select Word Document (.docx) without macros, then add it here.'
    );
  }

  if (isOle2Bytes(bytes)) {
    if (looksLikeEncryptedOoxml(bytes)) {
      throw new WordValidationError(
        'ENCRYPTED_DOCX',
        'This Word document is password-protected or encrypted. Remove the password in Word or Google Docs, save as an unprotected .docx, then try again.'
      );
    }
    throw new WordValidationError(
      'LEGACY_DOC',
      'This is an older Word file (.doc). Clinch can convert .docx files. Open it in Word, Pages or Google Docs, save/export as .docx, then add it here.'
    );
  }

  if (isLegacyDocFilename(fileName)) {
    throw new WordValidationError(
      'LEGACY_DOC',
      'This is an older Word file (.doc). Clinch can convert .docx files. Open it in Word, Pages or Google Docs, save/export as .docx, then add it here.'
    );
  }

  if (!isZipBytes(bytes)) {
    throw new WordValidationError(
      'INVALID_ZIP',
      'Invalid Word document: the file is not a valid OpenXML (.docx) archive. Make sure it is not corrupted or renamed from another format.'
    );
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    throw new WordValidationError(
      'INVALID_ZIP',
      'The Word document archive appears to be corrupted or truncated and cannot be opened.'
    );
  }

  if (zip.file('ppt/presentation.xml')) {
    throw new WordValidationError(
      'WRONG_OFFICE_FORMAT',
      'This is a PowerPoint presentation (.pptx). Use the PowerPoint to PDF tool to convert slides.'
    );
  }

  if (zip.file('xl/workbook.xml')) {
    throw new WordValidationError(
      'WRONG_OFFICE_FORMAT',
      'This is an Excel spreadsheet (.xlsx). Use the Excel to PDF tool to convert spreadsheets.'
    );
  }

  const hasMacros = !!zip.file('word/vbaProject.bin');
  if (hasMacros) {
    throw new WordValidationError(
      'MACRO_ENABLED',
      'This document contains VBA macros (.docm). Open it in Word, save it as a standard Word Document (.docx) without macros, then add it here.'
    );
  }

  const contentTypes = zip.file('[Content_Types].xml');
  const documentXml = zip.file('word/document.xml');
  if (!contentTypes || !documentXml) {
    throw new WordValidationError(
      'MISSING_XML',
      'Invalid Word document: missing required OpenXML structure ([Content_Types].xml or word/document.xml).'
    );
  }

  const mediaCount = Object.keys(zip.files).filter(
    (name) => name.startsWith('word/media/') && !zip.files[name].dir
  ).length;

  return { valid: true, hasMacros, mediaCount };
}

/**
 * Maps CSS font properties to metric-compatible TrueType font URL
 */
export function resolveFontUrl(familyStr: string, weightStr: string | number, styleStr: string): string {
  const isBold = parseInt(String(weightStr), 10) >= 600 || String(weightStr).toLowerCase().includes('bold');
  const isItalic = String(styleStr).toLowerCase().includes('italic') || String(styleStr).toLowerCase().includes('oblique');
  const families = String(familyStr)
    .toLowerCase()
    .split(',')
    .map((part) => part.replace(/["']/g, '').trim())
    .filter(Boolean);

  let category: 'sans' | 'serif' | 'mono' = 'sans';
  for (const fam of families) {
    if (fam === 'sans-serif' || fam.includes('calibri') || fam.includes('carlito') || fam.includes('arial') || fam.includes('helvetica') || fam.includes('segoe') || fam.includes('verdana') || fam.includes('tahoma') || fam.includes('inter') || fam.includes('roboto') || fam.includes('open sans')) {
      category = 'sans';
      break;
    }
    if (fam === 'serif' || fam.includes('cambria') || fam.includes('times') || fam.includes('georgia') || fam.includes('garamond') || fam.includes('palatino') || fam.includes('caladea')) {
      category = 'serif';
      break;
    }
    if (fam === 'monospace' || fam.includes('courier') || fam.includes('consolas') || fam.includes('mono') || fam.includes('code') || fam.includes('menlo') || fam.includes('monaco')) {
      category = 'mono';
      break;
    }
  }

  if (category === 'serif') {
    if (isBold && isItalic) return '/fonts/LiberationSerif-BoldItalic.ttf';
    if (isBold) return '/fonts/LiberationSerif-Bold.ttf';
    if (isItalic) return '/fonts/LiberationSerif-Italic.ttf';
    return '/fonts/LiberationSerif-Regular.ttf';
  }

  if (category === 'mono') {
    if (isBold && isItalic) return '/fonts/LiberationMono-BoldItalic.ttf';
    if (isBold) return '/fonts/LiberationMono-Bold.ttf';
    if (isItalic) return '/fonts/LiberationMono-Italic.ttf';
    return '/fonts/LiberationMono-Regular.ttf';
  }

  if (isBold && isItalic) return '/fonts/LiberationSans-BoldItalic.ttf';
  if (isBold) return '/fonts/LiberationSans-Bold.ttf';
  if (isItalic) return '/fonts/LiberationSans-Italic.ttf';
  return '/fonts/LiberationSans-Regular.ttf';
}

function resolveStandardFont(url: string): StandardFonts {
  const isBold = url.includes('Bold');
  const isItalic = url.includes('Italic');
  if (url.includes('Serif')) {
    if (isBold && isItalic) return StandardFonts.TimesRomanBoldItalic;
    if (isBold) return StandardFonts.TimesRomanBold;
    if (isItalic) return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }
  if (url.includes('Mono')) {
    if (isBold && isItalic) return StandardFonts.CourierBoldOblique;
    if (isBold) return StandardFonts.CourierBold;
    if (isItalic) return StandardFonts.CourierOblique;
    return StandardFonts.Courier;
  }
  if (isBold && isItalic) return StandardFonts.HelveticaBoldOblique;
  if (isBold) return StandardFonts.HelveticaBold;
  if (isItalic) return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

/**
 * Parses CSS rgb/rgba (comma or space syntax) and hex colors into pdf-lib RGB + alpha.
 * Returns null if transparent or unparseable.
 */
export function parseCssColor(colorStr: string): ParsedCssColor | null {
  if (!colorStr) return null;
  const trimmed = colorStr.trim().toLowerCase();
  if (trimmed === 'transparent' || trimmed === 'none') return null;

  // rgb(r, g, b) / rgba(r, g, b, a) / rgb(r g b / a)
  const rgbMatch = trimmed.match(
    /^rgba?\(\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/
  );
  if (rgbMatch) {
    const parseChannel = (val: string) => {
      const n = parseFloat(val);
      return val.endsWith('%') ? n / 100 : n / 255;
    };
    const r = Math.min(1, Math.max(0, parseChannel(rgbMatch[1])));
    const g = Math.min(1, Math.max(0, parseChannel(rgbMatch[2])));
    const b = Math.min(1, Math.max(0, parseChannel(rgbMatch[3])));
    let alpha = 1;
    if (rgbMatch[4] !== undefined) {
      const a = parseFloat(rgbMatch[4]);
      alpha = rgbMatch[4].endsWith('%') ? a / 100 : a;
      alpha = Math.min(1, Math.max(0, alpha));
    }
    if (alpha <= 0.001) return null;
    return { color: rgb(r, g, b), alpha };
  }

  // Hex (#rgb, #rgba, #rrggbb, #rrggbbaa)
  const hexMatch = trimmed.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hexMatch) {
    let h = hexMatch[1];
    if (h.length === 3 || h.length === 4) {
      h = h.split('').map((ch) => ch + ch).join('');
    }
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const alpha = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    if (alpha <= 0.001) return null;
    return { color: rgb(r, g, b), alpha };
  }

  return null;
}

/** Strips non-printable control characters and normalizes NBSP / soft hyphens for PDF rendering. */
export function sanitizePdfText(str: string): string {
  let out = '';
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (cp === 0x00a0) {
      out += ' ';
      continue;
    }
    if (
      (cp >= 0x0000 && cp <= 0x0008) ||
      cp === 0x000b ||
      cp === 0x000c ||
      (cp >= 0x000e && cp <= 0x001f) ||
      cp === 0x007f ||
      cp === 0x00ad ||
      cp === 0x200b ||
      cp === 0x200c ||
      cp === 0x200d ||
      cp === 0xfeff
    ) {
      continue;
    }
    out += ch;
  }
  return out;
}

/** Checks if a string contains right-to-left (Arabic/Hebrew) characters. */
export function isRtlString(str: string): boolean {
  return /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(str);
}

/** Converts an integer (1-based) to Roman numerals. */
function toRoman(num: number): string {
  if (num <= 0 || num > 3999) return String(num);
  const map: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let rem = num;
  let out = '';
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

/** Converts an integer (1-based) to Excel/Word alphabetic sequence (a..z, aa..az). */
function toAlpha(num: number): string {
  if (num <= 0) return String(num);
  let n = num;
  let out = '';
  while (n > 0) {
    n--;
    out = String.fromCharCode(97 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}

/** Formats a list item counter value according to CSS list-style-type. */
export function formatListCounter(value: number, listStyleType: string): string {
  switch (listStyleType) {
    case 'disc':
      return '•';
    case 'circle':
      return '◦';
    case 'square':
      return '▪';
    case 'lower-alpha':
    case 'lower-latin':
      return toAlpha(value);
    case 'upper-alpha':
    case 'upper-latin':
      return toAlpha(value).toUpperCase();
    case 'lower-roman':
      return toRoman(value).toLowerCase();
    case 'upper-roman':
      return toRoman(value);
    case 'decimal-leading-zero':
      return value < 10 ? `0${value}` : String(value);
    case 'none':
      return '';
    case 'decimal':
    default:
      return String(value);
  }
}

/** Parses docx-preview numbering `<style>` rules so list bullets/numbers can be drawn as vector text. */
export function parseDocxNumberingRules(styleText: string): Map<string, NumberingRule> {
  const rules = new Map<string, NumberingRule>();
  if (!styleText) return rules;

  // Match e.g. p.docx-num-1-0:before { content: "..." ... }
  const beforeRegex = /([a-zA-Z0-9_-]+-num-(\d+)-(\d+)):before\s*\{([^}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = beforeRegex.exec(styleText)) !== null) {
    const key = `${m[2]}-${m[3]}`;
    const body = m[4];
    const contentMatch = body.match(/content:\s*([^;]+);?/);
    const rawContent = contentMatch ? contentMatch[1].trim() : '';

    // Check format inside counter(..., format)
    const fmtMatch = rawContent.match(/counter\([^,]+,\s*([a-z-]+)\)/);
    const numFormat = fmtMatch ? fmtMatch[1] : 'decimal';

    // Detect suffix (\9 tab, \a0 nbsp, space)
    let suffix = ' ';
    if (/\\9\b/.test(rawContent)) suffix = ' ';
    else if (/\\a0\b/i.test(rawContent)) suffix = ' ';

    const isBullet = !rawContent.includes('counter(');
    let levelText = rawContent;
    if (isBullet) {
      // Unwrap outer quotes & normalize Wingdings/private-use bullet glyphs
      const stripped = rawContent.replace(/["']/g, '').replace(/\\[0-9a-fA-F]+/g, '').trim();
      const levelNum = parseInt(m[3], 10);
      if (!stripped || /[\uF000-\uF0FF]/.test(stripped) || stripped === '·' || stripped === '•') {
        levelText = levelNum % 3 === 0 ? '•' : levelNum % 3 === 1 ? '◦' : '▪';
      } else if (stripped === 'o' || stripped === '○') {
        levelText = '◦';
      } else if (stripped === '§' || stripped === '■') {
        levelText = '▪';
      } else {
        levelText = stripped;
      }
    }

    rules.set(key, {
      id: m[2],
      level: parseInt(m[3], 10),
      levelText,
      numFormat,
      start: 1,
      suffix,
      isBullet,
      listStyleType: isBullet ? 'disc' : numFormat,
    });
  }

  // Match counter-set start offsets & base list-style-type
  const baseRegex = /([a-zA-Z0-9_-]+-num-(\d+)-(\d+))\s*\{([^}]*)\}/g;
  while ((m = baseRegex.exec(styleText)) !== null) {
    const key = `${m[2]}-${m[3]}`;
    const body = m[4];
    const startMatch = body.match(/counter-set:\s*[a-zA-Z0-9_-]+\s+(-?\d+)/);
    const listStyleMatch = body.match(/list-style-type:\s*([a-z-]+)/);

    const existing = rules.get(key);
    if (existing) {
      if (startMatch) existing.start = parseInt(startMatch[1], 10) + 1;
      if (listStyleMatch) existing.listStyleType = listStyleMatch[1];
    } else if (listStyleMatch) {
      rules.set(key, {
        id: m[2],
        level: parseInt(m[3], 10),
        levelText: '',
        numFormat: listStyleMatch[1],
        start: startMatch ? parseInt(startMatch[1], 10) + 1 : 1,
        suffix: ' ',
        isBullet: ['disc', 'circle', 'square'].includes(listStyleMatch[1]),
        listStyleType: listStyleMatch[1],
      });
    }
  }

  return rules;
}

/** Computes an aspect-ratio-preserving bounding rectangle centered inside the target box. */
export function computeAspectFitBox(
  naturalWidth: number,
  naturalHeight: number,
  boxX: number,
  boxY: number,
  boxWidth: number,
  boxHeight: number
): { x: number; y: number; width: number; height: number } {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0 ||
    boxWidth <= 0 ||
    boxHeight <= 0
  ) {
    return { x: boxX, y: boxY, width: Math.max(0, boxWidth), height: Math.max(0, boxHeight) };
  }

  const natRatio = naturalWidth / naturalHeight;
  const boxRatio = boxWidth / boxHeight;

  // Within 3% tolerance, draw at exact box dimensions (preserves authored DOCX sizing)
  if (Math.abs(natRatio - boxRatio) / natRatio <= 0.03) {
    return { x: boxX, y: boxY, width: boxWidth, height: boxHeight };
  }

  let drawW = boxWidth;
  let drawH = boxWidth / natRatio;
  if (drawH > boxHeight) {
    drawH = boxHeight;
    drawW = boxHeight * natRatio;
  }

  return {
    x: boxX + (boxWidth - drawW) / 2,
    y: boxY + (boxHeight - drawH) / 2,
    width: drawW,
    height: drawH,
  };
}

/** Predicate to determine whether a paginated page contains any visible content. */
export function isPageContentEmpty(page: {
  text: string;
  imageCount: number;
  tableCellCount: number;
  hasShapes: boolean;
}): boolean {
  if (page.text.replace(/\s+/g, '').length > 0) return false;
  if (page.imageCount > 0) return false;
  if (page.tableCellCount > 0) return false;
  if (page.hasShapes) return false;
  return true;
}

/** Splits a data URL into raw bytes without fragile regex assumptions. */
function decodeDataUrl(dataUrl: string): { bytes: Uint8Array; mime: string } | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = dataUrl.slice(5, commaIdx);
  const data = dataUrl.slice(commaIdx + 1);
  const mime = meta.split(';')[0] || 'application/octet-stream';

  try {
    if (meta.includes(';base64')) {
      const bin = atob(data.replace(/\s/g, ''));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return { bytes: out, mime };
    }
    const decoded = decodeURIComponent(data);
    return { bytes: new TextEncoder().encode(decoded), mime };
  } catch {
    return null;
  }
}

/** Converts non-PNG/JPEG images (WebP, GIF, BMP, SVG) to PNG bytes via canvas. */
async function rasterizeImageToPng(img: HTMLImageElement): Promise<Uint8Array | null> {
  try {
    const w = Math.max(1, img.naturalWidth || Math.round(img.getBoundingClientRect().width));
    const h = Math.max(1, img.naturalHeight || Math.round(img.getBoundingClientRect().height));
    // Clamp extreme canvas dimensions to stay within browser surface limits
    const maxDim = 4096;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    const decoded = decodeDataUrl(dataUrl);
    return decoded?.bytes || null;
  } catch {
    return null;
  }
}

/** Waits for an HTMLImageElement to decode (with timeout so broken images never hang). */
async function waitForImageReady(img: HTMLImageElement, timeoutMs = 4000): Promise<void> {
  if (img.complete && img.naturalWidth > 0) return;
  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
}

/** Measures outer vertical height of a child element including margins. */
function getOuterHeight(el: HTMLElement): { height: number; marginTop: number; marginBottom: number } {
  const rect = el.getBoundingClientRect();
  const cs = window.getComputedStyle(el);
  const marginTop = Math.max(0, parseFloat(cs.marginTop) || 0);
  const marginBottom = Math.max(0, parseFloat(cs.marginBottom) || 0);
  return { height: rect.height, marginTop, marginBottom };
}

/** Splits an oversized table element cleanly across page boundaries while repeating thead rows. */
function splitTableIntoChunks(
  table: HTMLTableElement,
  availableFirstPage: number,
  usableHeight: number
): HTMLTableElement[] {
  const thead = table.querySelector('thead');
  const tfoot = table.querySelector('tfoot');
  const bodyRows = Array.from(table.querySelectorAll('tbody > tr, :scope > tr')) as HTMLTableRowElement[];

  if (bodyRows.length <= 1) return [table];

  const headerHeight = thead ? thead.getBoundingClientRect().height : 0;
  const chunks: HTMLTableElement[] = [];

  const createChunkTable = (includeHeader: boolean): { tbl: HTMLTableElement; tbody: HTMLElement } => {
    const tbl = table.cloneNode(false) as HTMLTableElement;
    if (includeHeader && thead) {
      tbl.appendChild(thead.cloneNode(true));
    }
    const tbody = document.createElement('tbody');
    tbl.appendChild(tbody);
    return { tbl, tbody };
  };

  let cur = createChunkTable(true);
  let curH = headerHeight;
  let limit = Math.max(usableHeight * 0.25, availableFirstPage);

  for (const row of bodyRows) {
    const rowH = Math.max(12, row.getBoundingClientRect().height);
    if (curH + rowH > limit && cur.tbody.children.length > 0) {
      chunks.push(cur.tbl);
      cur = createChunkTable(true);
      curH = headerHeight;
      limit = usableHeight;
    }
    cur.tbody.appendChild(row.cloneNode(true));
    curH += rowH;
  }

  if (tfoot) {
    cur.tbl.appendChild(tfoot.cloneNode(true));
  }
  if (cur.tbody.children.length > 0) {
    chunks.push(cur.tbl);
  }

  return chunks.length > 0 ? chunks : [table];
}

/** Splits a tall <ul>/<ol> element across pages by <li> items. */
function splitListIntoChunks(
  list: HTMLElement,
  availableFirstPage: number,
  usableHeight: number
): HTMLElement[] {
  const items = Array.from(list.children).filter((c) => c.tagName === 'LI') as HTMLElement[];
  if (items.length <= 1) return [list];

  const chunks: HTMLElement[] = [];
  let curList = list.cloneNode(false) as HTMLElement;
  let curH = 0;
  let limit = Math.max(usableHeight * 0.25, availableFirstPage);
  let startIndex = 1;
  if (list.tagName === 'OL') {
    startIndex = parseInt(list.getAttribute('start') || '1', 10) || 1;
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const itemH = getOuterHeight(item).height + getOuterHeight(item).marginBottom;
    if (curH + itemH > limit && curList.children.length > 0) {
      chunks.push(curList);
      curList = list.cloneNode(false) as HTMLElement;
      if (list.tagName === 'OL') {
        curList.setAttribute('start', String(startIndex + i));
      }
      curH = 0;
      limit = usableHeight;
    }
    curList.appendChild(item.cloneNode(true));
    curH += itemH;
  }

  if (curList.children.length > 0) {
    chunks.push(curList);
  }

  return chunks.length > 0 ? chunks : [list];
}

/** Draws a CSS border segment if visible (alpha > 0, width > 0, style != none/hidden). */
function drawBorderEdge(
  page: ReturnType<PDFDocument['addPage']>,
  style: string,
  widthCss: number,
  colorStr: string,
  scale: number,
  start: { x: number; y: number },
  end: { x: number; y: number }
): void {
  if (!style || style === 'none' || style === 'hidden') return;
  const widthPt = widthCss * scale;
  if (!Number.isFinite(widthPt) || widthPt <= 0) return;
  const parsed = parseCssColor(colorStr);
  if (!parsed) return;

  const opts: Parameters<typeof page.drawLine>[0] = {
    start,
    end,
    thickness: Math.max(0.35, widthPt),
    color: parsed.color,
    opacity: parsed.alpha,
  };
  if (style === 'dashed') {
    opts.dashArray = [Math.max(2, widthPt * 3), Math.max(1.5, widthPt * 2)];
  } else if (style === 'dotted') {
    opts.dashArray = [Math.max(0.75, widthPt), Math.max(1.5, widthPt * 1.5)];
  }
  page.drawLine(opts);
}

/**
 * Splits a single DOM text token across line rects when Range.getClientRects() returns > 1 rect
 * (e.g. a very long URL wrapping mid-word).
 */
function measureTokenRectSlices(
  textNode: Text,
  startOffset: number,
  token: string
): { slice: string; rect: DOMRect }[] {
  const fullRange = document.createRange();
  fullRange.setStart(textNode, startOffset);
  fullRange.setEnd(textNode, startOffset + token.length);
  const fullRects = fullRange.getClientRects();
  if (fullRects.length === 0) return [];
  if (fullRects.length === 1) {
    return [{ slice: token, rect: fullRects[0] }];
  }

  // Group characters by line Y position
  const slices: { slice: string; rect: DOMRect }[] = [];
  let lineStart = 0;
  let lineTop: number | null = null;
  let lineRect: DOMRect | null = null;

  for (let i = 0; i < token.length; i++) {
    const chRange = document.createRange();
    chRange.setStart(textNode, startOffset + i);
    chRange.setEnd(textNode, startOffset + i + 1);
    const chRects = chRange.getClientRects();
    if (chRects.length === 0) continue;
    const r = chRects[0];
    if (lineTop === null) {
      lineTop = r.top;
      lineRect = r;
    } else if (Math.abs(r.top - lineTop) > r.height * 0.45) {
      slices.push({ slice: token.slice(lineStart, i), rect: lineRect! });
      lineStart = i;
      lineTop = r.top;
      lineRect = r;
    }
  }
  if (lineStart < token.length && lineRect) {
    slices.push({ slice: token.slice(lineStart), rect: lineRect });
  }
  return slices;
}

/** Checks if an element or any ancestor up to stopAt is hidden. */
function isElementVisible(el: HTMLElement, stopAt: HTMLElement): boolean {
  let cur: HTMLElement | null = el;
  while (cur && cur !== stopAt) {
    if (cur.tagName === 'STYLE' || cur.tagName === 'SCRIPT' || cur.tagName === 'NOSCRIPT') {
      return false;
    }
    const cs = window.getComputedStyle(cur);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (parseFloat(cs.opacity) <= 0.01) return false;
    cur = cur.parentElement;
  }
  return true;
}

/**
 * Primary client-side Word (.docx) to PDF conversion service.
 * Uses docx-preview layout + fontkit vector typography with metric-compatible Liberation
 * fonts and Noto Sans multi-script Unicode fallbacks.
 */
export async function convertWordToPDF(
  file: File,
  options: WordConversionOptions = {}
): Promise<WordConversionResult> {
  const startTime = Date.now();
  let isCancelled = false;
  const warnings = new Set<string>();
  const createdBlobUrls: string[] = [];

  const checkCancelled = () => {
    if (isCancelled || options.signal?.aborted) {
      throw new WordValidationError('CANCELLED', 'Conversion cancelled by user.');
    }
  };

  if (options.onCancel) {
    options.onCancel(() => {
      isCancelled = true;
    });
  }

  options.onProgress?.(5, 'Validating Word document format...');

  // 1. Read binary bytes
  const bytes = await readFileBytes(file);
  checkCancelled();

  // 2. Strict format & container validation
  await validateDocxContainer(bytes, file.name);
  checkCancelled();

  options.onProgress?.(14, 'Unpacking OpenXML document hierarchies...');

  // 3. Ensure JSZip is globally available for docx-preview
  if (typeof window !== 'undefined') {
    (window as unknown as { JSZip: typeof JSZip }).JSZip = JSZip;
  }

  // 4. Create hidden root with SEPARATE styleContainer and bodyContainer
  // Keeping styleContainer separate ensures paginator edits never wipe <style> rules!
  const root = document.createElement('div');
  root.className = 'clinch-word-render-viewport';
  root.style.cssText =
    'position: fixed; left: -12000px; top: 0; width: 1200px; visibility: hidden; pointer-events: none; z-index: -9999; background: #fff; color: #000;';

  const styleContainer = document.createElement('div');
  styleContainer.className = 'clinch-word-styles';
  const bodyContainer = document.createElement('div');
  bodyContainer.className = 'clinch-word-body';
  root.appendChild(styleContainer);
  root.appendChild(bodyContainer);
  document.body.appendChild(root);

  try {
    const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

    await docxPreview.renderAsync(arrayBuffer, bodyContainer, styleContainer, {
      inWrapper: true,
      hideWrapperOnPrint: false,
      ignoreHeight: false,
      ignoreWidth: false,
      ignoreFonts: false,
      breakPages: true,
      ignoreLastRenderedPageBreak: false,
      useBase64URL: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
      renderChanges: false,
      renderComments: false,
      renderAltChunks: true,
    });

    checkCancelled();

    // Wait for embedded images to decode before measuring layout
    const initialImgs = Array.from(bodyContainer.querySelectorAll('img')) as HTMLImageElement[];
    for (const img of initialImgs) {
      if (img.src.startsWith('blob:')) createdBlobUrls.push(img.src);
      await waitForImageReady(img);
      checkCancelled();
    }

    // Parse numbering rules generated by docx-preview for vector list bullets/numbers
    const allStyleText = Array.from(styleContainer.querySelectorAll('style'))
      .map((s) => s.textContent || '')
      .join('\n');
    const numberingRules = parseDocxNumberingRules(allStyleText);

    options.onProgress?.(28, 'Normalizing page dimensions and wide tables...');

    const paperSize = options.paperSize ?? 'auto';
    const marginPreset = options.margins ?? 'auto';

    // 5. Find wrapper & sections produced by docx-preview
    const wrapper = (bodyContainer.querySelector('.docx-wrapper') as HTMLElement | null) || bodyContainer;
    const rawSections = Array.from(wrapper.querySelectorAll('section.docx')) as HTMLElement[];

    if (rawSections.length === 0) {
      throw new WordValidationError(
        'EMPTY_DOCUMENT',
        'This Word document contains no readable pages or content.'
      );
    }

    // Apply paper size, margin overrides, image clamping, and wide table fitting BEFORE pagination
    for (const section of rawSections) {
      // Override padding/margins if requested
      if (marginPreset !== 'auto') {
        const px = MARGIN_PRESETS_PX[marginPreset];
        section.style.paddingTop = `${px}px`;
        section.style.paddingBottom = `${px}px`;
        section.style.paddingLeft = `${px}px`;
        section.style.paddingRight = `${px}px`;
      }

      // Override paper size if requested (preserving landscape orientation when authored landscape)
      if (paperSize !== 'auto') {
        const preset = PAPER_SIZES_PX[paperSize];
        const cs = window.getComputedStyle(section);
        const origW = parseFloat(section.style.width) || parseFloat(cs.width) || preset.width;
        const origH = parseFloat(section.style.minHeight) || parseFloat(cs.minHeight) || preset.height;
        const isLandscape = origW > origH;
        const targetW = isLandscape ? preset.height : preset.width;
        const targetH = isLandscape ? preset.width : preset.height;
        section.style.width = `${targetW}px`;
        section.style.minHeight = `${targetH}px`;
      }

      const cs = window.getComputedStyle(section);
      const secWidth = parseFloat(section.style.width) || parseFloat(cs.width) || 793.7;
      const padLeft = parseFloat(cs.paddingLeft) || 96;
      const padRight = parseFloat(cs.paddingRight) || 96;
      const usableWidth = Math.max(120, secWidth - padLeft - padRight);

      // Keep oversized images inside the printable area while preserving aspect ratio
      const imgs = Array.from(section.querySelectorAll('img')) as HTMLImageElement[];
      for (const img of imgs) {
        const rect = img.getBoundingClientRect();
        if (rect.width > usableWidth + 1) {
          img.style.maxWidth = `${usableWidth}px`;
          img.style.width = `${usableWidth}px`;
          img.style.height = 'auto';
        }
      }

      // Constrain wide tables so they never clip off the right edge of the page
      const tables = Array.from(section.querySelectorAll('table')) as HTMLTableElement[];
      for (const table of tables) {
        const tRect = table.getBoundingClientRect();
        if (table.scrollWidth > usableWidth + 2 || tRect.width > usableWidth + 2) {
          const overflowRatio = usableWidth / Math.max(table.scrollWidth, tRect.width);
          table.style.width = '100%';
          table.style.maxWidth = `${usableWidth}px`;
          table.style.tableLayout = 'fixed';
          table.style.wordBreak = 'break-word';
          table.style.overflowWrap = 'anywhere';

          // Reduce font size proportionally only if heavily overflowing
          if (overflowRatio < 0.92) {
            const scaleFactor = Math.max(0.62, overflowRatio);
            const curFontPx = parseFloat(window.getComputedStyle(table).fontSize) || 14;
            table.style.fontSize = `${Math.max(8, curFontPx * scaleFactor)}px`;
            warnings.add('Wide tables were automatically scaled to fit within page margins.');
          }
        }
      }

      // Also prevent long unbroken elements from escaping page width
      section.style.boxSizing = 'border-box';
      section.style.overflowWrap = 'break-word';
    }

    // Remove box-shadow / margin chrome from docx-preview wrapper so measurements stay exact
    if (wrapper !== bodyContainer) {
      wrapper.style.padding = '0';
      wrapper.style.background = 'transparent';
    }

    options.onProgress?.(36, 'Paginating layout and calculating geometries...');

    // 6. Smart DOM Paginator: divide content into physical pages, split tall tables/lists, preserve headers/footers
    const paginatedPages: HTMLElement[] = [];

    for (const section of rawSections) {
      checkCancelled();
      const cs = window.getComputedStyle(section);
      const secWidth = parseFloat(section.style.width) || parseFloat(cs.width) || 793.7;
      const targetHeight = parseFloat(section.style.minHeight) || parseFloat(cs.minHeight) || 1122.52;
      const padTop = parseFloat(cs.paddingTop) || 96;
      const padBottom = parseFloat(cs.paddingBottom) || 96;
      const usableHeight = Math.max(120, targetHeight - padTop - padBottom);

      const headerEl = section.querySelector(':scope > header') as HTMLElement | null;
      const footerEl = section.querySelector(':scope > footer') as HTMLElement | null;
      const articles = Array.from(section.querySelectorAll(':scope > article')) as HTMLElement[];

      if (articles.length === 0) {
        section.style.width = `${secWidth}px`;
        section.style.height = `${targetHeight}px`;
        section.style.margin = '0';
        paginatedPages.push(section);
        continue;
      }

      const totalArticleHeight = articles.reduce((sum, a) => sum + a.scrollHeight, 0);
      if (totalArticleHeight <= usableHeight + 8) {
        section.style.width = `${secWidth}px`;
        section.style.height = `${targetHeight}px`;
        section.style.margin = '0';
        paginatedPages.push(section);
        continue;
      }

      // Flatten direct children across articles in order
      const createEmptyPage = (templateArticle: HTMLElement): { page: HTMLElement; article: HTMLElement } => {
        const page = section.cloneNode(false) as HTMLElement;
        page.style.width = `${secWidth}px`;
        page.style.height = `${targetHeight}px`;
        page.style.minHeight = `${targetHeight}px`;
        page.style.margin = '0';
        if (headerEl) page.appendChild(headerEl.cloneNode(true));
        const art = templateArticle.cloneNode(false) as HTMLElement;
        page.appendChild(art);
        if (footerEl) page.appendChild(footerEl.cloneNode(true));
        return { page, article: art };
      };

      let cur = createEmptyPage(articles[0]);
      paginatedPages.push(cur.page);
      let curHeight = 0;
      let prevMarginBottom = 0;

      for (const article of articles) {
        const children = Array.from(article.children) as HTMLElement[];
        for (const child of children) {
          const { height: childH, marginTop, marginBottom } = getOuterHeight(child);
          const collapsedGap = Math.max(prevMarginBottom, marginTop);
          const available = usableHeight - (curHeight + collapsedGap);

          // Split oversized tables across pages with repeating thead rows
          if (child.tagName === 'TABLE' && childH > usableHeight && childH > available) {
            const tableChunks = splitTableIntoChunks(
              child as HTMLTableElement,
              cur.article.children.length === 0 ? usableHeight : available,
              usableHeight
            );
            for (let ti = 0; ti < tableChunks.length; ti++) {
              const chunk = tableChunks[ti];
              if (ti > 0 || (cur.article.children.length > 0 && available < 60)) {
                cur = createEmptyPage(article);
                paginatedPages.push(cur.page);
                curHeight = 0;
                prevMarginBottom = 0;
              }
              cur.article.appendChild(chunk);
              // Estimate placed chunk height after appending
              curHeight += childH / tableChunks.length;
            }
            prevMarginBottom = marginBottom;
            continue;
          }

          // Split oversized lists across pages by <li>
          if ((child.tagName === 'UL' || child.tagName === 'OL') && childH > usableHeight && childH > available) {
            const listChunks = splitListIntoChunks(
              child,
              cur.article.children.length === 0 ? usableHeight : available,
              usableHeight
            );
            for (let li = 0; li < listChunks.length; li++) {
              if (li > 0 || (cur.article.children.length > 0 && available < 48)) {
                cur = createEmptyPage(article);
                paginatedPages.push(cur.page);
                curHeight = 0;
                prevMarginBottom = 0;
              }
              cur.article.appendChild(listChunks[li]);
              curHeight += childH / listChunks.length;
            }
            prevMarginBottom = marginBottom;
            continue;
          }

          if (curHeight + collapsedGap + childH > usableHeight && cur.article.children.length > 0) {
            cur = createEmptyPage(article);
            paginatedPages.push(cur.page);
            curHeight = 0;
            prevMarginBottom = 0;
          }

          cur.article.appendChild(child.cloneNode(true));
          curHeight += (cur.article.children.length === 1 ? 0 : collapsedGap) + childH;
          prevMarginBottom = marginBottom;
        }
      }
    }

    // Mount paginated pages inside wrapper (WITHOUT clearing styleContainer!)
    wrapper.innerHTML = '';
    for (const p of paginatedPages) {
      wrapper.appendChild(p);
    }

    // Trim blank trailing pages (never drop all pages)
    while (paginatedPages.length > 1) {
      const last = paginatedPages[paginatedPages.length - 1];
      const article = last.querySelector('article') || last;
      const text = article.textContent || '';
      const imageCount = article.querySelectorAll('img').length;
      const tableCellCount = Array.from(article.querySelectorAll('td, th')).filter(
        (c) => (c.textContent || '').trim().length > 0 || c.querySelector('img')
      ).length;
      const hasShapes = article.querySelectorAll('svg, canvas, hr').length > 0;
      if (isPageContentEmpty({ text, imageCount, tableCellCount, hasShapes })) {
        last.remove();
        paginatedPages.pop();
      } else {
        break;
      }
    }

    const totalPages = paginatedPages.length;
    const totalText = paginatedPages.map((p) => p.textContent || '').join(' ');
    const wordCount = totalText.trim().split(/\s+/).filter(Boolean).length;
    let totalImagesDrawn = 0;
    const totalTables = wrapper.querySelectorAll('table').length;

    options.onProgress?.(45, `Typesetting ${totalPages} page${totalPages === 1 ? '' : 's'} with embedded fonts...`);

    // 7. Initialize PDF Document with Fontkit
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    const embeddedFonts = new Map<string, PDFFont>();
    const standardFallbackFonts = new Map<StandardFonts, PDFFont>();

    async function getOrEmbedStandardFont(sf: StandardFonts): Promise<PDFFont> {
      const cached = standardFallbackFonts.get(sf);
      if (cached) return cached;
      const font = await pdfDoc.embedFont(sf);
      standardFallbackFonts.set(sf, font);
      return font;
    }

    async function getOrEmbedFont(url: string): Promise<PDFFont> {
      const cached = embeddedFonts.get(url);
      if (cached) return cached;

      const buf = await loadFontBuffer(url);
      if (buf) {
        try {
          const font = await pdfDoc.embedFont(buf, { subset: true });
          embeddedFonts.set(url, font);
          return font;
        } catch {
          try {
            const font = await pdfDoc.embedFont(buf, { subset: false });
            embeddedFonts.set(url, font);
            return font;
          } catch (e) {
            console.warn(`Error embedding font from ${url}:`, e);
          }
        }
      }

      // Fallback to metric-equivalent built-in PDF StandardFont
      warnings.add('Some custom fonts fell back to standard PDF fonts.');
      const fallback = await getOrEmbedStandardFont(resolveStandardFont(url));
      embeddedFonts.set(url, fallback);
      return fallback;
    }

    // Preload default regular sans font
    await getOrEmbedFont('/fonts/LiberationSans-Regular.ttf');

    // Cache script fonts (Devanagari, Arabic, CJK) lazily on demand
    const scriptFontCache = new Map<ScriptType, PDFFont | null>();
    async function getFallbackScriptFont(script: ScriptType): Promise<PDFFont | null> {
      if (scriptFontCache.has(script)) return scriptFontCache.get(script)!;
      try {
        const font = await getScriptFont(pdfDoc, script);
        scriptFontCache.set(script, font);
        return font;
      } catch {
        scriptFontCache.set(script, null);
        return null;
      }
    }

    // Live list counter state across paginated pages for docx-preview numbering classes
    const listCounters = new Map<string, number>();
    const activeHtmlListCounters = new WeakMap<HTMLElement, number>();
    const seenUnsupportedGlyphs = new Set<string>();

    // Helper to safely draw text with script fallback and unsupported glyph stripping
    async function drawSafeText(
      pdfPage: ReturnType<PDFDocument['addPage']>,
      text: string,
      x: number,
      y: number,
      size: number,
      primaryFont: PDFFont,
      color: RGB,
      alpha: number
    ): Promise<void> {
      const cleaned = sanitizePdfText(text);
      if (!cleaned.trim()) return;

      // Fast path: pure ASCII / basic Latin punctuation uses primaryFont directly
      if (/^[\x20-\x7E\u00A1-\u024F\u2010-\u2027\u2030-\u205E\u20AC\u2122\u2190-\u2193\u2212]*$/.test(cleaned)) {
        try {
          pdfPage.drawText(cleaned, { x, y, size, font: primaryFont, color, opacity: alpha });
          return;
        } catch {
          // fall through to run-based fallback
        }
      }

      const runs = segmentTextRuns(cleaned);
      const hasRtl = runs.some((r) => r.isRtl);
      const orderedRuns = hasRtl ? [...runs].reverse() : runs;
      let cursorX = x;

      for (const run of orderedRuns) {
        let fontToUse = primaryFont;
        if (run.script !== 'latin') {
          const scriptFont = await getFallbackScriptFont(run.script);
          if (scriptFont) {
            fontToUse = scriptFont;
          }
        }

        // Remove any glyphs explicitly flagged unsupported (e.g. color emoji)
        let printable = '';
        for (const ch of run.text) {
          const cp = ch.codePointAt(0);
          if (cp === undefined) continue;
          if (getScriptForCodePoint(cp) === 'unsupported') {
            seenUnsupportedGlyphs.add(ch);
            continue;
          }
          printable += ch;
        }
        if (!printable) continue;

        try {
          pdfPage.drawText(printable, {
            x: cursorX,
            y,
            size,
            font: fontToUse,
            color,
            opacity: alpha,
          });
          cursorX += fontToUse.widthOfTextAtSize(printable, size);
        } catch {
          // Try character-by-character so a single missing glyph doesn't drop the whole word
          for (const ch of Array.from(printable)) {
            try {
              pdfPage.drawText(ch, {
                x: cursorX,
                y,
                size,
                font: fontToUse,
                color,
                opacity: alpha,
              });
              cursorX += fontToUse.widthOfTextAtSize(ch, size);
            } catch {
              seenUnsupportedGlyphs.add(ch);
            }
          }
        }
      }
    }

    // 8. Typeset each page
    const scale = 0.75; // 96 CSS px = 72 pt (1px = 0.75pt)
    const engineToUse = options.engine || 'vector';

    for (let pIdx = 0; pIdx < totalPages; pIdx++) {
      checkCancelled();

      const pElem = paginatedPages[pIdx];
      const pRect = pElem.getBoundingClientRect();
      const pageWidthPt = Math.max(72, pRect.width * scale);
      const pageHeightPt = Math.max(72, pRect.height * scale);

      const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

      // A. Page background fill (if non-white)
      const secStyle = window.getComputedStyle(pElem);
      const pageBg = parseCssColor(secStyle.backgroundColor);
      if (pageBg && (pageBg.color.red < 0.99 || pageBg.color.green < 0.99 || pageBg.color.blue < 0.99)) {
        pdfPage.drawRectangle({
          x: 0,
          y: 0,
          width: pageWidthPt,
          height: pageHeightPt,
          color: pageBg.color,
          opacity: pageBg.alpha,
        });
      }

      // B. Draw block & table cell backgrounds and borders (in DOM paint order)
      const boxElements = Array.from(
        pElem.querySelectorAll('table, td, th, p, div, blockquote, pre, hr, h1, h2, h3, h4, h5, h6, li')
      ) as HTMLElement[];

      for (const el of boxElements) {
        if (!isElementVisible(el, pElem)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        const cs = window.getComputedStyle(el);
        const x = (rect.left - pRect.left) * scale;
        const y = (rect.top - pRect.top) * scale;
        const w = rect.width * scale;
        const h = rect.height * scale;

        const isTableCell = el.tagName === 'TD' || el.tagName === 'TH';
        const isHr = el.tagName === 'HR';

        // Background fill (skip white on non-cell blocks to avoid covering borders/text underneath)
        const bg = parseCssColor(cs.backgroundColor);
        if (bg) {
          const isNearWhite = bg.color.red > 0.99 && bg.color.green > 0.99 && bg.color.blue > 0.99;
          if (isTableCell || !isNearWhite) {
            pdfPage.drawRectangle({
              x,
              y: pageHeightPt - y - h,
              width: w,
              height: h,
              color: bg.color,
              opacity: bg.alpha,
            });
          }
        }

        if (isHr) {
          const hrColor = parseCssColor(cs.borderTopColor) || parseCssColor(cs.color) || { color: rgb(0.65, 0.65, 0.65), alpha: 1 };
          pdfPage.drawLine({
            start: { x, y: pageHeightPt - y - h / 2 },
            end: { x: x + w, y: pageHeightPt - y - h / 2 },
            thickness: Math.max(0.5, (parseFloat(cs.borderTopWidth) || 1) * scale),
            color: hrColor.color,
            opacity: hrColor.alpha,
          });
          continue;
        }

        // Borders
        drawBorderEdge(
          pdfPage,
          cs.borderTopStyle,
          parseFloat(cs.borderTopWidth) || 0,
          cs.borderTopColor,
          scale,
          { x, y: pageHeightPt - y },
          { x: x + w, y: pageHeightPt - y }
        );
        drawBorderEdge(
          pdfPage,
          cs.borderBottomStyle,
          parseFloat(cs.borderBottomWidth) || 0,
          cs.borderBottomColor,
          scale,
          { x, y: pageHeightPt - y - h },
          { x: x + w, y: pageHeightPt - y - h }
        );
        drawBorderEdge(
          pdfPage,
          cs.borderLeftStyle,
          parseFloat(cs.borderLeftWidth) || 0,
          cs.borderLeftColor,
          scale,
          { x, y: pageHeightPt - y - h },
          { x, y: pageHeightPt - y }
        );
        drawBorderEdge(
          pdfPage,
          cs.borderRightStyle,
          parseFloat(cs.borderRightWidth) || 0,
          cs.borderRightColor,
          scale,
          { x: x + w, y: pageHeightPt - y - h },
          { x: x + w, y: pageHeightPt - y }
        );
      }

      // C. Draw Embedded Images (magic-byte format detection, non-PNG/JPG rasterization, aspect-fit)
      const imgElements = Array.from(pElem.querySelectorAll('img')) as HTMLImageElement[];
      for (const img of imgElements) {
        checkCancelled();
        if (!isElementVisible(img, pElem)) continue;
        try {
          await waitForImageReady(img);
          const iRect = img.getBoundingClientRect();
          const boxX = (iRect.left - pRect.left) * scale;
          const boxY = (iRect.top - pRect.top) * scale;
          const boxW = iRect.width * scale;
          const boxH = iRect.height * scale;

          if (!img.src || boxW <= 0 || boxH <= 0) continue;

          let imgData: Uint8Array | null = null;
          if (img.src.startsWith('data:')) {
            imgData = decodeDataUrl(img.src)?.bytes || null;
          } else {
            const res = await fetch(img.src);
            if (res.ok) {
              imgData = new Uint8Array(await res.arrayBuffer());
            }
          }

          if (!imgData || imgData.length === 0) continue;

          const format = detectImageFormat(imgData, img.src);
          let embedded;
          if (format === 'png') {
            embedded = await pdfDoc.embedPng(imgData);
          } else if (format === 'jpg') {
            embedded = await pdfDoc.embedJpg(imgData);
          } else {
            const pngBytes = await rasterizeImageToPng(img);
            if (!pngBytes) {
              warnings.add('An unsupported embedded image format could not be rendered.');
              continue;
            }
            embedded = await pdfDoc.embedPng(pngBytes);
          }

          // Clamp within page bounds and preserve aspect ratio
          const clampedX = Math.max(0, Math.min(boxX, pageWidthPt - 1));
          const clampedY = Math.max(0, Math.min(boxY, pageHeightPt - 1));
          const maxW = Math.min(boxW, pageWidthPt - clampedX);
          const maxH = Math.min(boxH, pageHeightPt - clampedY);
          const fitted = computeAspectFitBox(embedded.width, embedded.height, clampedX, clampedY, maxW, maxH);

          pdfPage.drawImage(embedded, {
            x: fitted.x,
            y: pageHeightPt - fitted.y - fitted.height,
            width: fitted.width,
            height: fitted.height,
          });
          totalImagesDrawn++;
        } catch (e) {
          console.warn('Could not embed image:', e);
          warnings.add('One or more embedded images could not be converted.');
        }
      }

      // D. Draw List Markers (docx-preview numbering classes & HTML <li> bullets/numbers)
      const listCandidates = Array.from(pElem.querySelectorAll('p[class*="-num-"], li')) as HTMLElement[];
      for (const item of listCandidates) {
        if (!isElementVisible(item, pElem)) continue;
        const cs = window.getComputedStyle(item);
        const fontUrl = resolveFontUrl(cs.fontFamily, cs.fontWeight, cs.fontStyle);
        const markerFont = await getOrEmbedFont(fontUrl);
        const textColor = parseCssColor(cs.color) || { color: rgb(0.1, 0.1, 0.1), alpha: 1 };
        const fontSizePt = Math.max(6, (parseFloat(cs.fontSize) || 14) * scale);

        let markerText = '';

        // 1) docx-preview numbering classes (e.g. docx-num-2-1)
        const numClassMatch = item.className.match(/[a-zA-Z0-9_-]+-num-(\d+)-(\d+)/);
        if (numClassMatch) {
          const numId = numClassMatch[1];
          const lvl = parseInt(numClassMatch[2], 10);
          const key = `${numId}-${lvl}`;
          const rule = numberingRules.get(key);
          if (rule) {
            const nextVal = (listCounters.get(key) ?? rule.start - 1) + 1;
            listCounters.set(key, nextVal);
            // Reset deeper sub-levels under the same list id
            for (const otherKey of Array.from(listCounters.keys())) {
              const [otherId, otherLvlStr] = otherKey.split('-');
              if (otherId === numId && parseInt(otherLvlStr, 10) > lvl) {
                listCounters.delete(otherKey);
              }
            }
            if (rule.isBullet) {
              markerText = rule.levelText || formatListCounter(nextVal, rule.listStyleType);
            } else {
              // Replace %1, %2, etc. with formatted counter values
              const resolved = rule.levelText
                ? rule.levelText
                    .replace(/["']/g, '')
                    .replace(/\\[0-9a-fA-F]+/g, '')
                    .replace(/counter\([^)]+-(\d+)-(\d+),\s*([a-z-]+)\)/g, (_, cid, clvl, cfmt) => {
                      const cKey = `${cid}-${clvl}`;
                      const cRule = numberingRules.get(cKey);
                      const cVal = listCounters.get(cKey) ?? cRule?.start ?? 1;
                      return formatListCounter(cVal, cfmt);
                    })
                : `${formatListCounter(nextVal, rule.listStyleType)}.`;
              markerText = resolved.trim() || `${formatListCounter(nextVal, rule.listStyleType)}.`;
            }
          } else {
            markerText = lvl % 3 === 0 ? '•' : lvl % 3 === 1 ? '◦' : '▪';
          }
        } else if (item.tagName === 'LI') {
          const parent = item.parentElement;
          const styleType = cs.listStyleType || (parent?.tagName === 'OL' ? 'decimal' : 'disc');
          if (parent && parent.tagName === 'OL') {
            const startAttr = parseInt(parent.getAttribute('start') || '1', 10) || 1;
            const prevCount = activeHtmlListCounters.get(parent) ?? startAttr - 1;
            const val = prevCount + 1;
            activeHtmlListCounters.set(parent, val);
            const formatted = formatListCounter(val, styleType);
            markerText = formatted ? `${formatted}.` : '';
          } else {
            markerText = formatListCounter(1, styleType);
          }
        }

        if (!markerText) continue;

        const rect = item.getBoundingClientRect();
        // Find the first text line Y position inside this list item
        let baselineY = (rect.top - pRect.top) * scale + fontSizePt;
        let firstTextX = (rect.left - pRect.left) * scale;
        const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT, null);
        const firstNode = walker.nextNode() as Text | null;
        if (firstNode && (firstNode.textContent || '').trim().length > 0) {
          const r = document.createRange();
          r.selectNodeContents(firstNode);
          const rects = r.getClientRects();
          if (rects.length > 0) {
            firstTextX = (rects[0].left - pRect.left) * scale;
            baselineY = (rects[0].top - pRect.top) * scale + rects[0].height * scale - fontSizePt * 0.22;
          }
        }

        let markerW = fontSizePt * 0.6;
        try {
          markerW = markerFont.widthOfTextAtSize(markerText, fontSizePt);
        } catch {
          // keep estimate
        }
        const gap = Math.max(4, fontSizePt * 0.35);
        const markerX = Math.max(8, firstTextX - markerW - gap);

        await drawSafeText(
          pdfPage,
          markerText,
          markerX,
          pageHeightPt - baselineY,
          fontSizePt,
          markerFont,
          textColor.color,
          textColor.alpha
        );
      }

      // E. Draw Vector Text Runs (Range.getClientRects with wrapped-token slicing + text decorations)
      const walker = document.createTreeWalker(pElem, NodeFilter.SHOW_TEXT, null);
      let textNode: Text | null;
      let tokenCounter = 0;

      while ((textNode = walker.nextNode() as Text | null)) {
        const parent = textNode.parentElement;
        if (!parent || !isElementVisible(parent, pElem)) continue;

        const cs = window.getComputedStyle(parent);
        const rawText = textNode.textContent || '';
        if (!rawText.trim()) continue;

        const fontSizePx = parseFloat(cs.fontSize) || 0;
        if (fontSizePx <= 0.5) continue;

        const fontUrl = resolveFontUrl(cs.fontFamily, cs.fontWeight, cs.fontStyle);
        const activeFont = await getOrEmbedFont(fontUrl);
        const textColor = parseCssColor(cs.color) || { color: rgb(0.1, 0.1, 0.1), alpha: 1 };
        const fontSizePt = Math.max(5.5, fontSizePx * scale);
        const textDeco = `${cs.textDecorationLine || ''} ${cs.textDecoration || ''}`;
        const hasUnderline = textDeco.includes('underline');
        const hasStrike = textDeco.includes('line-through');

        let charIdx = 0;
        const tokens = rawText.match(/\S+|\s+/g) || [];

        for (const tok of tokens) {
          const len = tok.length;
          if (tok.trim().length > 0) {
            if (++tokenCounter % 150 === 0) checkCancelled();

            const slices = measureTokenRectSlices(textNode, charIdx, tok);
            for (const { slice, rect: r } of slices) {
              if (!slice.trim() || r.width <= 0 || r.height <= 0) continue;

              const x = (r.left - pRect.left) * scale;
              const y = (r.top - pRect.top) * scale;
              const h = r.height * scale;
              const w = r.width * scale;
              const baselineY = y + h - fontSizePt * 0.22;
              const pdfY = pageHeightPt - baselineY;

              await drawSafeText(
                pdfPage,
                slice,
                x,
                pdfY,
                fontSizePt,
                activeFont,
                textColor.color,
                textColor.alpha
              );

              if (hasUnderline) {
                pdfPage.drawLine({
                  start: { x, y: pdfY - fontSizePt * 0.12 },
                  end: { x: x + w, y: pdfY - fontSizePt * 0.12 },
                  thickness: Math.max(0.4, fontSizePt * 0.06),
                  color: textColor.color,
                  opacity: textColor.alpha,
                });
              }

              if (hasStrike) {
                pdfPage.drawLine({
                  start: { x, y: pdfY + fontSizePt * 0.28 },
                  end: { x: x + w, y: pdfY + fontSizePt * 0.28 },
                  thickness: Math.max(0.4, fontSizePt * 0.06),
                  color: textColor.color,
                  opacity: textColor.alpha,
                });
              }
            }
          }
          charIdx += len;
        }
      }

      if (options.onProgress) {
        const pct = Math.round(50 + ((pIdx + 1) / totalPages) * 45);
        options.onProgress(pct, `Typesetting page ${pIdx + 1} of ${totalPages}...`);
      }

      // Yield event loop every page so UI stays responsive and Cancel clicks register
      await new Promise((r) => setTimeout(r, 0));
    }

    if (seenUnsupportedGlyphs.size > 0) {
      const sample = Array.from(seenUnsupportedGlyphs).slice(0, 5).join(' ');
      warnings.add(`Some unsupported symbols (${sample}) were omitted during PDF typesetting.`);
    }

    checkCancelled();
    options.onProgress?.(98, 'Packaging final PDF document streams...');

    const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
    options.onProgress?.(100, 'PDF ready');

    return {
      pdfBytes,
      summary: {
        pageCount: totalPages,
        wordCount,
        imageCount: totalImagesDrawn,
        tableCount: totalTables,
        engineUsed: engineToUse,
        durationMs: Date.now() - startTime,
        warnings: Array.from(warnings),
      },
    };
  } finally {
    root.remove();
    for (const url of createdBlobUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
  }
}
