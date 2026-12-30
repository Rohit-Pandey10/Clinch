import JSZip from 'jszip';
import { DOMParser } from '@xmldom/xmldom';
import {
  PDFDocument,
  rgb,
  StandardFonts,
  PDFPage,
  PDFFont,
  PDFImage,
  degrees,
  pushGraphicsState,
  popGraphicsState,
  rectangle,
  clip,
  endPath,
  LineCapStyle,
} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {
  SkippedElementsSummary,
  SlideDimensions,
  StyledTextToken,
  ColorTransformMods,
  emuToPt,
  isOle2Magic,
  isZipMagic,
  detectImageFormat,
  parseHexColor,
  applyColorTransforms,
  parseSlideDimensions,
  resolveZipPath,
  getRelsPath,
  sortSlidePaths,
  sanitizeSlideText,
  detectNonLatinScripts,
  getTextScript,
  wrapStyledTokens,
} from '../services/pdf/pptx';

export type { SkippedElementsSummary };

export interface PptxWorkerRequest {
  id: string;
  fileBytes: Uint8Array;
}

export type PptxWorkerMessage =
  | { type: 'progress'; id: string; current: number; total: number; percent: number }
  | {
      type: 'success';
      id: string;
      pdfBytes: Uint8Array;
      slideCount: number;
      slideDimensions: SlideDimensions;
      skippedElements: SkippedElementsSummary;
    }
  | { type: 'error'; id: string; error: string };

const ctx: Worker = self as unknown as Worker;

type RgbTuple = [number, number, number];
interface ResolvedPaint {
  rgb: RgbTuple;
  opacity: number;
}

interface TransformBox {
  x: number;
  y: number;
  w: number;
  h: number;
  rotDeg: number; // clockwise degrees in screen space (positive = CW)
  flipH: boolean;
  flipV: boolean;
}

interface GroupScale {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
}

interface PlaceholderDefaults {
  fontSize?: number;
  align?: string;
  isBold?: boolean;
  color?: ResolvedPaint;
}

type FontVariant = 'regular' | 'bold' | 'italic' | 'boldItalic';
type UnicodeScript = 'devanagari' | 'arabic' | 'cjk';

const DEFAULT_THEME_COLORS: Record<string, RgbTuple> = {
  dk1: [0.06, 0.09, 0.16],
  lt1: [1, 1, 1],
  dk2: [0.27, 0.33, 0.42],
  lt2: [0.93, 0.94, 0.96],
  tx1: [0.06, 0.09, 0.16],
  tx2: [0.32, 0.37, 0.45],
  bg1: [1, 1, 1],
  bg2: [0.95, 0.96, 0.98],
  accent1: [0.27, 0.45, 0.77],
  accent2: [0.93, 0.49, 0.19],
  accent3: [0.65, 0.65, 0.65],
  accent4: [1, 0.75, 0],
  accent5: [0.36, 0.61, 0.84],
  accent6: [0.44, 0.68, 0.28],
  hlink: [0.02, 0.39, 0.76],
  folHlink: [0.58, 0.27, 0.45],
};

const PRESET_COLORS: Record<string, RgbTuple> = {
  black: [0, 0, 0],
  white: [1, 1, 1],
  red: [1, 0, 0],
  green: [0, 0.5, 0],
  blue: [0, 0, 1],
  yellow: [1, 1, 0],
  cyan: [0, 1, 1],
  magenta: [1, 0, 1],
  orange: [1, 0.65, 0],
  purple: [0.5, 0, 0.5],
  gray: [0.5, 0.5, 0.5],
  grey: [0.5, 0.5, 0.5],
  lightGray: [0.83, 0.83, 0.83],
  lightGrey: [0.83, 0.83, 0.83],
  darkGray: [0.66, 0.66, 0.66],
  darkGrey: [0.66, 0.66, 0.66],
  silver: [0.75, 0.75, 0.75],
  navy: [0, 0, 0.5],
  teal: [0, 0.5, 0.5],
  maroon: [0.5, 0, 0],
  olive: [0.5, 0.5, 0],
  lime: [0, 1, 0],
};

// ---------------- Namespace-agnostic XML helpers ----------------

function getLocalName(node: Node | null | undefined): string {
  if (!node) return '';
  const el = node as Element;
  if (el.localName) return el.localName;
  const raw = el.tagName || node.nodeName || '';
  const idx = raw.indexOf(':');
  return idx >= 0 ? raw.slice(idx + 1) : raw;
}

function getDirectChildren(parent: Element | null | undefined, localName?: string): Element[] {
  if (!parent || !parent.childNodes) return [];
  const result: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i++) {
    const child = parent.childNodes[i];
    if (child.nodeType !== 1) continue;
    const el = child as Element;
    if (!localName || getLocalName(el) === localName) {
      result.push(el);
    }
  }
  return result;
}

function getDirectChild(parent: Element | null | undefined, localName: string): Element | null {
  if (!parent || !parent.childNodes) return null;
  for (let i = 0; i < parent.childNodes.length; i++) {
    const child = parent.childNodes[i];
    if (child.nodeType !== 1) continue;
    const el = child as Element;
    if (getLocalName(el) === localName) return el;
  }
  return null;
}

function findDescendants(root: Element | Document | null | undefined, localName: string): Element[] {
  if (!root) return [];
  const out: Element[] = [];
  const walk = (node: Node) => {
    const kids = node.childNodes;
    if (!kids) return;
    for (let i = 0; i < kids.length; i++) {
      const child = kids[i];
      if (child.nodeType !== 1) continue;
      const el = child as Element;
      if (getLocalName(el) === localName) out.push(el);
      walk(el);
    }
  };
  walk(root);
  return out;
}

function findFirstDescendant(root: Element | Document | null | undefined, localName: string): Element | null {
  if (!root) return null;
  const walk = (node: Node): Element | null => {
    const kids = node.childNodes;
    if (!kids) return null;
    for (let i = 0; i < kids.length; i++) {
      const child = kids[i];
      if (child.nodeType !== 1) continue;
      const el = child as Element;
      if (getLocalName(el) === localName) return el;
      const found = walk(el);
      if (found) return found;
    }
    return null;
  };
  return walk(root);
}

function getAttr(el: Element | null | undefined, name: string): string | null {
  if (!el || !el.attributes) return null;
  const direct = el.getAttribute(name);
  if (direct !== null && direct !== '') return direct;
  // Also match localName (handles r:id / ns0:id / id)
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    const attrLocal = attr.localName || (attr.name.includes(':') ? attr.name.split(':').pop() : attr.name);
    if (attrLocal === name && attr.value !== '') {
      return attr.value;
    }
  }
  return null;
}

function parseXmlSafe(xmlText: string, label: string): Document {
  let fatalError: string | null = null;
  const parser = new DOMParser({
    onError: (level, msg) => {
      if (level === 'fatalError' && !fatalError) {
        fatalError = msg;
      }
    },
  });
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (fatalError || !doc || !doc.documentElement) {
    throw new Error(`Malformed XML inside ${label}${fatalError ? `: ${fatalError}` : ''}`);
  }
  return doc as unknown as Document;
}

// ---------------- Relationship & Theme Loading ----------------

interface RelEntry {
  target: string;
  type: string;
}

async function loadRelsMap(zip: JSZip, entryPath: string): Promise<Record<string, RelEntry>> {
  const relsPath = getRelsPath(entryPath);
  const relsFile = zip.file(relsPath);
  const map: Record<string, RelEntry> = {};
  if (!relsFile) return map;

  try {
    const text = await relsFile.async('text');
    const doc = parseXmlSafe(text, relsPath);
    const nodes = findDescendants(doc, 'Relationship');
    for (const node of nodes) {
      const id = getAttr(node, 'Id');
      const target = getAttr(node, 'Target');
      const type = getAttr(node, 'Type') || '';
      const mode = getAttr(node, 'TargetMode') || '';
      if (id && target && mode.toLowerCase() !== 'external') {
        map[id] = { target, type };
      }
    }
  } catch {
    // Missing/unreadable rels should not crash entire deck
  }
  return map;
}

function getDirname(path: string): string {
  const idx = path.lastIndexOf('/');
  return idx >= 0 ? path.slice(0, idx) : '';
}

