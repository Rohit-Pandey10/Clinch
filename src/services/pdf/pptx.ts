import JSZip from 'jszip';
import { readFileBytes } from '../../utils/readFile';
import { LOCAL_LIMITS } from '../../config/limits';

export const EMU_PER_POINT = 12700;

export interface SkippedElementsSummary {
  charts: number;
  smartArt: number;
  videos: number;
  animations: number;
  complexGradients: number;
  unsupportedImages?: number;
}

export interface SlideDimensions {
  widthPt: number;
  heightPt: number;
  aspectLabel: string;
}

export interface PptxConversionResult {
  pdfBytes: Uint8Array;
  slideCount: number;
  slideDimensions: SlideDimensions;
  skippedElements: SkippedElementsSummary;
}

export interface PptxInspectMeta {
  slideCount: number;
  slideDimensions: SlideDimensions;
}

export interface StyledTextToken {
  text: string;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
  isUnderline?: boolean;
  color: [number, number, number];
  opacity?: number;
  isLineBreak?: boolean;
}

export type TextScript = 'latin' | 'devanagari' | 'arabic' | 'cjk' | 'common';

export type DetectedImageFormat = 'png' | 'jpeg' | 'gif' | 'webp' | 'bmp' | 'unknown';

export interface ColorTransformMods {
  /** Alpha in OOXML percentage units (0..100000, where 100000 = 100% opaque) */
  alpha?: number;
  /** Luminance modulation in OOXML percentage units (0..100000) */
  lumMod?: number;
  /** Luminance offset in OOXML percentage units (-100000..100000) */
  lumOff?: number;
  /** Tint in OOXML percentage units (0..100000) */
  tint?: number;
  /** Shade in OOXML percentage units (0..100000) */
  shade?: number;
}

export function isCancelledError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = (err as { message?: string }).message;
  return typeof msg === 'string' && msg.toLowerCase().includes('cancelled');
}

export function emuToPt(value: number | string | null | undefined, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : parseFloat(String(value));
  if (!Number.isFinite(parsed)) return fallback;
  return parsed / EMU_PER_POINT;
}

export function isOle2Magic(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  return (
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

export function isZipMagic(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08)
  );
}

export function detectImageFormat(bytes: Uint8Array): DetectedImageFormat {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpeg';
  }
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return 'gif';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'webp';
  }
  if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return 'bmp';
  }
  return 'unknown';
}

export function parseHexColor(hex?: string | null): [number, number, number] | null {
  if (!hex) return null;
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3 && /^[0-9a-fA-F]{3}$/.test(clean)) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  if (clean.length < 6 || !/^[0-9a-fA-F]{6}/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
  return [r, g, b];
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return [h, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let wrapped = t;
  if (wrapped < 0) wrapped += 1;
  if (wrapped > 1) wrapped -= 1;
  if (wrapped < 1 / 6) return p + (q - p) * 6 * wrapped;
  if (wrapped < 1 / 2) return q;
  if (wrapped < 2 / 3) return p + (q - p) * (2 / 3 - wrapped) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hueToRgb(p, q, h + 1 / 3),
    hueToRgb(p, q, h),
    hueToRgb(p, q, h - 1 / 3),
  ];
}

export function applyColorTransforms(
  baseRgb: [number, number, number],
  mods: ColorTransformMods
): { rgb: [number, number, number]; opacity: number } {
  let [r, g, b] = baseRgb;

  if (mods.lumMod !== undefined || mods.lumOff !== undefined) {
    const [h, s, l] = rgbToHsl(r, g, b);
    const mod = mods.lumMod !== undefined ? mods.lumMod / 100000 : 1;
    const off = mods.lumOff !== undefined ? mods.lumOff / 100000 : 0;
    const nextL = clamp01(l * mod + off);
    [r, g, b] = hslToRgb(h, s, nextL);
  }

  if (mods.tint !== undefined) {
    const t = clamp01(mods.tint / 100000);
    r = clamp01(r * t + (1 - t));
    g = clamp01(g * t + (1 - t));
    b = clamp01(b * t + (1 - t));
  }

  if (mods.shade !== undefined) {
    const s = clamp01(mods.shade / 100000);
    r = clamp01(r * s);
    g = clamp01(g * s);
    b = clamp01(b * s);
  }

  const opacity = mods.alpha !== undefined ? clamp01(mods.alpha / 100000) : 1;
  return { rgb: [clamp01(r), clamp01(g), clamp01(b)], opacity };
}

