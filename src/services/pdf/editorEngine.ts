import {
  PDFDocument,
  PDFName,
  PDFString,
  StandardFonts,
  degrees,
  rgb,
  type PDFFont,
  type PDFPage,
  type RGB,
} from 'pdf-lib';
import { getPageFrame } from './geometry';
import { detectUnsupportedGlyphs, getOrEmbedFont, segmentTextRuns } from './fontManager';
import {
  createEditorId,
  EMPTY_CROP,
  hasCrop,
  type CropInsets,
  type EditorAnnotation,
  type EditorFontFamily,
  type EditorPageState,
  type EditorSourceDoc,
  type TextAnnotation,
} from './editorTypes';

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return rgb(
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0
  );
}

/**
 * Normalizes a rotation angle to 0, 90, 180, or 270.
 */
export function normalizeRotation(angle: number): number {
  return ((Math.round(angle / 90) * 90) % 360 + 360) % 360;
}

/**
 * Maps a normalized visual top-left point (nx, ny) ∈ [0..1] onto raw PDF user-space
 * coordinates inside the page's current CropBox/MediaBox and /Rotate angle.
 */
export function visualToPdfPoint(
  page: PDFPage,
  nx: number,
  ny: number
): { x: number; y: number } {
  const frame = getPageFrame(page);
  const vx = nx * frame.viewWidth;
  const vy = ny * frame.viewHeight;

  switch (frame.rotation) {
    case 90:
      return {
        x: frame.x + vy,
        y: frame.y + vx,
      };
    case 180:
      return {
        x: frame.x + (frame.width - vx),
        y: frame.y + vy,
      };
    case 270:
      return {
        x: frame.x + (frame.width - vy),
        y: frame.y + (frame.height - vx),
      };
    case 0:
    default:
      return {
        x: frame.x + vx,
        y: frame.y + (frame.height - vy),
      };
  }
}

/**
 * Computes the bounding rectangle in PDF user-space for a normalized visual box
 * (x, y, width, height) where (x, y) is top-left in visual coordinates.
 */
export function visualBoxToPdfRect(
  page: PDFPage,
  nx: number,
  ny: number,
  nw: number,
  nh: number
): { x: number; y: number; width: number; height: number } {
  const p1 = visualToPdfPoint(page, nx, ny);
  const p2 = visualToPdfPoint(page, nx + nw, ny + nh);
  const x = Math.min(p1.x, p2.x);
  const y = Math.min(p1.y, p2.y);
  const width = Math.abs(p2.x - p1.x);
  const height = Math.abs(p2.y - p1.y);
  return { x, y, width, height };
}

/**
 * Clamps crop insets safely so the resulting page always retains positive area.
 */
export function clampCropInsets(crop: CropInsets): CropInsets {
  const top = Math.max(0, Math.min(0.45, crop.top));
  const bottom = Math.max(0, Math.min(0.45, crop.bottom));
  const left = Math.max(0, Math.min(0.45, crop.left));
  const right = Math.max(0, Math.min(0.45, crop.right));
  return {
    top: top + bottom > 0.9 ? 0.45 : top,
    bottom: top + bottom > 0.9 ? 0.45 : bottom,
    left: left + right > 0.9 ? 0.45 : left,
    right: left + right > 0.9 ? 0.45 : right,
  };
}

/**
 * Applies a visual crop rectangle to a PDFPage by transforming its visual corners
 * into PDF user-space and setting /CropBox.
 */
export function applyVisualCropToPage(page: PDFPage, crop: CropInsets): void {
  const safe = clampCropInsets(crop);
  if (!hasCrop(safe)) return;
  const rect = visualBoxToPdfRect(
    page,
    safe.left,
    safe.top,
    1 - safe.left - safe.right,
    1 - safe.top - safe.bottom
  );
  if (rect.width >= 16 && rect.height >= 16) {
    page.setCropBox(rect.x, rect.y, rect.width, rect.height);
  }
}

/**
 * Pure page-list helpers (used by UI and unit tests).
 */