function parseColorElement(colorNode: Element, themeColors: Record<string, RgbTuple>, phClr?: RgbTuple): ResolvedPaint | null {
  const local = getLocalName(colorNode);
  let base: RgbTuple | null = null;

  if (local === 'srgbClr') {
    base = parseHexColor(getAttr(colorNode, 'val'));
  } else if (local === 'schemeClr') {
    const val = getAttr(colorNode, 'val') || '';
    if (val === 'phClr' && phClr) {
      base = phClr;
    } else {
      base = themeColors[val] || DEFAULT_THEME_COLORS[val] || null;
    }
  } else if (local === 'prstClr') {
    const val = getAttr(colorNode, 'val') || '';
    base = PRESET_COLORS[val] || null;
  } else if (local === 'sysClr') {
    base = parseHexColor(getAttr(colorNode, 'lastClr')) || parseHexColor(getAttr(colorNode, 'val'));
  }

  if (!base) return null;

  const mods: ColorTransformMods = {};
  for (const child of getDirectChildren(colorNode)) {
    const name = getLocalName(child);
    const valStr = getAttr(child, 'val');
    if (!valStr) continue;
    const val = parseFloat(valStr);
    if (!Number.isFinite(val)) continue;
    if (name === 'alpha') mods.alpha = val;
    else if (name === 'lumMod') mods.lumMod = val;
    else if (name === 'lumOff') mods.lumOff = val;
    else if (name === 'tint') mods.tint = val;
    else if (name === 'shade') mods.shade = val;
  }

  return applyColorTransforms(base, mods);
}

function extractColorFromFillNode(
  fillNode: Element | null | undefined,
  themeColors: Record<string, RgbTuple>,
  phClr?: RgbTuple
): ResolvedPaint | null {
  if (!fillNode) return null;
  for (const child of getDirectChildren(fillNode)) {
    const parsed = parseColorElement(child, themeColors, phClr);
    if (parsed) return parsed;
  }
  return null;
}

/**
 * Extracts ONLY the direct fill (solidFill or flattened gradFill) of a shape/bg/run property element.
 * Respects <a:noFill/> so borders/shadows never bleed into shape fills.
 */
function extractDirectFill(
  propsEl: Element | null | undefined,
  themeColors: Record<string, RgbTuple>,
  skipped: SkippedElementsSummary,
  phClr?: RgbTuple
): { paint: ResolvedPaint | null; explicitNoFill: boolean; hasFillNode: boolean } {
  if (!propsEl) return { paint: null, explicitNoFill: false, hasFillNode: false };

  for (const child of getDirectChildren(propsEl)) {
    const name = getLocalName(child);
    if (name === 'noFill') {
      return { paint: null, explicitNoFill: true, hasFillNode: true };
    }
    if (name === 'solidFill') {
      const paint = extractColorFromFillNode(child, themeColors, phClr);
      return { paint, explicitNoFill: false, hasFillNode: true };
    }
    if (name === 'gradFill') {
      const gsLst = getDirectChild(child, 'gsLst');
      const stops = gsLst ? getDirectChildren(gsLst, 'gs') : [];
      if (stops.length > 1) {
        skipped.complexGradients++;
      }
      // Pick first valid gradient stop (fallback visual approximation)
      for (const stop of stops) {
        const paint = extractColorFromFillNode(stop, themeColors, phClr);
        if (paint) {
          return { paint, explicitNoFill: false, hasFillNode: true };
        }
      }
      return { paint: null, explicitNoFill: false, hasFillNode: true };
    }
  }

  return { paint: null, explicitNoFill: false, hasFillNode: false };
}

function extractDirectStroke(
  propsEl: Element | null | undefined,
  themeColors: Record<string, RgbTuple>
): { paint: ResolvedPaint; widthPt: number } | null {
  if (!propsEl) return null;
  const ln = getDirectChild(propsEl, 'ln');
  if (!ln) return null;
  if (getDirectChild(ln, 'noFill')) return null;

  const solidFill = getDirectChild(ln, 'solidFill');
  let paint = solidFill ? extractColorFromFillNode(solidFill, themeColors) : null;
  if (!paint) {
    const gradFill = getDirectChild(ln, 'gradFill');
    const gs = gradFill ? findFirstDescendant(gradFill, 'gs') : null;
    if (gs) paint = extractColorFromFillNode(gs, themeColors);
  }
  if (!paint) return null;

  const wAttr = getAttr(ln, 'w');
  const widthPt = wAttr ? Math.max(0.25, Math.min(20, emuToPt(wAttr, 0.75))) : 0.75;
  return { paint, widthPt };
}

async function loadThemeColors(zip: JSZip, themePath?: string): Promise<Record<string, RgbTuple>> {
  const colors: Record<string, RgbTuple> = { ...DEFAULT_THEME_COLORS };
  const candidate = themePath || Object.keys(zip.files).find((p) => /^ppt\/theme\/theme\d*\.xml$/i.test(p));
  if (!candidate) return colors;

  const themeFile = zip.file(candidate);
  if (!themeFile) return colors;

  try {
    const xmlStr = await themeFile.async('text');
    const doc = parseXmlSafe(xmlStr, candidate);
    const clrScheme = findFirstDescendant(doc, 'clrScheme');
    if (!clrScheme) return colors;

    for (const child of getDirectChildren(clrScheme)) {
      const slot = getLocalName(child);
      const srgb = getDirectChild(child, 'srgbClr');
      const sys = getDirectChild(child, 'sysClr');
      const rgbVal = srgb
        ? parseHexColor(getAttr(srgb, 'val'))
        : sys
          ? parseHexColor(getAttr(sys, 'lastClr')) || parseHexColor(getAttr(sys, 'val'))
          : null;
      if (rgbVal) {
        colors[slot] = rgbVal;
      }
    }

    // Default mappings for tx1/tx2/bg1/bg2
    if (colors.dk1) colors.tx1 = colors.dk1;
    if (colors.dk2) colors.tx2 = colors.dk2;
    if (colors.lt1) colors.bg1 = colors.lt1;
    if (colors.lt2) colors.bg2 = colors.lt2;
  } catch {
    // Fallback to default Office theme colors
  }
  return colors;
}