export function formatAspectLabel(widthPt: number, heightPt: number): string {
  if (!Number.isFinite(widthPt) || !Number.isFinite(heightPt) || widthPt <= 0 || heightPt <= 0) {
    return '16:9';
  }
  if (Math.abs(widthPt - 841.89) < 8 && Math.abs(heightPt - 595.28) < 8) return 'A4 Landscape';
  if (Math.abs(widthPt - 595.28) < 8 && Math.abs(heightPt - 841.89) < 8) return 'A4 Portrait';
  if (Math.abs(widthPt - 792) < 8 && Math.abs(heightPt - 612) < 8) return 'Letter Landscape';
  if (Math.abs(widthPt - 612) < 8 && Math.abs(heightPt - 792) < 8) return 'Letter Portrait';

  const ratio = widthPt / heightPt;
  const known: Array<{ label: string; ratio: number }> = [
    { label: '16:9', ratio: 16 / 9 },
    { label: '16:10', ratio: 16 / 10 },
    { label: '4:3', ratio: 4 / 3 },
    { label: '3:2', ratio: 3 / 2 },
    { label: '1:1', ratio: 1 },
    { label: '9:16', ratio: 9 / 16 },
    { label: '3:4', ratio: 3 / 4 },
  ];
  for (const item of known) {
    if (Math.abs(ratio - item.ratio) < 0.03) {
      return item.label;
    }
  }
  return `${Math.round(widthPt)} × ${Math.round(heightPt)} pt`;
}

export function parseSlideDimensions(
  sldSz: { cx?: string | null; cy?: string | null; type?: string | null } | null
): SlideDimensions {
  const defaultIs4x3 = sldSz?.type === 'screen4x3';
  const defaultCx = 9144000;
  const defaultCy = defaultIs4x3 ? 6858000 : 5143500;

  const rawCx = sldSz?.cx ? parseFloat(sldSz.cx) : NaN;
  const rawCy = sldSz?.cy ? parseFloat(sldSz.cy) : NaN;

  const cx = Number.isFinite(rawCx) && rawCx > 0 ? rawCx : defaultCx;
  const cy = Number.isFinite(rawCy) && rawCy > 0 ? rawCy : defaultCy;

  // Clamp to sensible PDF page bounds (72 pt to 14400 pt)
  const widthPt = Math.max(72, Math.min(14400, cx / EMU_PER_POINT));
  const heightPt = Math.max(72, Math.min(14400, cy / EMU_PER_POINT));

  return {
    widthPt: Number(widthPt.toFixed(2)),
    heightPt: Number(heightPt.toFixed(2)),
    aspectLabel: formatAspectLabel(widthPt, heightPt),
  };
}

/**
 * Resolves a relationship Target path relative to a zip entry's base directory.
 * Correctly handles leading '/', '../', './', percent-encoded characters, and avoids duplicate 'ppt/ppt/'.
 */
export function resolveZipPath(baseDir: string, target: string): string {
  let decoded: string;
  try {
    decoded = decodeURIComponent(target);
  } catch {
    decoded = target;
  }

  // Normalize slashes and drop query/fragment if any
  decoded = decoded.replace(/\\/g, '/').split('#')[0];

  const isRooted = decoded.startsWith('/');
  const seedParts = isRooted
    ? []
    : baseDir
        .replace(/\\/g, '/')
        .split('/')
        .filter((p) => p.length > 0);

  const relParts = decoded.split('/');
  const stack = [...seedParts];

  for (const part of relParts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(part);
    }
  }

  // Guard against accidental duplicate ppt/ppt/
  if (stack[0] === 'ppt' && stack[1] === 'ppt') {
    stack.shift();
  }

  return stack.join('/');
}