export function rotatePageState(
  pages: EditorPageState[],
  pageId: string,
  deltaDeg: number
): EditorPageState[] {
  return pages.map((p) =>
    p.id === pageId
      ? { ...p, rotationDelta: normalizeRotation(p.rotationDelta + deltaDeg) }
      : p
  );
}

export function duplicatePageState(
  pages: EditorPageState[],
  pageId: string
): { pages: EditorPageState[]; newPageId: string | null } {
  const idx = pages.findIndex((p) => p.id === pageId);
  if (idx === -1) return { pages, newPageId: null };
  const original = pages[idx];
  const newPageId = createEditorId('page');
  const copy: EditorPageState = {
    ...original,
    id: newPageId,
    crop: { ...original.crop },
  };
  return {
    pages: [...pages.slice(0, idx + 1), copy, ...pages.slice(idx + 1)],
    newPageId,
  };
}

export function insertBlankPageAfter(
  pages: EditorPageState[],
  afterPageId: string | null,
  width = 612,
  height = 792
): { pages: EditorPageState[]; newPageId: string } {
  const newPageId = createEditorId('page');
  const blank: EditorPageState = {
    id: newPageId,
    kind: 'blank',
    sourceDocIndex: -1,
    sourcePageIndex: -1,
    baseWidth: width,
    baseHeight: height,
    rotationDelta: 0,
    crop: { ...EMPTY_CROP },
  };
  if (!afterPageId) {
    return { pages: [...pages, blank], newPageId };
  }
  const idx = pages.findIndex((p) => p.id === afterPageId);
  if (idx === -1) {
    return { pages: [...pages, blank], newPageId };
  }
  return {
    pages: [...pages.slice(0, idx + 1), blank, ...pages.slice(idx + 1)],
    newPageId,
  };
}

export function deletePageState(
  pages: EditorPageState[],
  pageId: string
): EditorPageState[] {
  if (pages.length <= 1) return pages; // Keep at least 1 page
  return pages.filter((p) => p.id !== pageId);
}

export function reorderPageStates(
  pages: EditorPageState[],
  fromIndex: number,
  toIndex: number
): EditorPageState[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= pages.length || toIndex >= pages.length) {
    return pages;
  }
  const next = [...pages];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Loads initial EditorPageState entries from raw PDF bytes.
 */
export async function loadPdfPageStates(
  bytes: Uint8Array,
  sourceDocIndex: number
): Promise<EditorPageState[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page, i) => {
    const frame = getPageFrame(page);
    return {
      id: createEditorId('page'),
      kind: 'source',
      sourceDocIndex,
      sourcePageIndex: i,
      baseWidth: frame.viewWidth,
      baseHeight: frame.viewHeight,
      rotationDelta: 0,
      crop: { ...EMPTY_CROP },
    };
  });
}

function selectStandardFont(
  family: EditorFontFamily,
  bold: boolean,
  italic: boolean
): (typeof StandardFonts)[keyof typeof StandardFonts] {
  if (family === 'Times') {
    if (bold && italic) return StandardFonts.TimesRomanBoldItalic;
    if (bold) return StandardFonts.TimesRomanBold;
    if (italic) return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }
  if (family === 'Courier') {
    if (bold && italic) return StandardFonts.CourierBoldOblique;
    if (bold) return StandardFonts.CourierBold;
    if (italic) return StandardFonts.CourierOblique;
    return StandardFonts.Courier;
  }
  if (bold && italic) return StandardFonts.HelveticaBoldOblique;
  if (bold) return StandardFonts.HelveticaBold;
  if (italic) return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function sanitizeWinAnsi(text: string): string {
  // Replace common smart punctuation so StandardFonts never throw WinAnsi errors
  const normalized = text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');
  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x09 || code === 0x0a || code === 0x0d || (code >= 0x20 && code <= 0xff)) {
      out += normalized[i];
    } else {
      out += '?';
    }
  }
  return out;
}