function applyClrMap(baseTheme: Record<string, RgbTuple>, masterDoc: Document | null): Record<string, RgbTuple> {
  if (!masterDoc) return baseTheme;
  const clrMap = findFirstDescendant(masterDoc, 'clrMap');
  if (!clrMap) return baseTheme;

  const mapped: Record<string, RgbTuple> = { ...baseTheme };
  const keys = ['bg1', 'tx1', 'bg2', 'tx2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
  for (const key of keys) {
    const target = getAttr(clrMap, key);
    if (target && baseTheme[target]) {
      mapped[key] = baseTheme[target];
    }
  }
  return mapped;
}

// ---------------- Font Loading & Unicode Support ----------------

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

class FontManager {
  private pdfDoc: PDFDocument;
  private latin: Record<FontVariant, PDFFont>;
  private unicodeCache: Partial<Record<UnicodeScript, PDFFont | null>> = {};

  constructor(pdfDoc: PDFDocument, latin: Record<FontVariant, PDFFont>) {
    this.pdfDoc = pdfDoc;
    this.latin = latin;
  }

  static async create(pdfDoc: PDFDocument): Promise<FontManager> {
    pdfDoc.registerFontkit(fontkit);

    const [regBytes, boldBytes, italicBytes, boldItalicBytes] = await Promise.all([
      loadFontBytes('/fonts/LiberationSans-Regular.ttf'),
      loadFontBytes('/fonts/LiberationSans-Bold.ttf'),
      loadFontBytes('/fonts/LiberationSans-Italic.ttf'),
      loadFontBytes('/fonts/LiberationSans-BoldItalic.ttf'),
    ]);

    const embedOrFallback = async (bytes: Uint8Array | null, fallback: StandardFonts): Promise<PDFFont> => {
      if (bytes) {
        try {
          return await pdfDoc.embedFont(bytes, { subset: true });
        } catch {
          try {
            return await pdfDoc.embedFont(bytes);
          } catch {
            // Fall through to standard font
          }
        }
      }
      return await pdfDoc.embedStandardFont(fallback);
    };

    const [regular, bold, italic, boldItalic] = await Promise.all([
      embedOrFallback(regBytes, StandardFonts.Helvetica),
      embedOrFallback(boldBytes || regBytes, StandardFonts.HelveticaBold),
      embedOrFallback(italicBytes || regBytes, StandardFonts.HelveticaOblique),
      embedOrFallback(boldItalicBytes || boldBytes || regBytes, StandardFonts.HelveticaBoldOblique),
    ]);

    return new FontManager(pdfDoc, { regular, bold, italic, boldItalic });
  }

  getLatinFont(isBold: boolean, isItalic: boolean): PDFFont {
    if (isBold && isItalic) return this.latin.boldItalic;
    if (isBold) return this.latin.bold;
    if (isItalic) return this.latin.italic;
    return this.latin.regular;
  }

  async ensureUnicodeFontsForText(text: string): Promise<void> {
    const scripts = detectNonLatinScripts(text);
    const toLoad: Array<{ key: UnicodeScript; url: string }> = [];
    if (scripts.devanagari && this.unicodeCache.devanagari === undefined) {
      toLoad.push({ key: 'devanagari', url: '/fonts/NotoSansDevanagari-Regular.woff' });
    }
    if (scripts.arabic && this.unicodeCache.arabic === undefined) {
      toLoad.push({ key: 'arabic', url: '/fonts/NotoSansArabic-Regular.woff' });
    }
    if (scripts.cjk && this.unicodeCache.cjk === undefined) {
      toLoad.push({ key: 'cjk', url: '/fonts/NotoSansSC-Regular.woff' });
    }

    await Promise.all(
      toLoad.map(async ({ key, url }) => {
        const bytes = await loadFontBytes(url);
        if (!bytes) {
          this.unicodeCache[key] = null;
          return;
        }
        try {
          this.unicodeCache[key] = await this.pdfDoc.embedFont(bytes, { subset: true });
        } catch {
          try {
            this.unicodeCache[key] = await this.pdfDoc.embedFont(bytes);
          } catch {
            this.unicodeCache[key] = null;
          }
        }
      })
    );
  }

  getFontForScript(script: 'latin' | UnicodeScript, isBold: boolean, isItalic: boolean): PDFFont {
    if (script !== 'latin') {
      const uni = this.unicodeCache[script];
      if (uni) return uni;
    }
    return this.getLatinFont(isBold, isItalic);
  }

  segmentByScript(text: string): Array<{ text: string; script: 'latin' | UnicodeScript; isRtl: boolean }> {
    const chars = Array.from(text);
    if (chars.length === 0) return [];

    const raw: Array<{ text: string; script: 'latin' | UnicodeScript | 'common' }> = [];
    let curScript: 'latin' | UnicodeScript | 'common' | null = null;
    let curText = '';

    for (const ch of chars) {
      const cp = ch.codePointAt(0)!;
      const sc = getTextScript(cp);
      if (curScript === null) {
        curScript = sc;
        curText = ch;
      } else if (sc === 'common' || curScript === 'common' || sc === curScript) {
        if (curScript === 'common' && sc !== 'common') curScript = sc;
        curText += ch;
      } else {
        raw.push({ text: curText, script: curScript });
        curScript = sc;
        curText = ch;
      }
    }
    if (curText) {
      raw.push({ text: curText, script: curScript ?? 'latin' });
    }

    return raw.map((seg, idx) => {
      let resolved: 'latin' | UnicodeScript = 'latin';
      if (seg.script !== 'common') {
        resolved = seg.script;
      } else {
        const prev = raw[idx - 1]?.script;
        const next = raw[idx + 1]?.script;
        if (prev && prev !== 'common') resolved = prev;
        else if (next && next !== 'common') resolved = next;
      }
      return { text: seg.text, script: resolved, isRtl: resolved === 'arabic' };
    });
  }

  measureTextWidth(text: string, fontSize: number, isBold: boolean, isItalic: boolean): number {
    if (!text) return 0;
    const segments = this.segmentByScript(text);
    let total = 0;
    for (const seg of segments) {
      const font = this.getFontForScript(seg.script, isBold, isItalic);
      try {
        total += font.widthOfTextAtSize(seg.text, fontSize);
      } catch {
        total += seg.text.length * fontSize * 0.52;
      }
    }
    return total;
  }

  drawText(
    page: PDFPage,
    text: string,
    x: number,
    y: number,
    fontSize: number,
    isBold: boolean,
    isItalic: boolean,
    color: RgbTuple,
    opacity = 1
  ): number {
    if (!text) return 0;
    const segments = this.segmentByScript(text);
    const hasRtl = segments.some((s) => s.isRtl);
    const ordered = hasRtl ? [...segments].reverse() : segments;

    let cursorX = x;
    for (const seg of ordered) {
      const font = this.getFontForScript(seg.script, isBold, isItalic);
      try {
        page.drawText(seg.text, {
          x: cursorX,
          y,
          size: fontSize,
          font,
          color: rgb(color[0], color[1], color[2]),
          opacity,
        });
        cursorX += font.widthOfTextAtSize(seg.text, fontSize);
      } catch {
        // Glyph-by-glyph fallback so one unencodable character doesn't wipe out the run
        for (const ch of Array.from(seg.text)) {
          try {
            page.drawText(ch, {
              x: cursorX,
              y,
              size: fontSize,
              font,
              color: rgb(color[0], color[1], color[2]),
              opacity,
            });
            cursorX += font.widthOfTextAtSize(ch, fontSize);
          } catch {
            cursorX += fontSize * 0.35;
          }
        }
      }
    }
    return cursorX - x;
  }
}

// ---------------- Image Embedding & Caching ----------------

async function convertRasterToPng(bytes: Uint8Array, mime: string): Promise<Uint8Array | null> {
  if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined') {
    return null;
  }
  try {
    const blob = new Blob([bytes.slice()], { type: mime });
    const bitmap = await createImageBitmap(blob);
    try {
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d');
      if (!context) return null;
      context.drawImage(bitmap, 0, 0);
      const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
      const buf = await pngBlob.arrayBuffer();
      return new Uint8Array(buf);
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}

async function embedImageCached(
  zip: JSZip,
  pdfDoc: PDFDocument,
  imageCache: Map<string, PDFImage | null>,
  resolvedPath: string,
  skipped: SkippedElementsSummary
): Promise<PDFImage | null> {
  if (imageCache.has(resolvedPath)) {
    return imageCache.get(resolvedPath) || null;
  }

  const file = zip.file(resolvedPath);
  if (!file) {
    imageCache.set(resolvedPath, null);
    return null;
  }

  try {
    const bytes = await file.async('uint8array');
    const format = detectImageFormat(bytes);
    let embedded: PDFImage | null = null;

    if (format === 'png') {
      embedded = await pdfDoc.embedPng(bytes);
    } else if (format === 'jpeg') {
      embedded = await pdfDoc.embedJpg(bytes);
    } else if (format === 'webp' || format === 'gif' || format === 'bmp') {
      const mime = format === 'webp' ? 'image/webp' : format === 'gif' ? 'image/gif' : 'image/bmp';
      const pngBytes = await convertRasterToPng(bytes, mime);
      if (pngBytes) {
        embedded = await pdfDoc.embedPng(pngBytes);
      }
    } else {
      // Last-chance probe for PNG/JPEG without standard leading bytes
      try {
        embedded = await pdfDoc.embedPng(bytes);
      } catch {
        try {
          embedded = await pdfDoc.embedJpg(bytes);
        } catch {
          embedded = null;
        }
      }
    }

    if (!embedded) {
      skipped.unsupportedImages = (skipped.unsupportedImages || 0) + 1;
    }
    imageCache.set(resolvedPath, embedded);
    return embedded;
  } catch {
    skipped.unsupportedImages = (skipped.unsupportedImages || 0) + 1;
    imageCache.set(resolvedPath, null);
    return null;
  }
}

// ---------------- Geometry & Vector Helpers ----------------

function parseTransformBox(xfrm: Element | null | undefined, groupScale?: GroupScale): TransformBox | null {
  if (!xfrm) return null;
  const off = getDirectChild(xfrm, 'off');
  const ext = getDirectChild(xfrm, 'ext');
  if (!off || !ext) return null;

  let x = emuToPt(getAttr(off, 'x'), 0);
  let y = emuToPt(getAttr(off, 'y'), 0);
  let w = emuToPt(getAttr(ext, 'cx'), 0);
  let h = emuToPt(getAttr(ext, 'cy'), 0);

  if (groupScale) {
    x = groupScale.offsetX + x * groupScale.scaleX;
    y = groupScale.offsetY + y * groupScale.scaleY;
    w = w * groupScale.scaleX;
    h = h * groupScale.scaleY;
  }

  const rotRaw = parseFloat(getAttr(xfrm, 'rot') || '0');
  const rotDeg = Number.isFinite(rotRaw) ? rotRaw / 60000 : 0;
  const flipH = getAttr(xfrm, 'flipH') === '1' || getAttr(xfrm, 'flipH') === 'true';
  const flipV = getAttr(xfrm, 'flipV') === '1' || getAttr(xfrm, 'flipV') === 'true';

  return { x, y, w, h, rotDeg, flipH, flipV };
}

function drawRoundedRectPath(
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: ResolvedPaint | null,
  stroke: { paint: ResolvedPaint; widthPt: number } | null
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rad < 0.5) {
    page.drawRectangle({
      x,
      y,
      width: w,
      height: h,
      color: fill ? rgb(fill.rgb[0], fill.rgb[1], fill.rgb[2]) : undefined,
      opacity: fill?.opacity,
      borderColor: stroke ? rgb(stroke.paint.rgb[0], stroke.paint.rgb[1], stroke.paint.rgb[2]) : undefined,
      borderOpacity: stroke?.paint.opacity,
      borderWidth: stroke?.widthPt,
    });
    return;
  }

  // SVG path uses top-down coordinates relative to its origin (x, y + h)
  const k = 0.5522847498 * rad;
  const svgPath = [
    `M ${rad} 0`,
    `L ${w - rad} 0`,
    `C ${w - rad + k} 0 ${w} ${rad - k} ${w} ${rad}`,
    `L ${w} ${h - rad}`,
    `C ${w} ${h - rad + k} ${w - rad + k} ${h} ${w - rad} ${h}`,
    `L ${rad} ${h}`,
    `C ${rad - k} ${h} 0 ${h - rad + k} 0 ${h - rad}`,
    `L 0 ${rad}`,
    `C 0 ${rad - k} ${rad - k} 0 ${rad} 0`,
    'Z',
  ].join(' ');

  page.drawSvgPath(svgPath, {
    x,
    y: y + h,
    color: fill ? rgb(fill.rgb[0], fill.rgb[1], fill.rgb[2]) : undefined,
    opacity: fill?.opacity,
    borderColor: stroke ? rgb(stroke.paint.rgb[0], stroke.paint.rgb[1], stroke.paint.rgb[2]) : undefined,
    borderOpacity: stroke?.paint.opacity,
    borderWidth: stroke?.widthPt,
  });
}

function getPlaceholderDefaults(spNode: Element): PlaceholderDefaults {
  const nvSpPr = getDirectChild(spNode, 'nvSpPr');
  const nvPr = nvSpPr ? getDirectChild(nvSpPr, 'nvPr') : null;
  const ph = nvPr ? getDirectChild(nvPr, 'ph') : null;
  const phType = ph ? getAttr(ph, 'type') : null;

  switch (phType) {
    case 'ctrTitle':
      return { fontSize: 40, align: 'ctr', isBold: true };
    case 'title':
      return { fontSize: 28, align: 'l', isBold: true };
    case 'subTitle':
      return { fontSize: 20, align: 'ctr', isBold: false };
    case 'sldNum':
    case 'ftr':
    case 'dt':
      return { fontSize: 10, align: 'r', isBold: false };
    default:
      return {};
  }
}

function drawImageIntoBox(
  page: PDFPage,
  img: PDFImage,
  box: TransformBox,
  slideHeightPt: number,
  blipFill: Element | null
): void {
  if (box.w <= 0 || box.h <= 0) return;
  const pdfY = slideHeightPt - (box.y + box.h);

  // Check optional <a:srcRect l="" t="" r="" b=""/> crop (in 1/1000 of a percent)
  const srcRect = blipFill ? getDirectChild(blipFill, 'srcRect') : null;
  const parsePct = (attr: string | null): number => {
    if (!attr) return 0;
    const v = parseFloat(attr);
    return Number.isFinite(v) ? Math.max(0, Math.min(0.49, v / 100000)) : 0;
  };
  const cropL = parsePct(getAttr(srcRect, 'l'));
  const cropT = parsePct(getAttr(srcRect, 't'));
  const cropR = parsePct(getAttr(srcRect, 'r'));
  const cropB = parsePct(getAttr(srcRect, 'b'));
  const hasCrop = cropL > 0 || cropT > 0 || cropR > 0 || cropB > 0;

  if (hasCrop) {
    const visibleW = Math.max(0.02, 1 - cropL - cropR);
    const visibleH = Math.max(0.02, 1 - cropT - cropB);
    const fullW = box.w / visibleW;
    const fullH = box.h / visibleH;
    const drawX = box.x - cropL * fullW;
    const drawY = pdfY - cropB * fullH;

    page.pushOperators(
      pushGraphicsState(),
      rectangle(box.x, pdfY, box.w, box.h),
      clip(),
      endPath()
    );
    page.drawImage(img, { x: drawX, y: drawY, width: fullW, height: fullH });
    page.pushOperators(popGraphicsState());
    return;
  }

  // Rotation around box center when non-zero
  if (Math.abs(box.rotDeg) > 0.1) {
    const pdfAngleDeg = -box.rotDeg;
    const rad = (pdfAngleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const cx = box.x + box.w / 2;
    const cy = pdfY + box.h / 2;
    const drawX = cx - (box.w / 2) * cos + (box.h / 2) * sin;
    const drawY = cy - (box.w / 2) * sin - (box.h / 2) * cos;
    page.drawImage(img, {
      x: drawX,
      y: drawY,
      width: box.w,
      height: box.h,
      rotate: degrees(pdfAngleDeg),
    });
    return;
  }

  page.drawImage(img, {
    x: box.x,
    y: pdfY,
    width: box.w,
    height: box.h,
  });
}

// ---------------- Background Rendering ----------------

async function renderBackgroundFromDoc(
  doc: Document | null,
  docPath: string,
  rels: Record<string, RelEntry>,
  zip: JSZip,
  pdfDoc: PDFDocument,
  page: PDFPage,
  dims: SlideDimensions,
  themeColors: Record<string, RgbTuple>,
  imageCache: Map<string, PDFImage | null>,
  skipped: SkippedElementsSummary
): Promise<boolean> {
  if (!doc) return false;
  const cSld = findFirstDescendant(doc, 'cSld');
  const bg = cSld ? getDirectChild(cSld, 'bg') : null;
  if (!bg) return false;

  const bgPr = getDirectChild(bg, 'bgPr');
  if (bgPr) {
    // Check blipFill background image
    const blipFill = getDirectChild(bgPr, 'blipFill');
    if (blipFill) {
      const blip = getDirectChild(blipFill, 'blip');
      const rId = blip ? getAttr(blip, 'embed') : null;
      if (rId && rels[rId]) {
        const imgPath = resolveZipPath(getDirname(docPath), rels[rId].target);
        const img = await embedImageCached(zip, pdfDoc, imageCache, imgPath, skipped);
        if (img) {
          drawImageIntoBox(
            page,
            img,
            { x: 0, y: 0, w: dims.widthPt, h: dims.heightPt, rotDeg: 0, flipH: false, flipV: false },
            dims.heightPt,
            blipFill
          );
          return true;
        }
      }
    }

    const { paint, explicitNoFill } = extractDirectFill(bgPr, themeColors, skipped);
    if (explicitNoFill) return false;
    if (paint) {
      page.drawRectangle({
        x: 0,
        y: 0,
        width: dims.widthPt,
        height: dims.heightPt,
        color: rgb(paint.rgb[0], paint.rgb[1], paint.rgb[2]),
        opacity: paint.opacity,
      });
      return true;
    }
  }

  const bgRef = getDirectChild(bg, 'bgRef');
  if (bgRef) {
    const paint = extractColorFromFillNode(bgRef, themeColors);
    if (paint) {
      page.drawRectangle({
        x: 0,
        y: 0,
        width: dims.widthPt,
        height: dims.heightPt,
        color: rgb(paint.rgb[0], paint.rgb[1], paint.rgb[2]),
        opacity: paint.opacity,
      });
      return true;
    }
  }

  return false;
}

// ---------------- Text Box Rendering ----------------

async function renderTextBody(
  txBody: Element,
  box: TransformBox,
  slideHeightPt: number,
  page: PDFPage,
  fonts: FontManager,
  themeColors: Record<string, RgbTuple>,
  phDefaults: PlaceholderDefaults,
  slideNumber: number,
  skipped: SkippedElementsSummary,
  options?: { isTableCell?: boolean; defaultTextColor?: RgbTuple }
): Promise<void> {
  if (box.w <= 1 || box.h <= 1) return;

  const bodyPr = getDirectChild(txBody, 'bodyPr');
  const defaultHIns = options?.isTableCell ? 4 : 7.2;
  const defaultVIns = options?.isTableCell ? 2.5 : 3.6;

  const lIns = bodyPr && getAttr(bodyPr, 'lIns') !== null ? Math.max(0, emuToPt(getAttr(bodyPr, 'lIns'), defaultHIns)) : defaultHIns;
  const rIns = bodyPr && getAttr(bodyPr, 'rIns') !== null ? Math.max(0, emuToPt(getAttr(bodyPr, 'rIns'), defaultHIns)) : defaultHIns;
  const tIns = bodyPr && getAttr(bodyPr, 'tIns') !== null ? Math.max(0, emuToPt(getAttr(bodyPr, 'tIns'), defaultVIns)) : defaultVIns;
  const bIns = bodyPr && getAttr(bodyPr, 'bIns') !== null ? Math.max(0, emuToPt(getAttr(bodyPr, 'bIns'), defaultVIns)) : defaultVIns;
  const anchor = bodyPr ? getAttr(bodyPr, 'anchor') || (options?.isTableCell ? 'ctr' : 't') : options?.isTableCell ? 'ctr' : 't';

  const contentX = box.x + lIns;
  const contentW = Math.max(8, box.w - lIns - rIns);
  const contentTopY = slideHeightPt - (box.y + tIns);
  const contentBottomY = slideHeightPt - (box.y + box.h - bIns);
  const contentH = Math.max(0, contentTopY - contentBottomY);

  const lstStyle = getDirectChild(txBody, 'lstStyle');
  const paragraphs = getDirectChildren(txBody, 'p');
  if (paragraphs.length === 0) return;

  interface LaidOutLine {
    tokens: StyledTextToken[];
    width: number;
    maxFontSize: number;
    lineHeight: number;
    align: string;
    indentPt: number;
    bulletChar: string | null;
    bulletSize: number;
    bulletColor: RgbTuple;
    spaceBefore: number;
    spaceAfter: number;
    isFirstInPara: boolean;
  }

  const laidOutLines: LaidOutLine[] = [];
  let combinedTextForFonts = '';

  const defaultColor: RgbTuple = options?.defaultTextColor || themeColors.tx1 || [0.1, 0.12, 0.16];

  for (const para of paragraphs) {
    const pPr = getDirectChild(para, 'pPr');
    const lvl = Math.max(0, Math.min(8, parseInt(getAttr(pPr, 'lvl') || '0', 10) || 0));
    const algn = getAttr(pPr, 'algn') || phDefaults.align || 'l';

    // Inherit default run props from pPr/defRPr or lstStyle/lvl{N+1}pPr/defRPr
    const lvlStyle = lstStyle ? getDirectChild(lstStyle, `lvl${lvl + 1}pPr`) : null;
    const pDefRPr = pPr ? getDirectChild(pPr, 'defRPr') : null;
    const lstDefRPr = lvlStyle ? getDirectChild(lvlStyle, 'defRPr') : null;

    const getInheritedFontSize = (): number => {
      for (const rpr of [pDefRPr, lstDefRPr]) {
        const sz = getAttr(rpr, 'sz');
        if (sz) {
          const parsed = parseFloat(sz);
          if (Number.isFinite(parsed) && parsed > 0) return Math.max(6, Math.min(96, parsed / 100));
        }
      }
      return phDefaults.fontSize || (options?.isTableCell ? 10 : 14);
    };

    const getInheritedFill = (): ResolvedPaint | null => {
      for (const rpr of [pDefRPr, lstDefRPr]) {
        if (!rpr) continue;
        const { paint } = extractDirectFill(rpr, themeColors, skipped);
        if (paint) return paint;
      }
      return phDefaults.color || null;
    };

    const baseFontSize = getInheritedFontSize();
    const basePaint = getInheritedFill() || { rgb: defaultColor, opacity: 1 };

    // Spacing before / after
    const parseSpacePts = (spcEl: Element | null, refFontSize: number): number => {
      if (!spcEl) return 0;
      const spcPts = getDirectChild(spcEl, 'spcPts');
      if (spcPts) {
        const v = parseFloat(getAttr(spcPts, 'val') || '0');
        return Number.isFinite(v) ? Math.max(0, v / 100) : 0;
      }
      const spcPct = getDirectChild(spcEl, 'spcPct');
      if (spcPct) {
        const v = parseFloat(getAttr(spcPct, 'val') || '0');
        return Number.isFinite(v) ? Math.max(0, (v / 100000) * refFontSize) : 0;
      }
      return 0;
    };

    const spaceBefore = parseSpacePts(pPr ? getDirectChild(pPr, 'spcBef') : null, baseFontSize);
    const spaceAfter = parseSpacePts(pPr ? getDirectChild(pPr, 'spcAft') : null, baseFontSize);

    // Line spacing multiplier
    let lineSpacingMult = 1.24;
    const lnSpc = pPr ? getDirectChild(pPr, 'lnSpc') : null;
    if (lnSpc) {
      const spcPct = getDirectChild(lnSpc, 'spcPct');
      if (spcPct) {
        const v = parseFloat(getAttr(spcPct, 'val') || '120000');
        if (Number.isFinite(v) && v > 50000 && v < 400000) {
          lineSpacingMult = v / 100000;
        }
      }
    }

    // Bullet detection (respects explicit buNone, buChar, buAutoNum)
    const buNone = pPr ? getDirectChild(pPr, 'buNone') : null;
    const buChar = pPr ? getDirectChild(pPr, 'buChar') : null;
    const buAutoNum = pPr ? getDirectChild(pPr, 'buAutoNum') : null;
    let bulletChar: string | null = null;
    if (!buNone) {
      if (buChar) {
        bulletChar = sanitizeSlideText(getAttr(buChar, 'char') || '•') || '•';
      } else if (buAutoNum) {
        bulletChar = '•';
      } else if (lvl > 0) {
        bulletChar = '•';
      }
    }

    const marLRaw = getAttr(pPr, 'marL');
    const indentPt = marLRaw !== null ? Math.max(0, emuToPt(marLRaw, 0)) : lvl > 0 ? lvl * 16 : bulletChar ? 12 : 0;

    // Collect styled tokens from direct children: <a:r>, <a:br>, <a:fld>
    const tokens: StyledTextToken[] = [];
    for (const child of getDirectChildren(para)) {
      const local = getLocalName(child);
      if (local === 'br') {
        tokens.push({
          text: '',
          fontSize: baseFontSize,
          isBold: false,
          isItalic: false,
          color: basePaint.rgb,
          opacity: basePaint.opacity,
          isLineBreak: true,
        });
        continue;
      }

      if (local !== 'r' && local !== 'fld') continue;

      const tNode = getDirectChild(child, 't');
      let rawText = tNode?.textContent || '';
      if (local === 'fld' && getAttr(child, 'type') === 'slidenum') {
        rawText = String(slideNumber);
      }

      const cleanText = sanitizeSlideText(rawText);
      if (!cleanText) continue;

      const rPr = getDirectChild(child, 'rPr');
      const szAttr = getAttr(rPr, 'sz');
      const fontSize = szAttr
        ? Math.max(6, Math.min(96, (parseFloat(szAttr) || baseFontSize * 100) / 100))
        : baseFontSize;

      const bAttr = getAttr(rPr, 'b');
      const isBold = bAttr !== null ? bAttr === '1' || bAttr === 'true' : Boolean(phDefaults.isBold);

      const iAttr = getAttr(rPr, 'i');
      const isItalic = iAttr === '1' || iAttr === 'true';

      const uAttr = getAttr(rPr, 'u');
      const isUnderline = uAttr !== null && uAttr !== 'none';

      const runFill = rPr ? extractDirectFill(rPr, themeColors, skipped).paint : null;
      const paint = runFill || basePaint;

      combinedTextForFonts += cleanText;
      tokens.push({
        text: cleanText,
        fontSize,
        isBold,
        isItalic,
        isUnderline,
        color: paint.rgb,
        opacity: paint.opacity,
      });
    }

    if (tokens.length === 0) {
      // Blank paragraph spacer line
      laidOutLines.push({
        tokens: [],
        width: 0,
        maxFontSize: baseFontSize,
        lineHeight: baseFontSize * lineSpacingMult,
        align: algn,
        indentPt: 0,
        bulletChar: null,
        bulletSize: baseFontSize,
        bulletColor: basePaint.rgb,
        spaceBefore,
        spaceAfter,
        isFirstInPara: true,
      });
      continue;
    }

    // Lazily ensure Unicode fonts before measuring text width!
    await fonts.ensureUnicodeFontsForText(combinedTextForFonts);

    const wrapWidth = Math.max(12, contentW - indentPt);
    const wrappedLines = wrapStyledTokens(tokens, wrapWidth, (text, size, bold, italic) =>
      fonts.measureTextWidth(text, size, bold, italic)
    );

    wrappedLines.forEach((lineTokens, lineIdx) => {
      let lineWidth = 0;
      let maxFontSize = baseFontSize;
      for (const tok of lineTokens) {
        if (tok.fontSize > maxFontSize) maxFontSize = tok.fontSize;
        lineWidth += fonts.measureTextWidth(tok.text, tok.fontSize, tok.isBold, tok.isItalic);
      }

      const lineHeight = maxFontSize * lineSpacingMult;
      laidOutLines.push({
        tokens: lineTokens,
        width: lineWidth,
        maxFontSize,
        lineHeight,
        align: algn,
        indentPt,
        bulletChar: lineIdx === 0 ? bulletChar : null,
        bulletSize: lineTokens[0]?.fontSize || baseFontSize,
        bulletColor: lineTokens[0]?.color || basePaint.rgb,
        spaceBefore: lineIdx === 0 ? spaceBefore : 0,
        spaceAfter: lineIdx === wrappedLines.length - 1 ? spaceAfter : 0,
        isFirstInPara: lineIdx === 0,
      });
    });
  }

  if (laidOutLines.length === 0) return;

  // Compute total height for vertical anchor alignment ('t' | 'ctr' | 'b')
  const totalTextHeight = laidOutLines.reduce(
    (sum, l) => sum + l.spaceBefore + l.lineHeight + l.spaceAfter,
    0
  );

  let topOffset = 0;
  if (anchor === 'ctr' && contentH > totalTextHeight) {
    topOffset = (contentH - totalTextHeight) / 2;
  } else if (anchor === 'b' && contentH > totalTextHeight) {
    topOffset = contentH - totalTextHeight;
  }

  // Clip text softly to the text box bounds (with modest bleed allowance for descenders/glyph sidebearings)
  const clipPadX = 3;
  const clipPadY = 4;
  const clipX = box.x - clipPadX;
  const clipY = slideHeightPt - (box.y + box.h) - clipPadY;
  const clipW = box.w + clipPadX * 2;
  const clipH = box.h + clipPadY * 2;

  page.pushOperators(
    pushGraphicsState(),
    rectangle(clipX, clipY, clipW, clipH),
    clip(),
    endPath()
  );

  try {
    let cursorTop = contentTopY - topOffset;

    for (const line of laidOutLines) {
      cursorTop -= line.spaceBefore;
      // Approximate baseline (~0.82em below top of line box)
      const baselineY = cursorTop - line.maxFontSize * 0.85;

      // Skip lines entirely outside clipping bounds
      if (baselineY + line.maxFontSize < clipY) break;

      const availableW = Math.max(8, contentW - line.indentPt);
      let startX = contentX + line.indentPt;
      if (line.align === 'ctr') {
        startX = contentX + line.indentPt + Math.max(0, (availableW - line.width) / 2);
      } else if (line.align === 'r') {
        startX = contentX + line.indentPt + Math.max(0, availableW - line.width);
      }

      if (line.bulletChar) {
        const bulletOffset = Math.max(8, line.bulletSize * 0.8);
        fonts.drawText(
          page,
          line.bulletChar,
          Math.max(contentX - 1, startX - bulletOffset),
          baselineY,
          line.bulletSize,
          true,
          false,
          line.bulletColor,
          1
        );
      }

      let runX = startX;
      for (const tok of line.tokens) {
        const drawnWidth = fonts.drawText(
          page,
          tok.text,
          runX,
          baselineY,
          tok.fontSize,
          tok.isBold,
          tok.isItalic,
          tok.color,
          tok.opacity ?? 1
        );
        if (tok.isUnderline && drawnWidth > 0) {
          page.drawLine({
            start: { x: runX, y: baselineY - tok.fontSize * 0.12 },
            end: { x: runX + drawnWidth, y: baselineY - tok.fontSize * 0.12 },
            thickness: Math.max(0.5, tok.fontSize * 0.06),
            color: rgb(tok.color[0], tok.color[1], tok.color[2]),
            opacity: tok.opacity ?? 1,
          });
        }
        runX += drawnWidth;
      }

      cursorTop -= line.lineHeight + line.spaceAfter;
    }
  } finally {
    page.pushOperators(popGraphicsState());
  }
}

// ---------------- Table Rendering (<a:tbl>) ----------------

async function renderTable(
  tbl: Element,
  frameBox: TransformBox,
  slideHeightPt: number,
  page: PDFPage,
  fonts: FontManager,
  themeColors: Record<string, RgbTuple>,
  slideNumber: number,
  skipped: SkippedElementsSummary
): Promise<void> {
  const tblGrid = getDirectChild(tbl, 'tblGrid');
  const gridCols = tblGrid ? getDirectChildren(tblGrid, 'gridCol') : [];
  if (gridCols.length === 0) return;

  const colWidths = gridCols.map((c) => Math.max(12, emuToPt(getAttr(c, 'w'), 60)));
  const totalGridW = colWidths.reduce((s, w) => s + w, 0);
  const scaleX = totalGridW > 0 && frameBox.w > 0 ? frameBox.w / totalGridW : 1;
  const scaledColWidths = colWidths.map((w) => w * scaleX);

  const rows = getDirectChildren(tbl, 'tr');
  if (rows.length === 0) return;

  const rowHeights = rows.map((r) => Math.max(14, emuToPt(getAttr(r, 'h'), 24)));
  const totalGridH = rowHeights.reduce((s, h) => s + h, 0);
  const scaleY = totalGridH > 0 && frameBox.h > 0 ? Math.max(1, frameBox.h / totalGridH) : 1;

  const tblPr = getDirectChild(tbl, 'tblPr');
  const firstRowHeader = tblPr ? getAttr(tblPr, 'firstRow') === '1' : false;

  let curY = frameBox.y;
  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx];
    const rowH = rowHeights[rIdx] * scaleY;
    const cells = getDirectChildren(row, 'tc');

    let curX = frameBox.x;
    for (let cIdx = 0; cIdx < cells.length && cIdx < scaledColWidths.length; cIdx++) {
      const tc = cells[cIdx];
      const hMerge = getAttr(tc, 'hMerge') === '1' || getAttr(tc, 'hMerge') === 'true';
      const vMerge = getAttr(tc, 'vMerge') === '1' || getAttr(tc, 'vMerge') === 'true';
      const gridSpan = Math.max(1, parseInt(getAttr(tc, 'gridSpan') || '1', 10) || 1);

      let cellW = 0;
      for (let s = 0; s < gridSpan && cIdx + s < scaledColWidths.length; s++) {
        cellW += scaledColWidths[cIdx + s];
      }

      if (!hMerge && !vMerge) {
        const tcPr = getDirectChild(tc, 'tcPr');
        const { paint: explicitFill } = extractDirectFill(tcPr, themeColors, skipped);
        const defaultFill: ResolvedPaint | null = firstRowHeader && rIdx === 0
          ? { rgb: themeColors.accent1 || DEFAULT_THEME_COLORS.accent1, opacity: 1 }
          : rIdx % 2 === 1
            ? { rgb: themeColors.lt2 || [0.95, 0.96, 0.97], opacity: 0.6 }
            : null;
        const fill = explicitFill || defaultFill;

        const pdfY = slideHeightPt - (curY + rowH);
        page.drawRectangle({
          x: curX,
          y: pdfY,
          width: cellW,
          height: rowH,
          color: fill ? rgb(fill.rgb[0], fill.rgb[1], fill.rgb[2]) : undefined,
          opacity: fill?.opacity,
          borderColor: rgb(0.78, 0.78, 0.78),
          borderWidth: 0.5,
        });

        const txBody = getDirectChild(tc, 'txBody');
        if (txBody) {
          const isHeaderRow = firstRowHeader && rIdx === 0;
          const headerTextColor: RgbTuple | undefined = isHeaderRow && !explicitFill ? [1, 1, 1] : undefined;
          await renderTextBody(
            txBody,
            { x: curX, y: curY, w: cellW, h: rowH, rotDeg: 0, flipH: false, flipV: false },
            slideHeightPt,
            page,
            fonts,
            themeColors,
            isHeaderRow ? { isBold: true, fontSize: 10 } : { fontSize: 10 },
            slideNumber,
            skipped,
            { isTableCell: true, defaultTextColor: headerTextColor }
          );
        }
      }

      curX += scaledColWidths[cIdx];
    }

    curY += rowH;
  }
}