/**
 * Returns the relationship XML path for a given zip entry path.
 * E.g. 'ppt/slides/slide10.xml' -> 'ppt/slides/_rels/slide10.xml.rels'
 */
export function getRelsPath(entryPath: string): string {
  const normalized = entryPath.replace(/\\/g, '/');
  const slashIdx = normalized.lastIndexOf('/');
  if (slashIdx === -1) return `_rels/${normalized}.rels`;
  const dir = normalized.slice(0, slashIdx);
  const file = normalized.slice(slashIdx + 1);
  return `${dir}/_rels/${file}.rels`;
}

/**
 * Extracts the trailing numeric slide index from a slide XML path.
 * E.g. 'ppt/slides/slide10.xml' -> 10 (returns Infinity if not matched).
 */
export function getSlideNumberFromPath(path: string): number {
  const match = path.match(/(?:^|\/)slide(\d+)\.xml$/i);
  if (!match) return Number.POSITIVE_INFINITY;
  const num = parseInt(match[1], 10);
  return Number.isFinite(num) ? num : Number.POSITIVE_INFINITY;
}

/**
 * Numerically sorts slide paths so slide10.xml always follows slide9.xml.
 */
export function sortSlidePaths(paths: string[]): string[] {
  return [...paths].sort((a, b) => {
    const numA = getSlideNumberFromPath(a);
    const numB = getSlideNumberFromPath(b);
    if (numA !== numB) return numA - numB;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  });
}

export function decodeXmlEntities(input: string): string {
  if (!input || !input.includes('&')) return input;
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function getTextScript(codePoint: number): TextScript {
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
    (codePoint >= 0x3000 && codePoint <= 0x30ff) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7af) ||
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

export function detectNonLatinScripts(text: string): {
  devanagari: boolean;
  arabic: boolean;
  cjk: boolean;
} {
  let devanagari = false;
  let arabic = false;
  let cjk = false;
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (!cp) continue;
    const script = getTextScript(cp);
    if (script === 'devanagari') devanagari = true;
    else if (script === 'arabic') arabic = true;
    else if (script === 'cjk') cjk = true;
    if (devanagari && arabic && cjk) break;
  }
  return { devanagari, arabic, cjk };
}

/**
 * Cleans PPTX text for safe PDF glyph rendering:
 * - Normalizes CRLF/CR/LF and tabs
 * - Strips control characters, zero-width joiners/variation selectors, and color emoji
 * - Preserves printable Unicode text (Latin, Cyrillic, Greek, Devanagari, Arabic, CJK, symbols)
 */
