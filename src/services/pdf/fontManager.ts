import 'regenerator-runtime/runtime';
import { PDFDocument, PDFFont, PDFPage, Color, degrees } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

export type ScriptType = 'latin' | 'devanagari' | 'arabic' | 'cjk';

export interface TextRun {
  text: string;
  script: ScriptType;
  isRtl: boolean;
}

export interface GlyphCheckResult {
  hasUnsupported: boolean;
  unsupportedGlyphs: string[];
  cleanText: string;
  warning?: string;
}

// In-memory cache of raw font files
const fontBufferCache = new Map<string, Uint8Array>();
// WeakMap cache of embedded PDFFonts per PDFDocument
const docFontCache = new WeakMap<PDFDocument, Map<ScriptType, PDFFont>>();

const FONT_FILES: Record<ScriptType, string> = {
  latin: 'NotoSans-Regular.woff',
  devanagari: 'NotoSansDevanagari-Regular.woff',
  arabic: 'NotoSansArabic-Regular.woff',
  cjk: 'NotoSansSC-Regular.woff',
};

/**
 * Universal loader for font buffers working in both Node (Vitest) and Browser.
 */
async function loadFontBuffer(fileName: string): Promise<Uint8Array> {
  const cached = fontBufferCache.get(fileName);
  if (cached) return cached;

  if (typeof process !== 'undefined' && process.versions?.node) {
    const fs = await import('fs');
    const path = await import('path');
    const localPath = path.resolve(process.cwd(), 'public/fonts', fileName);
    if (fs.existsSync(localPath)) {
      const buf = new Uint8Array(fs.readFileSync(localPath));
      fontBufferCache.set(fileName, buf);
      return buf;
    }
  }

  const res = await fetch(`/fonts/${fileName}`);
  if (!res.ok) {
    throw new Error(`Failed to load font file ${fileName}: ${res.statusText}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);
  fontBufferCache.set(fileName, bytes);
  return bytes;
}

/**
 * Detect script family for a given Unicode code point.
 */
export function getScriptForCodePoint(codePoint: number): ScriptType | 'common' | 'unsupported' {
  // Emoji & pictographic symbols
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

  // Devanagari (Hindi, Marathi, Sanskrit, Nepali)
  if (
    (codePoint >= 0x0900 && codePoint <= 0x097f) ||
    (codePoint >= 0xa8e0 && codePoint <= 0xa8ff)
  ) {
    return 'devanagari';
  }

  // Arabic
  if (
    (codePoint >= 0x0600 && codePoint <= 0x06ff) ||
    (codePoint >= 0x0750 && codePoint <= 0x077f) ||
    (codePoint >= 0x08a0 && codePoint <= 0x08ff) ||
    (codePoint >= 0xfb50 && codePoint <= 0xfdff) ||
    (codePoint >= 0xfe70 && codePoint <= 0xfeff)
  ) {
    return 'arabic';
  }

  // CJK (Chinese, Japanese Kanji, Korean Hanja)
  if (
    (codePoint >= 0x4e00 && codePoint <= 0x9fff) ||
    (codePoint >= 0x3400 && codePoint <= 0x4dbf) ||
    (codePoint >= 0x3000 && codePoint <= 0x303f) ||
    (codePoint >= 0xff00 && codePoint <= 0xffef)
  ) {
    return 'cjk';
  }

  // ASCII / Latin / Punctuation
  if (codePoint <= 0x024f || (codePoint >= 0x2000 && codePoint <= 0x206f)) {
    // Digits, whitespace, common ASCII punctuation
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

  return 'latin';
}

/**
 * Checks text for unsupported glyphs (such as emoji).
 * Returns clean sanitized text and an informative warning message instead of throwing.
 */
export function detectUnsupportedGlyphs(text: string): GlyphCheckResult {
  const unsupportedSet = new Set<string>();
  const cleanChars: string[] = [];

  for (const char of text) {
    const cp = char.codePointAt(0);
    if (!cp) continue;
    const script = getScriptForCodePoint(cp);
    if (script === 'unsupported') {
      unsupportedSet.add(char);
    } else {
      cleanChars.push(char);
    }
  }

  const unsupportedGlyphs = Array.from(unsupportedSet);
  const hasUnsupported = unsupportedGlyphs.length > 0;
  const cleanText = cleanChars.join('');

  const warning = hasUnsupported
    ? `Some characters (${unsupportedGlyphs.join(' ')}) are not supported by the document fonts and were omitted.`
    : undefined;

  return {
    hasUnsupported,
    unsupportedGlyphs,
    cleanText,
    warning,
  };
}

/**
 * Segments text into contiguous runs of uniform script.
 */
export function segmentTextRuns(text: string): TextRun[] {
  const chars = Array.from(text);
  if (chars.length === 0) return [];

  const rawRuns: { text: string; script: ScriptType | 'common' }[] = [];
  let currentScript: ScriptType | 'common' | null = null;
  let currentRunText = '';

  for (const char of chars) {
    const cp = char.codePointAt(0)!;
    const script = getScriptForCodePoint(cp);
    const effectiveScript = script === 'unsupported' ? 'common' : script;

    if (currentScript === null) {
      currentScript = effectiveScript;
      currentRunText = char;
    } else if (effectiveScript === 'common' || currentScript === 'common' || effectiveScript === currentScript) {
      if (currentScript === 'common' && effectiveScript !== 'common') {
        currentScript = effectiveScript;
      }
      currentRunText += char;
    } else {
      rawRuns.push({ text: currentRunText, script: currentScript });
      currentScript = effectiveScript;
      currentRunText = char;
    }
  }

  if (currentRunText) {
    rawRuns.push({ text: currentRunText, script: currentScript ?? 'latin' });
  }

  // Resolve any remaining 'common' runs to Latin or adjacent script
  const resolvedRuns: TextRun[] = rawRuns.map((r, i) => {
    let script: ScriptType = 'latin';
    if (r.script !== 'common') {
      script = r.script;
    } else {
      const neighbor = rawRuns[i - 1]?.script !== 'common' ? rawRuns[i - 1]?.script : rawRuns[i + 1]?.script;
      if (neighbor && neighbor !== 'common') {
        script = neighbor;
      }
    }
    return {
      text: r.text,
      script,
      isRtl: script === 'arabic',
    };
  });

  return resolvedRuns;
}

/**
 * Ensures fontkit is registered and embeds the required font on the PDF document.
 */
export async function getOrEmbedFont(pdfDoc: PDFDocument, script: ScriptType): Promise<PDFFont> {
  let docMap = docFontCache.get(pdfDoc);
  if (!docMap) {
    docMap = new Map();
    docFontCache.set(pdfDoc, docMap);
    try {
      pdfDoc.registerFontkit(fontkit);
    } catch {}
  }

  const existing = docMap.get(script);
  if (existing) return existing;

  const fontFileName = FONT_FILES[script];
  const bytes = await loadFontBuffer(fontFileName);
  const embedded = await pdfDoc.embedFont(bytes, { subset: true });
  docMap.set(script, embedded);
  return embedded;
}

export interface DrawUnicodeTextOptions {
  fontSize: number;
  color: Color;
  opacity?: number;
  rotationAngle?: number;
  align?: 'left' | 'center' | 'right';
}

/**
 * Measures the total width across all segmented runs at a given font size.
 */
export async function measureUnicodeTextWidth(
  pdfDoc: PDFDocument,
  text: string,
  fontSize: number
): Promise<{ totalWidth: number; runs: { run: TextRun; font: PDFFont; width: number }[] }> {
  const glyphCheck = detectUnsupportedGlyphs(text);
  const textToDraw = glyphCheck.cleanText || text;
  const runs = segmentTextRuns(textToDraw);

  const measuredRuns: { run: TextRun; font: PDFFont; width: number }[] = [];
  let totalWidth = 0;

  for (const run of runs) {
    const font = await getOrEmbedFont(pdfDoc, run.script);
    let runWidth: number;
    try {
      runWidth = font.widthOfTextAtSize(run.text, fontSize);
    } catch {
      runWidth = run.text.length * (fontSize * 0.5);
    }
    measuredRuns.push({ run, font, width: runWidth });
    totalWidth += runWidth;
  }

  return { totalWidth, runs: measuredRuns };
}

/**
 * Draws Unicode text handling multiple scripts, RTL run reordering, and rotation.
 */
export async function drawUnicodeRunsAtCenter(
  page: PDFPage,
  pdfDoc: PDFDocument,
  text: string,
  centerX: number,
  centerY: number,
  options: DrawUnicodeTextOptions
): Promise<{ warning?: string }> {
  const glyphCheck = detectUnsupportedGlyphs(text);
  const textToDraw = glyphCheck.cleanText;
  if (!textToDraw) {
    return { warning: glyphCheck.warning };
  }

  const { totalWidth, runs } = await measureUnicodeTextWidth(pdfDoc, textToDraw, options.fontSize);
  const fontHeight = options.fontSize;
  const angle = options.rotationAngle ?? 0;
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Check if primary orientation is RTL
  const hasRtl = runs.some((r) => r.run.isRtl);
  const effectiveRuns = hasRtl ? [...runs].reverse() : runs;

  // Rotation offset formula:
  // x0 = cx - (w/2)*cos + (h/2)*sin
  // y0 = cy - (w/2)*sin - (h/2)*cos
  const startX = centerX - (totalWidth / 2) * cos + (fontHeight / 2) * sin;
  const startY = centerY - (totalWidth / 2) * sin - (fontHeight / 2) * cos;

  let currentOffset = 0;

  for (const item of effectiveRuns) {
    const runX = startX + currentOffset * cos;
    const runY = startY + currentOffset * sin;

    try {
      page.drawText(item.run.text, {
        x: runX,
        y: runY,
        size: options.fontSize,
        font: item.font,
        color: options.color,
        opacity: options.opacity ?? 1,
        rotate: degrees(angle),
      });
    } catch {
      // Graceful fallback: do not crash on unhandled glyphs
    }

    currentOffset += item.width;
  }

  return { warning: glyphCheck.warning };
}

/**
 * Draws Unicode text at a specific coordinate (x, y) with optional RTL run ordering.
 */
export async function drawUnicodeRunsAt(
  page: PDFPage,
  pdfDoc: PDFDocument,
  text: string,
  x: number,
  y: number,
  options: DrawUnicodeTextOptions
): Promise<{ warning?: string; totalWidth: number }> {
  const glyphCheck = detectUnsupportedGlyphs(text);
  const textToDraw = glyphCheck.cleanText;
  if (!textToDraw) {
    return { warning: glyphCheck.warning, totalWidth: 0 };
  }

  const { totalWidth, runs } = await measureUnicodeTextWidth(pdfDoc, textToDraw, options.fontSize);
  const angle = options.rotationAngle ?? 0;
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const hasRtl = runs.some((r) => r.run.isRtl);
  const effectiveRuns = hasRtl ? [...runs].reverse() : runs;

  let currentOffset = 0;

  for (const item of effectiveRuns) {
    const runX = x + currentOffset * cos;
    const runY = y + currentOffset * sin;

    try {
      page.drawText(item.run.text, {
        x: runX,
        y: runY,
        size: options.fontSize,
        font: item.font,
        color: options.color,
        opacity: options.opacity ?? 1,
        rotate: degrees(angle),
      });
    } catch {}

    currentOffset += item.width;
  }

  return { warning: glyphCheck.warning, totalWidth };
}