// ---------------- Recursive Shape Tree Renderer ----------------

async function renderShapeTreeChildren(
  spTree: Element,
  slidePath: string,
  slideRelMap: Record<string, RelEntry>,
  zip: JSZip,
  pdfDoc: PDFDocument,
  page: PDFPage,
  dims: SlideDimensions,
  fonts: FontManager,
  themeColors: Record<string, RgbTuple>,
  imageCache: Map<string, PDFImage | null>,
  slideNumber: number,
  skipped: SkippedElementsSummary,
  groupScale?: GroupScale
): Promise<void> {
  const children = getDirectChildren(spTree);

  for (const node of children) {
    const tag = getLocalName(node);

    // --- GROUPED SHAPES (<p:grpSp>) ---
    if (tag === 'grpSp') {
      try {
        const grpSpPr = getDirectChild(node, 'grpSpPr');
        const xfrm = grpSpPr ? getDirectChild(grpSpPr, 'xfrm') : null;
        const off = xfrm ? getDirectChild(xfrm, 'off') : null;
        const ext = xfrm ? getDirectChild(xfrm, 'ext') : null;
        const chOff = xfrm ? getDirectChild(xfrm, 'chOff') : null;
        const chExt = xfrm ? getDirectChild(xfrm, 'chExt') : null;

        let nextScale: GroupScale | undefined = groupScale;
        if (off && ext && chOff && chExt) {
          const gX = emuToPt(getAttr(off, 'x'), 0);
          const gY = emuToPt(getAttr(off, 'y'), 0);
          const gW = emuToPt(getAttr(ext, 'cx'), 0);
          const gH = emuToPt(getAttr(ext, 'cy'), 0);
          const cX = emuToPt(getAttr(chOff, 'x'), 0);
          const cY = emuToPt(getAttr(chOff, 'y'), 0);
          const cW = emuToPt(getAttr(chExt, 'cx'), 1);
          const cH = emuToPt(getAttr(chExt, 'cy'), 1);

          const localScaleX = cW > 0 ? gW / cW : 1;
          const localScaleY = cH > 0 ? gH / cH : 1;
          const parentSX = groupScale?.scaleX ?? 1;
          const parentSY = groupScale?.scaleY ?? 1;
          const parentOX = groupScale?.offsetX ?? 0;
          const parentOY = groupScale?.offsetY ?? 0;

          nextScale = {
            scaleX: parentSX * localScaleX,
            scaleY: parentSY * localScaleY,
            offsetX: parentOX + (gX - cX * localScaleX) * parentSX,
            offsetY: parentOY + (gY - cY * localScaleY) * parentSY,
          };
        }

        await renderShapeTreeChildren(
          node,
          slidePath,
          slideRelMap,
          zip,
          pdfDoc,
          page,
          dims,
          fonts,
          themeColors,
          imageCache,
          slideNumber,
          skipped,
          nextScale
        );
      } catch {
        // Continue rendering sibling elements
      }
      continue;
    }

    // --- PICTURES (<p:pic>) ---
    if (tag === 'pic') {
      try {
        const spPr = getDirectChild(node, 'spPr');
        const xfrm = spPr ? getDirectChild(spPr, 'xfrm') : null;
        const box = parseTransformBox(xfrm, groupScale);
        const blipFill = getDirectChild(node, 'blipFill');
        const blip = blipFill ? getDirectChild(blipFill, 'blip') : null;
        const rId = blip ? getAttr(blip, 'embed') : null;

        if (box && box.w > 0 && box.h > 0 && rId && slideRelMap[rId]) {
          const resolvedImgPath = resolveZipPath(getDirname(slidePath), slideRelMap[rId].target);
          const embeddedImg = await embedImageCached(zip, pdfDoc, imageCache, resolvedImgPath, skipped);
          if (embeddedImg) {
            drawImageIntoBox(page, embeddedImg, box, dims.heightPt, blipFill);
          }
        }
      } catch {
        // Skip single failing image
      }
      continue;
    }

    // --- CONNECTORS / LINES (<p:cxnSp>) ---
    if (tag === 'cxnSp') {
      try {
        const spPr = getDirectChild(node, 'spPr');
        const xfrm = spPr ? getDirectChild(spPr, 'xfrm') : null;
        const box = parseTransformBox(xfrm, groupScale);
        const stroke = extractDirectStroke(spPr, themeColors);
        if (box && stroke) {
          const x1 = box.flipH ? box.x + box.w : box.x;
          const x2 = box.flipH ? box.x : box.x + box.w;
          const y1 = dims.heightPt - (box.flipV ? box.y + box.h : box.y);
          const y2 = dims.heightPt - (box.flipV ? box.y : box.y + box.h);
          page.drawLine({
            start: { x: x1, y: y1 },
            end: { x: x2, y: y2 },
            thickness: stroke.widthPt,
            color: rgb(stroke.paint.rgb[0], stroke.paint.rgb[1], stroke.paint.rgb[2]),
            opacity: stroke.paint.opacity,
            lineCap: LineCapStyle.Round,
          });
        }
      } catch {
        // Continue on line error
      }
      continue;
    }

    // --- SHAPES & TEXT BOXES (<p:sp>) ---
    if (tag === 'sp') {
      try {
        const spPr = getDirectChild(node, 'spPr');
        const xfrm = spPr ? getDirectChild(spPr, 'xfrm') : null;
        const box = parseTransformBox(xfrm, groupScale);

        if (box && box.w > 0 && box.h > 0) {
          const { paint: fill } = extractDirectFill(spPr, themeColors, skipped);
          const stroke = extractDirectStroke(spPr, themeColors);
          const prstGeom = spPr ? getDirectChild(spPr, 'prstGeom') : null;
          const shapeType = prstGeom ? getAttr(prstGeom, 'prst') || 'rect' : 'rect';
          const pdfY = dims.heightPt - (box.y + box.h);

          if (fill || stroke) {
            if (shapeType === 'ellipse' || shapeType === 'oval') {
              page.drawEllipse({
                x: box.x + box.w / 2,
                y: pdfY + box.h / 2,
                xScale: box.w / 2,
                yScale: box.h / 2,
                color: fill ? rgb(fill.rgb[0], fill.rgb[1], fill.rgb[2]) : undefined,
                opacity: fill?.opacity,
                borderColor: stroke ? rgb(stroke.paint.rgb[0], stroke.paint.rgb[1], stroke.paint.rgb[2]) : undefined,
                borderOpacity: stroke?.paint.opacity,
                borderWidth: stroke?.widthPt,
              });
            } else if (shapeType === 'line' || shapeType === 'straightConnector1') {
              if (stroke) {
                page.drawLine({
                  start: { x: box.x, y: dims.heightPt - box.y },
                  end: { x: box.x + box.w, y: dims.heightPt - (box.y + box.h) },
                  thickness: stroke.widthPt,
                  color: rgb(stroke.paint.rgb[0], stroke.paint.rgb[1], stroke.paint.rgb[2]),
                  opacity: stroke.paint.opacity,
                });
              }
            } else if (shapeType === 'roundRect') {
              const radius = Math.min(box.w, box.h) * 0.12;
              drawRoundedRectPath(page, box.x, pdfY, box.w, box.h, radius, fill, stroke);
            } else {
              page.drawRectangle({
                x: box.x,
                y: pdfY,
                width: box.w,
                height: box.h,
                color: fill ? rgb(fill.rgb[0], fill.rgb[1], fill.rgb[2]) : undefined,
                opacity: fill?.opacity,
                borderColor: stroke ? rgb(stroke.paint.rgb[0], stroke.paint.rgb[1], stroke.paint.rgb[2]) : undefined,
                borderOpacity: stroke?.paint.opacity,
                borderWidth: stroke?.widthPt,
              });
            }
          }
        }

        const txBody = getDirectChild(node, 'txBody');
        if (txBody && box && box.w > 0 && box.h > 0) {
          const phDefaults = getPlaceholderDefaults(node);
          await renderTextBody(
            txBody,
            box,
            dims.heightPt,
            page,
            fonts,
            themeColors,
            phDefaults,
            slideNumber,
            skipped
          );
        }
      } catch {
        // Silently continue on single shape error
      }
      continue;
    }

    // --- GRAPHIC FRAMES (Tables, Charts, SmartArt) ---
    if (tag === 'graphicFrame') {
      try {
        const tbl = findFirstDescendant(node, 'tbl');
        if (tbl) {
          const xfrm = getDirectChild(node, 'xfrm');
          const frameBox = parseTransformBox(xfrm, groupScale);
          if (frameBox && frameBox.w > 0 && frameBox.h > 0) {
            await renderTable(tbl, frameBox, dims.heightPt, page, fonts, themeColors, slideNumber, skipped);
          }
          continue;
        }

        const innerXml = node.toString ? node.toString() : '';
        if (innerXml.includes('drawingml/2006/chart') || findFirstDescendant(node, 'chart')) {
          skipped.charts++;
        } else if (innerXml.includes('drawingml/2006/diagram')) {
          skipped.smartArt++;
        }
      } catch {
        // Skip failing graphic frame
      }
      continue;
    }

    // --- MEDIA & VIDEO ---
    if (tag === 'video' || findFirstDescendant(node, 'videoFile')) {
      skipped.videos++;
      continue;
    }
  }
}