export function sanitizeSlideText(text: string): string {
  if (!text) return '';
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/\u00a0/g, ' ')
    .replace(/\u200b|\u200c|\u200d|\ufeff/g, '');

  let out = '';
  for (const ch of normalized) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    // Allow newline (handled as soft break downstream)
    if (cp === 0x0a) {
      out += ch;
      continue;
    }
    // Strip ASCII control characters
    if (cp < 0x20 || cp === 0x7f) continue;
    // Strip variation selectors & emoji / pictographic ranges unsupported by text fonts
    if (
      (cp >= 0xfe00 && cp <= 0xfe0f) ||
      (cp >= 0x1f000 && cp <= 0x1faff) ||
      (cp >= 0x2600 && cp <= 0x27bf)
    ) {
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Word-wraps styled text tokens into lines that fit within `maxWidth`.
 * Preserves inline formatting across line breaks, respects explicit line-break tokens,
 * and breaks overly long single words at character boundaries to prevent overflow.
 */
export function wrapStyledTokens(
  tokens: StyledTextToken[],
  maxWidth: number,
  measureWidth: (text: string, fontSize: number, isBold: boolean, isItalic: boolean) => number
): StyledTextToken[][] {
  if (tokens.length === 0) return [];
  const safeMaxWidth = maxWidth > 0 ? maxWidth : Number.POSITIVE_INFINITY;

  // Split tokens into atomic chunks: line breaks, whitespace runs, or word segments
  const pieces: StyledTextToken[] = [];
  for (const token of tokens) {
    if (token.isLineBreak) {
      pieces.push(token);
      continue;
    }
    if (!token.text) continue;
    const parts = token.text.split(/(\n|\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (part === '\n') {
        pieces.push({ ...token, text: '', isLineBreak: true });
      } else {
        pieces.push({ ...token, text: part });
      }
    }
  }

  const lines: StyledTextToken[][] = [];
  let currentLine: StyledTextToken[] = [];
  let currentLineWidth = 0;

  const trimTrailingWhitespace = (line: StyledTextToken[]): StyledTextToken[] => {
    const copy = [...line];
    while (copy.length > 0) {
      const last = copy[copy.length - 1];
      const trimmed = last.text.replace(/\s+$/g, '');
      if (trimmed.length === 0) {
        copy.pop();
      } else {
        copy[copy.length - 1] = { ...last, text: trimmed };
        break;
      }
    }
    return copy;
  };

  const pushLine = () => {
    lines.push(trimTrailingWhitespace(currentLine));
    currentLine = [];
    currentLineWidth = 0;
  };

  const appendToLine = (piece: StyledTextToken, width: number) => {
    const prev = currentLine[currentLine.length - 1];
    if (
      prev &&
      !prev.isLineBreak &&
      prev.fontSize === piece.fontSize &&
      prev.isBold === piece.isBold &&
      prev.isItalic === piece.isItalic &&
      prev.isUnderline === piece.isUnderline &&
      prev.opacity === piece.opacity &&
      prev.color[0] === piece.color[0] &&
      prev.color[1] === piece.color[1] &&
      prev.color[2] === piece.color[2]
    ) {
      currentLine[currentLine.length - 1] = { ...prev, text: prev.text + piece.text };
    } else {
      currentLine.push({ ...piece });
    }
    currentLineWidth += width;
  };

  for (const piece of pieces) {
    if (piece.isLineBreak) {
      pushLine();
      continue;
    }

    const isWhitespace = /^\s+$/.test(piece.text);
    const pieceWidth = measureWidth(piece.text, piece.fontSize, piece.isBold, piece.isItalic);

    if (isWhitespace) {
      // Avoid leading whitespace on wrapped lines
      if (currentLine.length === 0) continue;
      if (currentLineWidth + pieceWidth <= safeMaxWidth) {
        appendToLine(piece, pieceWidth);
      } else {
        pushLine();
      }
      continue;
    }

    // Word fits on current line
    if (currentLineWidth + pieceWidth <= safeMaxWidth) {
      appendToLine(piece, pieceWidth);
      continue;
    }

    // Wrap to a fresh line if current line has content
    if (currentLine.length > 0) {
      pushLine();
    }

    // Word fits on the empty new line
    if (pieceWidth <= safeMaxWidth) {
      appendToLine(piece, pieceWidth);
      continue;
    }

    // Ultra-long single word: break by grapheme/code-point
    const chars = Array.from(piece.text);
    let chunk = '';
    let chunkWidth = 0;

    for (const ch of chars) {
      const chWidth = measureWidth(ch, piece.fontSize, piece.isBold, piece.isItalic);
      if (chunk.length > 0 && chunkWidth + chWidth > safeMaxWidth) {
        appendToLine({ ...piece, text: chunk }, chunkWidth);
        pushLine();
        chunk = ch;
        chunkWidth = chWidth;
      } else {
        chunk += ch;
        chunkWidth += chWidth;
      }
    }

    if (chunk.length > 0) {
      appendToLine({ ...piece, text: chunk }, chunkWidth);
    }
  }

  if (currentLine.length > 0 || lines.length === 0) {
    lines.push(trimTrailingWhitespace(currentLine));
  }

  return lines;
}

/**
 * Lightweight pre-flight inspection of a .pptx file to extract real slide count
 * and slide dimensions before conversion starts. Returns null if unreadable.
 */
export async function inspectPptxFile(file: File): Promise<PptxInspectMeta | null> {
  if (file.size === 0 || file.size > LOCAL_LIMITS.pptxInspectMaxBytes) return null;
  try {
    const zip = await JSZip.loadAsync(file);
    const presFile = zip.file('ppt/presentation.xml');
    if (!presFile) return null;
    const presXml = await presFile.async('text');

    const sldSzMatch = presXml.match(/<(?:\w+:)?sldSz\b([^>]*)\/?>/);
    const attrValue = (attrs: string, name: string): string | null => {
      const m = attrs.match(new RegExp(`\\b${name}="([^"]*)"`));
      return m ? m[1] : null;
    };

    const slideDimensions = parseSlideDimensions(
      sldSzMatch
        ? {
            cx: attrValue(sldSzMatch[1], 'cx'),
            cy: attrValue(sldSzMatch[1], 'cy'),
            type: attrValue(sldSzMatch[1], 'type'),
          }
        : null
    );

    const sldIdMatches = presXml.match(/<(?:\w+:)?sldId\b/g);
    let slideCount = sldIdMatches ? sldIdMatches.length : 0;

    if (slideCount === 0) {
      slideCount = Object.keys(zip.files).filter((p) =>
        /^ppt\/slides\/slide\d+\.xml$/i.test(p)
      ).length;
    }

    if (slideCount === 0) return null;
    return { slideCount, slideDimensions };
  } catch {
    return null;
  }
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

  if (bytes.length === 0) {
    throw new Error('The selected PowerPoint file is empty (0 bytes).');
  }
  if (isOle2Magic(bytes)) {
    throw new Error(
      'This is an older PowerPoint file (.ppt). Open it in PowerPoint, Keynote, or Google Slides, export as .pptx, and try again.'
    );
  }
  if (!isZipMagic(bytes)) {
    throw new Error(
      'Invalid PowerPoint file: missing a valid .pptx archive header. Make sure the file is not corrupted.'
    );
  }

  return new Promise((resolve, reject) => {
    let worker: Worker | null = null;
    let isTerminated = false;
    let settled = false;

    const cleanup = () => {
      if (worker && !isTerminated) {
        isTerminated = true;
        worker.terminate();
        worker = null;
      }
    };

    const settleResolve = (value: PptxConversionResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const settleReject = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    if (registerCancel) {
      registerCancel(() => {
        settleReject(new Error('Conversion was cancelled by user.'));
      });
    }

    try {
      worker = new Worker(new URL('../../workers/pptx.worker.ts', import.meta.url), {
        type: 'module',
      });

      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

      worker.onmessage = (e: MessageEvent) => {
        const data = e.data;
        if (!data || (data.id && data.id !== id)) return;

        if (data.type === 'progress') {
          if (onProgress && !settled) {
            onProgress(data.current, data.total, data.percent);
          }
        } else if (data.type === 'success') {
          settleResolve({
            pdfBytes: new Uint8Array(data.pdfBytes),
            slideCount: data.slideCount,
            slideDimensions: data.slideDimensions || parseSlideDimensions(null),
            skippedElements: data.skippedElements,
          });
        } else if (data.type === 'error') {
          settleReject(new Error(data.error || 'Failed to convert presentation to PDF.'));
        }
      };

      worker.onerror = (err) => {
        settleReject(new Error(err.message || 'Worker thread execution error.'));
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
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize PowerPoint conversion worker.';
      settleReject(new Error(msg));
    }
  });
}