function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safeMax = Math.max(fontSize, maxWidth);
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= safeMax) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function attachStickyNoteAnnotation(
  doc: PDFDocument,
  page: PDFPage,
  rect: { x: number; y: number; width: number; height: number },
  text: string,
  colorHex: string
): void {
  const c = hexToRgb(colorHex);
  const annotDict = doc.context.obj({
    Type: 'Annot',
    Subtype: 'Text',
    Rect: [rect.x, rect.y, rect.x + rect.width, rect.y + rect.height],
    Contents: PDFString.of(sanitizeWinAnsi(text || 'Note')),
    T: PDFString.of('Clinch Editor'),
    Name: 'Comment',
    C: [c.red, c.green, c.blue],
    Open: false,
  });
  const ref = doc.context.register(annotDict);
  page.node.addAnnot(ref);
}

/**
 * Exports the edited PDF document using pdf-lib with vector text, shapes, highlights,
 * whiteout/redactions, freehand ink paths, embedded images/signatures, stamps,
 * PDF /Annot sticky notes, page order/duplication/deletion/insertions, rotations, and crops.
 */
export async function exportEditedPDF(
  sourceDocs: EditorSourceDoc[],
  pages: EditorPageState[],
  annotations: EditorAnnotation[]
): Promise<Uint8Array> {
  const loadedSources = await Promise.all(
    sourceDocs.map((s) => PDFDocument.load(s.bytes))
  );
  const outDoc = await PDFDocument.create();
  const fontCache = new Map<string, PDFFont>();

  const getFont = async (
    family: EditorFontFamily,
    bold: boolean,
    italic: boolean
  ): Promise<PDFFont> => {
    const key = `${family}-${bold ? 'b' : 'r'}-${italic ? 'i' : 'n'}`;
    const existing = fontCache.get(key);
    if (existing) return existing;
    const embedded = await outDoc.embedFont(selectStandardFont(family, bold, italic));
    fontCache.set(key, embedded);
    return embedded;
  };

  // Pre-build pages in exact workspace order
  const builtPages: Array<{ state: EditorPageState; page: PDFPage }> = [];
  for (const state of pages) {
    let page: PDFPage;
    if (state.kind === 'blank' || state.sourceDocIndex < 0) {
      page = outDoc.addPage([state.baseWidth, state.baseHeight]);
    } else {
      const src = loadedSources[state.sourceDocIndex];
      const [copied] = await outDoc.copyPages(src, [state.sourcePageIndex]);
      page = outDoc.addPage(copied);
    }

    if (state.rotationDelta !== 0) {
      const currentRot = page.getRotation().angle;
      page.setRotation(degrees(normalizeRotation(currentRot + state.rotationDelta)));
    }

    builtPages.push({ state, page });
  }

  // Group annotations by pageId and sort by zIndex
  const annotsByPage = new Map<string, EditorAnnotation[]>();
  for (const a of annotations) {
    const list = annotsByPage.get(a.pageId) || [];
    list.push(a);
    annotsByPage.set(a.pageId, list);
  }

  const drawText = async (page: PDFPage, annot: TextAnnotation) => {
    const font = await getFont(annot.fontFamily, annot.bold, annot.italic);
    const frame = getPageFrame(page);
    const rect = visualBoxToPdfRect(page, annot.x, annot.y, annot.width, annot.height);
    const rotation = degrees(frame.rotation);

    if (annot.backgroundColor && annot.backgroundColor !== 'transparent') {
      page.drawRectangle({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        color: hexToRgb(annot.backgroundColor),
        opacity: annot.opacity,
      });
    }

    const text = annot.text || '';
    const glyphs = detectUnsupportedGlyphs(text);
    if (glyphs.hasUnsupported) throw new Error('Text contains unsupported characters. Remove them before exporting.');
    const maxW = Math.max(24, annot.width * frame.viewWidth - 4);
    const lineHeight = annot.fontSize * 1.25;
    const textColor = hexToRgb(annot.color);
    let standard = true;
    try { font.encodeText(text.replace(/[\r\n]/g, '')); } catch { standard = false; }
    const getRuns = async (line: string) => {
      if (standard) return [{ text: line, font, width: font.widthOfTextAtSize(line, annot.fontSize) }];
      const runs = await Promise.all(segmentTextRuns(line).map(async run => {
        const embedded = await getOrEmbedFont(outDoc, run.script);
        embedded.encodeText(run.text);
        return { text: run.text, font: embedded, width: embedded.widthOfTextAtSize(run.text, annot.fontSize), rtl: run.isRtl };
      }));
      return runs.some(run => run.rtl) ? runs.reverse() : runs;
    };
    const lines: string[] = [];
    for (const paragraph of text.split(/\r?\n/)) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        const width = (await getRuns(candidate)).reduce((sum, run) => sum + run.width, 0);
        if (line && width > maxW) { lines.push(line); line = word; }
        else line = candidate;
      }
      lines.push(line);
    }
    for (const [idx, line] of lines.entries()) {
      const topPt = annot.y * frame.viewHeight + annot.fontSize + idx * lineHeight;
      const origin = visualToPdfPoint(page, annot.x + 2 / frame.viewWidth, topPt / frame.viewHeight);
      const rad = frame.rotation * Math.PI / 180;
      let offset = 0;
      for (const run of await getRuns(line)) {
        page.drawText(run.text, {
          x: origin.x + offset * Math.cos(rad), y: origin.y + offset * Math.sin(rad),
          size: annot.fontSize, font: run.font, color: textColor, opacity: annot.opacity, rotate: rotation,
        });
        offset += run.width;
      }
    }
  };

  for (const { state, page } of builtPages) {
    const pageAnnots = (annotsByPage.get(state.id) || []).sort(
      (a, b) => a.zIndex - b.zIndex
    );
    const frame = getPageFrame(page);

    for (const annot of pageAnnots) {
      if (annot.type === 'text') {
        await drawText(page, annot);
      } else if (annot.type === 'image' || annot.type === 'signature') {
        try {
          const imgBytes = dataUrlToBytes(annot.dataUrl);
          const embedded =
            annot.mimeType === 'image/jpeg'
              ? await outDoc.embedJpg(imgBytes)
              : await outDoc.embedPng(imgBytes);
          const rect = visualBoxToPdfRect(page, annot.x, annot.y, annot.width, annot.height);
          page.drawImage(embedded, {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            opacity: annot.opacity,
          });
        } catch {
          throw new Error('An inserted image could not be embedded. Remove it and add it again before exporting.');
        }
      } else if (annot.type === 'rect' || annot.type === 'highlight' || annot.type === 'whiteout') {
        const rect = visualBoxToPdfRect(page, annot.x, annot.y, annot.width, annot.height);
        const hasFill = annot.fillColor && annot.fillColor !== 'transparent';
        const hasStroke = annot.strokeWidth > 0 && annot.strokeColor && annot.strokeColor !== 'transparent';
        page.drawRectangle({
          x: rect.x,
          y: rect.y,
          width: Math.max(1, rect.width),
          height: Math.max(1, rect.height),
          color: hasFill ? hexToRgb(annot.fillColor) : undefined,
          borderColor: hasStroke ? hexToRgb(annot.strokeColor) : undefined,
          borderWidth: hasStroke ? annot.strokeWidth : 0,
          opacity: annot.type === 'highlight' ? Math.min(0.45, annot.opacity) : annot.opacity,
          borderOpacity: annot.opacity,
        });
      } else if (annot.type === 'ellipse') {
        const rect = visualBoxToPdfRect(page, annot.x, annot.y, annot.width, annot.height);
        const hasFill = annot.fillColor && annot.fillColor !== 'transparent';
        const hasStroke = annot.strokeWidth > 0 && annot.strokeColor && annot.strokeColor !== 'transparent';
        page.drawEllipse({
          x: rect.x + rect.width / 2,
          y: rect.y + rect.height / 2,
          xScale: Math.max(1, rect.width / 2),
          yScale: Math.max(1, rect.height / 2),
          color: hasFill ? hexToRgb(annot.fillColor) : undefined,
          borderColor: hasStroke ? hexToRgb(annot.strokeColor) : undefined,
          borderWidth: hasStroke ? annot.strokeWidth : 0,
          opacity: annot.opacity,
          borderOpacity: annot.opacity,
        });
      } else if (annot.type === 'line' || annot.type === 'arrow') {
        const start = visualToPdfPoint(page, annot.x1, annot.y1);
        const end = visualToPdfPoint(page, annot.x2, annot.y2);
        const strokeRgb = hexToRgb(annot.strokeColor);
        page.drawLine({
          start,
          end,
          thickness: Math.max(0.75, annot.strokeWidth),
          color: strokeRgb,
          opacity: annot.opacity,
        });
        if (annot.type === 'arrow') {
          const dx = end.x - start.x;
          const dy = end.y - start.y;
          const angle = Math.atan2(dy, dx);
          const headLen = Math.max(8, annot.strokeWidth * 4);
          const spread = Math.PI / 6;
          page.drawLine({
            start: end,
            end: {
              x: end.x - headLen * Math.cos(angle - spread),
              y: end.y - headLen * Math.sin(angle - spread),
            },
            thickness: Math.max(0.75, annot.strokeWidth),
            color: strokeRgb,
            opacity: annot.opacity,
          });
          page.drawLine({
            start: end,
            end: {
              x: end.x - headLen * Math.cos(angle + spread),
              y: end.y - headLen * Math.sin(angle + spread),
            },
            thickness: Math.max(0.75, annot.strokeWidth),
            color: strokeRgb,
            opacity: annot.opacity,
          });
        }
      } else if (annot.type === 'draw' && annot.points.length >= 2) {
        const strokeRgb = hexToRgb(annot.strokeColor);
        for (let i = 1; i < annot.points.length; i++) {
          const start = visualToPdfPoint(page, annot.points[i - 1].x, annot.points[i - 1].y);
          const end = visualToPdfPoint(page, annot.points[i].x, annot.points[i].y);
          page.drawLine({
            start,
            end,
            thickness: Math.max(0.75, annot.strokeWidth),
            color: strokeRgb,
            opacity: annot.opacity,
          });
        }
      } else if (annot.type === 'stamp') {
        const font = await getFont('Helvetica', true, false);
        const rect = visualBoxToPdfRect(page, annot.x, annot.y, annot.width, annot.height);
        const c = hexToRgb(annot.color);
        const label = sanitizeWinAnsi(annot.label);
        page.drawRectangle({
          x: rect.x,
          y: rect.y,
          width: Math.max(40, rect.width),
          height: Math.max(18, rect.height),
          borderColor: c,
          borderWidth: 2,
          color: c,
          opacity: 0.08 * annot.opacity,
          borderOpacity: annot.opacity,
        });
        const targetFontSize = Math.max(
          9,
          Math.min(20, (rect.width * 0.8) / Math.max(1, font.widthOfTextAtSize(label, 1)))
        );
        const tw = font.widthOfTextAtSize(label, targetFontSize);
        page.drawText(label, {
          x: rect.x + (rect.width - tw) / 2,
          y: rect.y + (rect.height - targetFontSize * 0.72) / 2,
          size: targetFontSize,
          font,
          color: c,
          opacity: annot.opacity,
        });
      } else if (annot.type === 'note') {
        const rect = visualBoxToPdfRect(page, annot.x, annot.y, 24 / frame.viewWidth, 24 / frame.viewHeight);
        attachStickyNoteAnnotation(outDoc, page, rect, annot.text, annot.color);
      }
    }

    // Apply visual crop AFTER drawing annotations in full uncropped coordinates
    if (hasCrop(state.crop)) {
      applyVisualCropToPage(page, state.crop);
    }
  }

  // Ensure producer metadata reflects local editing
  outDoc.setProducer('Clinch PDF Editor (local)');
  if (!outDoc.getTitle()) {
    const first = sourceDocs[0]?.name;
    if (first) outDoc.setTitle(first.replace(/\.pdf$/i, ''));
  }

  // Strip unused Annots? No, leave original PDF annotations intact.
  void PDFName;
  return await outDoc.save({ useObjectStreams: true });
}

/**
 * Generates a blank PDF in memory (US Letter by default) so users can start from scratch.
 */
export async function createBlankPdfBytes(width = 612, height = 792): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([width, height]);
  return await doc.save();
}