// ---------------- Worker Entry Point ----------------

ctx.onmessage = async (event: MessageEvent<PptxWorkerRequest>) => {
  const { id, fileBytes } = event.data;

  const skipped: SkippedElementsSummary = {
    charts: 0,
    smartArt: 0,
    videos: 0,
    animations: 0,
    complexGradients: 0,
    unsupportedImages: 0,
  };

  try {
    if (!fileBytes || fileBytes.byteLength === 0) {
      throw new Error('The selected PowerPoint file is empty (0 bytes).');
    }
    if (isOle2Magic(fileBytes)) {
      throw new Error(
        'This is an older PowerPoint file (.ppt). Open it in PowerPoint, Keynote, or Google Slides, export as .pptx, and try again.'
      );
    }
    if (!isZipMagic(fileBytes)) {
      throw new Error('Invalid PowerPoint file: missing a valid .pptx archive header.');
    }

    ctx.postMessage({ type: 'progress', id, current: 0, total: 1, percent: 5 });

    // 1. Load PPTX zip archive
    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(fileBytes);
    } catch {
      throw new Error('The PowerPoint file appears to be corrupted or cannot be unpacked.');
    }

    // 2. Read ppt/presentation.xml for slide dimensions & ordering
    const presFile = zip.file('ppt/presentation.xml');
    if (!presFile) {
      throw new Error('Invalid PowerPoint file: ppt/presentation.xml is missing.');
    }
    const presXmlStr = await presFile.async('text');
    const presDoc = parseXmlSafe(presXmlStr, 'ppt/presentation.xml');

    const sldSz = findFirstDescendant(presDoc, 'sldSz');
    const dims = parseSlideDimensions(
      sldSz
        ? {
            cx: getAttr(sldSz, 'cx'),
            cy: getAttr(sldSz, 'cy'),
            type: getAttr(sldSz, 'type'),
          }
        : null
    );

    // 3. Load presentation relationships
    const presRels = await loadRelsMap(zip, 'ppt/presentation.xml');

    // Determine ordered slide paths from <p:sldIdLst>
    const sldIdNodes = findDescendants(presDoc, 'sldId');
    const slidePaths: string[] = [];
    for (const node of sldIdNodes) {
      const rId = node.getAttribute('r:id') || node.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const rel = rId ? presRels[rId] : undefined;
      if (rel) {
        slidePaths.push(resolveZipPath('ppt', rel.target));
      }
    }

    // Fallback: discover ppt/slides/slide*.xml and sort NUMERICALLY (slide10 after slide9)
    if (slidePaths.length === 0) {
      const discovered = Object.keys(zip.files).filter((path) =>
        /^ppt\/slides\/slide\d+\.xml$/i.test(path)
      );
      slidePaths.push(...sortSlidePaths(discovered));
    }

    // Filter out missing entries cleanly
    const existingSlidePaths = slidePaths.filter((p) => Boolean(zip.file(p)));
    if (existingSlidePaths.length === 0) {
      throw new Error('Presentation contains no readable slides to convert.');
    }

    // 4. Load theme colors (with fallback)
    const themeRelEntry = Object.values(presRels).find((r) => r.type.includes('/theme'));
    const themePath = themeRelEntry ? resolveZipPath('ppt', themeRelEntry.target) : undefined;
    const baseThemeColors = await loadThemeColors(zip, themePath);

    // Cache loaded layout/master XML docs & rels for background inheritance
    const docCache = new Map<string, Document | null>();
    const relsCache = new Map<string, Record<string, RelEntry>>();
    const imageCache = new Map<string, PDFImage | null>();

    const getCachedDoc = async (path: string): Promise<Document | null> => {
      if (docCache.has(path)) return docCache.get(path) || null;
      const f = zip.file(path);
      if (!f) {
        docCache.set(path, null);
        return null;
      }
      try {
        const text = await f.async('text');
        const parsed = parseXmlSafe(text, path);
        docCache.set(path, parsed);
        return parsed;
      } catch {
        docCache.set(path, null);
        return null;
      }
    };

    const getCachedRels = async (path: string): Promise<Record<string, RelEntry>> => {
      if (relsCache.has(path)) return relsCache.get(path)!;
      const rels = await loadRelsMap(zip, path);
      relsCache.set(path, rels);
      return rels;
    };

    // 5. Initialize PDF document & fonts
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setCreator('Clinch PDF Toolkit');
    pdfDoc.setProducer('Clinch Client-Side PPTX Converter');

    const fonts = await FontManager.create(pdfDoc);
    const totalSlides = existingSlidePaths.length;

    // 6. Render each slide onto its own PDF page
    for (let sIdx = 0; sIdx < totalSlides; sIdx++) {
      const slidePath = existingSlidePaths[sIdx];
      const percent = Math.min(95, Math.round(10 + ((sIdx + 1) / totalSlides) * 85));

      ctx.postMessage({
        type: 'progress',
        id,
        current: sIdx + 1,
        total: totalSlides,
        percent,
      });

      const slideDoc = await getCachedDoc(slidePath);
      if (!slideDoc) continue;

      const page = pdfDoc.addPage([dims.widthPt, dims.heightPt]);
      const slideRelMap = await getCachedRels(slidePath);

      // Resolve slide layout & slide master for clrMap + background inheritance
      const layoutRel = Object.values(slideRelMap).find((r) => r.type.includes('/slideLayout'));
      const layoutPath = layoutRel ? resolveZipPath(getDirname(slidePath), layoutRel.target) : null;
      const layoutDoc = layoutPath ? await getCachedDoc(layoutPath) : null;
      const layoutRels = layoutPath ? await getCachedRels(layoutPath) : {};

      const masterRel = Object.values(layoutRels).find((r) => r.type.includes('/slideMaster'));
      const masterPath = masterRel && layoutPath ? resolveZipPath(getDirname(layoutPath), masterRel.target) : null;
      const masterDoc = masterPath ? await getCachedDoc(masterPath) : null;
      const masterRels = masterPath ? await getCachedRels(masterPath) : {};

      const themeColors = applyClrMap(baseThemeColors, masterDoc);

      // Count animations (<p:timing>)
      const timingNodes = findDescendants(slideDoc, 'timing');
      if (timingNodes.length > 0) {
        skipped.animations += timingNodes.length;
      }

      // Background inheritance: slide -> layout -> master -> white default
      const drewSlideBg = await renderBackgroundFromDoc(
        slideDoc, slidePath, slideRelMap, zip, pdfDoc, page, dims, themeColors, imageCache, skipped
      );
      if (!drewSlideBg && layoutPath) {
        const drewLayoutBg = await renderBackgroundFromDoc(
          layoutDoc, layoutPath, layoutRels, zip, pdfDoc, page, dims, themeColors, imageCache, skipped
        );
        if (!drewLayoutBg && masterPath) {
          await renderBackgroundFromDoc(
            masterDoc, masterPath, masterRels, zip, pdfDoc, page, dims, themeColors, imageCache, skipped
          );
        }
      }

      // Render shape tree
      const spTree = findFirstDescendant(slideDoc, 'spTree');
      if (spTree) {
        await renderShapeTreeChildren(
          spTree,
          slidePath,
          slideRelMap,
          zip,
          pdfDoc,
          page,
          dims,
          fonts,
          themeColors,
          imageCache,
          sIdx + 1,
          skipped
        );
      }
    }

    if (pdfDoc.getPageCount() === 0) {
      throw new Error('Could not render any slides from the presentation.');
    }

    ctx.postMessage({
      type: 'progress',
      id,
      current: totalSlides,
      total: totalSlides,
      percent: 98,
    });

    const pdfBytes = await pdfDoc.save();
    const outBytes = new Uint8Array(pdfBytes.length);
    outBytes.set(pdfBytes);

    ctx.postMessage(
      {
        type: 'success',
        id,
        pdfBytes: outBytes,
        slideCount: pdfDoc.getPageCount(),
        slideDimensions: dims,
        skippedElements: skipped,
      },
      [outBytes.buffer]
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to convert PowerPoint presentation to PDF.';
    ctx.postMessage({
      type: 'error',
      id,
      error: message,
    });
  }
};
