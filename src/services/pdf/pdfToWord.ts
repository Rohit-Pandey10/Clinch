import { readFileBytes } from '../../utils/readFile';

export interface PDFToWordOptions {
  onProgress?: (current: number, total: number, percent: number, statusText: string) => void;
  onCancel?: (cancelFn: () => void) => void;
  signal?: AbortSignal;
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

export interface RawFragment {
  str: string;
  x: number;
  y: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
  bold: boolean;
  italic: boolean;
  isMono: boolean;
  linkUrl?: string;
}

export interface DocumentLine {
  top: number;
  bottom: number;
  left: number;
  right: number;
  fragments: RawFragment[];
  text: string;
}

export type LineBlock =
  | {
      type: 'table';
      rows: RawFragment[][][];
      alignedRows: RawFragment[][][];
      columnCount: number;
    }
  | {
      type: 'lines';
      lines: DocumentLine[];
    };

export type HeadingLevelKey = 'H1' | 'H2' | 'H3';

export interface ParagraphRunData {
  text: string;
  bold: boolean;
  italic: boolean;
  isMono: boolean;
  fontSize: number;
  linkUrl?: string;
}

export interface ReconstructedParagraph {
  runs: ParagraphRunData[];
  heading?: HeadingLevelKey;
  listType?: 'bullet' | 'numbered';
  listMarker?: string;
}

const LIGATURE_MAP: Record<string, string> = {
  '\uFB00': 'ff',
  '\uFB01': 'fi',
  '\uFB02': 'fl',
  '\uFB03': 'ffi',
  '\uFB04': 'ffl',
  '\uFB05': 'st',
  '\uFB06': 'st',
};

/**
 * Strips characters that are illegal in XML 1.0 (which cause Word to reject a .docx)
 * and normalizes PDF typographic artifacts (ligatures, NBSP, soft hyphens, lone surrogates).
 */
export function sanitizeXmlText(text: string): string {
  if (!text) return '';
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);

    // Handle UTF-16 surrogate pairs safely; drop lone surrogates
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += text[i] + text[i + 1];
        i++;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      continue;
    }

    // Legal XML 1.0 characters: #x9 | #xA | #xD | [#x20-#xD7FF] | [#xE000-#xFFFD]
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code !== 0x7f)
    ) {
      const ch = text[i];
      if (ch === '\u00A0') {
        out += ' ';
      } else if (ch === '\u00AD') {
        // Soft hyphen: omit so reflowed words do not break
      } else if (LIGATURE_MAP[ch]) {
        out += LIGATURE_MAP[ch];
      } else {
        out += ch;
      }
    }
  }
  return out;
}

/**
 * Validates hyperlink URLs so only safe, well-formed web/email links are embedded in DOCX.
 */
export function isValidHyperlinkUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  const cleaned = sanitizeXmlText(rawUrl).trim();
  if (!cleaned || /[\s<>"]/.test(cleaned)) return undefined;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return parsed.href;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Determines bold / italic / monospace styling from font metadata without falling for
 * PDF.js internal font IDs like `g_d0_f1` or `b0`.
 */
export function detectFontStyle(
  rawFontName: string,
  meta?: { bold?: boolean; italic?: boolean; name?: string; loadedName?: string }
): { bold: boolean; italic: boolean; isMono: boolean } {
  let bold = Boolean(meta?.bold);
  let italic = Boolean(meta?.italic);
  let isMono = false;

  const candidates = [meta?.name || '', meta?.loadedName || '', rawFontName || '']
    .join(' ')
    .toLowerCase();

  // Strip PDF.js synthetic prefixes like `g_d0_f1` so `f1` / `b0` never falsely trigger bold
  const cleaned = candidates.replace(/\bg_d\d+_f\d+\b/g, '').replace(/\bf\d+\b/g, '');

  if (/(bold|semibold|demibold|extrabold|ultrabold|heavy|black)|[-_](bd|sb|eb|hv|blk)\b/.test(cleaned)) {
    bold = true;
  }
  if (/(italic|oblique|slanted)|[-_](it|ita|obl)\b/.test(cleaned)) {
    italic = true;
  }
  if (/(mono|courier|consolas|menlo|inconsolata|fira\s*code|source\s*code)/.test(cleaned)) {
    isMono = true;
  }

  return { bold, italic, isMono };
}

/**
 * Converts PDF point size into safe OOXML half-points clamped to [12, 144] (6pt–72pt).
 */
export function clampHalfPoints(fontSizePt: number, fallbackPt: number = 11): number {
  const safePt = Number.isFinite(fontSizePt) && fontSizePt > 0 ? fontSizePt : fallbackPt;
  return Math.min(144, Math.max(12, Math.round(safePt * 2)));
}

/**
 * Sanitizes a PDF filename into a clean `.docx` output filename.
 */
export function buildDocxFilename(originalName: string): string {
  const trimmed = (originalName || 'document').trim();
  const base = trimmed.replace(/\.pdf$/i, '').trim() || 'document';
  return `${base}.docx`;
}

/**
 * Computes gap-aware horizontal spacing between consecutive fragments on the same line.
 */
export function shouldInsertSpaceBetween(prev: RawFragment, next: RawFragment): boolean {
  if (!prev.str || !next.str) return false;
  if (/\s$/.test(prev.str) || /^\s/.test(next.str)) return false;

  const avgSize = Math.max(6, ((prev.fontSize || 11) + (next.fontSize || 11)) / 2);
  const gap = next.x - (prev.x + Math.max(0, prev.width));

  // If the gap is negative or very small, fragments are part of the same word / kerning run
  const threshold = Math.max(1.1, avgSize * 0.16);
  if (gap <= threshold) return false;

  // Avoid inserting a stray space directly before closing punctuation when gap is modest
  if (/^[.,;:!?)\]}%]/.test(next.str) && gap < avgSize * 0.45) {
    return false;
  }

  return true;
}

/**
 * Joins sorted fragments on a single physical line using horizontal gap metrics.
 */
export function joinFragmentsText(fragments: RawFragment[]): string {
  if (fragments.length === 0) return '';
  let result = '';
  let prev: RawFragment | null = null;

  for (const frag of fragments) {
    const clean = sanitizeXmlText(frag.str);
    if (!clean) continue;
    if (prev && shouldInsertSpaceBetween(prev, { ...frag, str: clean })) {
      result += ' ';
    }
    result += clean;
    prev = { ...frag, str: clean };
  }

  return result.replace(/[ \t]+/g, ' ').trim();
}

/**
 * Groups raw PDF text fragments into physical lines ordered top-to-bottom, left-to-right.
 */
export function groupFragmentsIntoLines(
  fragments: RawFragment[],
  lineYTolerance?: number
): DocumentLine[] {
  const valid = fragments.filter((f) => sanitizeXmlText(f.str).length > 0 && Number.isFinite(f.top) && Number.isFinite(f.x));
  if (valid.length === 0) return [];

  const sorted = [...valid].sort((a, b) => a.top - b.top || a.x - b.x);
  const lines: DocumentLine[] = [];
  let curFrags: RawFragment[] = [];
  let curAnchorTop = sorted[0].top;

  const flush = () => {
    if (curFrags.length === 0) return;
    curFrags.sort((a, b) => a.x - b.x);
    const left = curFrags[0].x;
    const right = Math.max(...curFrags.map((it) => it.x + Math.max(0, it.width)));
    const top = Math.min(...curFrags.map((it) => it.top));
    const bottom = Math.max(...curFrags.map((it) => it.bottom));
    const text = joinFragmentsText(curFrags);
    if (text.length > 0) {
      lines.push({ top, bottom, left, right, fragments: curFrags, text });
    }
    curFrags = [];
  };

  for (const f of sorted) {
    if (curFrags.length === 0) {
      curFrags.push(f);
      curAnchorTop = f.top;
      continue;
    }

    const refSize = Math.max(6, Math.min(curFrags[0].fontSize || 11, f.fontSize || 11));
    const tolerance = lineYTolerance ?? Math.max(3, refSize * 0.42);
    if (Math.abs(f.top - curAnchorTop) > tolerance) {
      flush();
      curFrags.push(f);
      curAnchorTop = f.top;
    } else {
      curFrags.push(f);
    }
  }
  flush();

  return lines;
}

const PAGE_NUMBER_REGEX = /^(?:page\s+\d+(?:\s*(?:of|\/)\s*\d+)?|\d+\s*(?:of|\/)\s*\d+|[-–—]\s*\d+\s*[-–—]|\d{1,5})$/i;

function normalizeHeaderFooterKey(text: string): string {
  return text.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * Removes running headers and footers conservatively:
 * - On single-page documents, never removes titles or all-caps headings.
 * - On multi-page documents, removes only lines inside top/bottom margins that are
 *   pure page numbers or repeat verbatim/pattern-equivalently on >= 2 pages.
 */
export function filterRunningHeadersAndFooters(
  pages: Array<{ pageHeight: number; lines: DocumentLine[] }>
): DocumentLine[][] {
  if (pages.length < 2) {
    return pages.map((p) => p.lines);
  }

  const headerMargin = 52;
  const footerMargin = 52;
  const headerCounts = new Map<string, number>();
  const footerCounts = new Map<string, number>();

  for (const page of pages) {
    const seenHeaders = new Set<string>();
    const seenFooters = new Set<string>();
    for (const line of page.lines) {
      if (line.top <= headerMargin) {
        const key = normalizeHeaderFooterKey(line.text);
        if (key && !seenHeaders.has(key)) {
          seenHeaders.add(key);
          headerCounts.set(key, (headerCounts.get(key) || 0) + 1);
        }
      }
      if (line.bottom >= page.pageHeight - footerMargin) {
        const key = normalizeHeaderFooterKey(line.text);
        if (key && !seenFooters.has(key)) {
          seenFooters.add(key);
          footerCounts.set(key, (footerCounts.get(key) || 0) + 1);
        }
      }
    }
  }

  return pages.map((page) =>
    page.lines.filter((line) => {
      const key = normalizeHeaderFooterKey(line.text);
      const isShort = line.text.length <= 90;

      if (line.top <= headerMargin && isShort) {
        if (PAGE_NUMBER_REGEX.test(line.text.trim())) return false;
        if ((headerCounts.get(key) || 0) >= 2) return false;
      }

      if (line.bottom >= page.pageHeight - footerMargin && isShort) {
        if (PAGE_NUMBER_REGEX.test(line.text.trim())) return false;
        if ((footerCounts.get(key) || 0) >= 2) return false;
      }

      return true;
    })
  );
}

/**
 * Splits a single line's fragments into horizontal column segments separated by large gaps.
 * Adjacent fragments separated only by normal word spacing stay together in one segment so
 * inline bold/italic runs do not trigger false table detection.
 */
export function splitLineIntoSegments(line: DocumentLine): RawFragment[][] {
  const nonBlank = line.fragments
    .filter((f) => sanitizeXmlText(f.str).trim().length > 0)
    .sort((a, b) => a.x - b.x);

  if (nonBlank.length === 0) return [];

  const segments: RawFragment[][] = [[nonBlank[0]]];
  for (let i = 1; i < nonBlank.length; i++) {
    const prev = nonBlank[i - 1];
    const curr = nonBlank[i];
    const avgSize = Math.max(6, ((prev.fontSize || 11) + (curr.fontSize || 11)) / 2);
    const gap = curr.x - (prev.x + Math.max(0, prev.width));
    const columnGapThreshold = Math.max(14, avgSize * 1.45);

    if (gap >= columnGapThreshold) {
      segments.push([curr]);
    } else {
      segments[segments.length - 1].push(curr);
    }
  }

  return segments;
}

/**
 * Clusters table row segments horizontally so sparse cells align into the proper column.
 */
export function alignTableRows(candidateRows: RawFragment[][][]): {
  columnCount: number;
  alignedRows: RawFragment[][][];
} {
  const allAnchors: Array<{ startX: number; endX: number; centerX: number }> = [];
  for (const row of candidateRows) {
    for (const seg of row) {
      const startX = seg[0].x;
      const endX = Math.max(...seg.map((f) => f.x + Math.max(0, f.width)));
      allAnchors.push({ startX, endX, centerX: (startX + endX) / 2 });
    }
  }

  allAnchors.sort((a, b) => a.startX - b.startX);

  // Build column buckets by merging overlapping or closely aligned start positions
  const columns: Array<{ startX: number; endX: number; count: number }> = [];
  const alignTolerance = 22;

  for (const anchor of allAnchors) {
    let bestIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < columns.length; i++) {
      const col = columns[i];
      const overlaps = anchor.startX <= col.endX - 4 && anchor.endX >= col.startX + 4;
      const startDist = Math.abs(anchor.startX - col.startX);
      if (startDist <= alignTolerance || overlaps) {
        if (startDist < bestDist) {
          bestDist = startDist;
          bestIdx = i;
        }
      }
    }

    if (bestIdx >= 0) {
      const col = columns[bestIdx];
      col.startX = (col.startX * col.count + anchor.startX) / (col.count + 1);
      col.endX = Math.max(col.endX, anchor.endX);
      col.count++;
    } else {
      columns.push({ startX: anchor.startX, endX: anchor.endX, count: 1 });
    }
  }

  columns.sort((a, b) => a.startX - b.startX);
  const columnCount = Math.max(1, columns.length);

  const alignedRows: RawFragment[][][] = candidateRows.map((row) => {
    const cells: RawFragment[][][] = Array.from({ length: columnCount }, () => []);
    for (const seg of row) {
      const startX = seg[0].x;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < columns.length; i++) {
        const dist = Math.abs(startX - columns[i].startX);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      cells[bestIdx].push(seg);
    }
    return cells.map((segGroup) => segGroup.flat());
  });

  return { columnCount, alignedRows };
}

/**
 * Checks whether a group of lines matches a two-column editorial layout and returns
 * them ordered in natural reading order (spanning header -> left column -> right column -> spanning footer).
 */
export function orderTwoColumnLines(
  lines: DocumentLine[],
  pageWidth: number
): { isTwoColumn: boolean; orderedLines: DocumentLine[] } {
  if (lines.length < 3 || !Number.isFinite(pageWidth) || pageWidth <= 0) {
    return { isTwoColumn: false, orderedLines: lines };
  }

  const midPage = pageWidth / 2;
  const gutterHalf = Math.max(8, pageWidth * 0.02);

  const leftCol: DocumentLine[] = [];
  const rightCol: DocumentLine[] = [];
  const fullSpan: DocumentLine[] = [];

  for (const l of lines) {
    // Check if the line itself has a clear gutter gap near midPage (merged left+right line)
    const segments = splitLineIntoSegments(l);
    if (segments.length === 2) {
      const leftSeg = segments[0];
      const rightSeg = segments[1];
      const leftEnd = Math.max(...leftSeg.map((f) => f.x + Math.max(0, f.width)));
      const rightStart = rightSeg[0].x;
      if (leftEnd <= midPage + gutterHalf && rightStart >= midPage - gutterHalf) {
        const leftText = joinFragmentsText(leftSeg);
        const rightText = joinFragmentsText(rightSeg);
        if (leftText) {
          leftCol.push({
            top: Math.min(...leftSeg.map((f) => f.top)),
            bottom: Math.max(...leftSeg.map((f) => f.bottom)),
            left: leftSeg[0].x,
            right: leftEnd,
            fragments: leftSeg,
            text: leftText,
          });
        }
        if (rightText) {
          rightCol.push({
            top: Math.min(...rightSeg.map((f) => f.top)),
            bottom: Math.max(...rightSeg.map((f) => f.bottom)),
            left: rightStart,
            right: Math.max(...rightSeg.map((f) => f.x + Math.max(0, f.width))),
            fragments: rightSeg,
            text: rightText,
          });
        }
        continue;
      }
    }

    const spansFull = l.left < midPage - gutterHalf && l.right > midPage + gutterHalf;
    if (spansFull) {
      fullSpan.push(l);
    } else if (l.right <= midPage + gutterHalf) {
      leftCol.push(l);
    } else if (l.left >= midPage - gutterHalf) {
      rightCol.push(l);
    } else {
      fullSpan.push(l);
    }
  }

  const isTwoColumn =
    leftCol.length >= 3 &&
    rightCol.length >= 3 &&
    fullSpan.length < (leftCol.length + rightCol.length + fullSpan.length) * 0.4;

  if (!isTwoColumn) {
    return { isTwoColumn: false, orderedLines: lines };
  }

  // Ensure columns look like prose (not short numeric table columns)
  const avgLeftLen = leftCol.reduce((s, l) => s + l.text.length, 0) / leftCol.length;
  const avgRightLen = rightCol.reduce((s, l) => s + l.text.length, 0) / rightCol.length;
  if (avgLeftLen < 18 && avgRightLen < 18) {
    return { isTwoColumn: false, orderedLines: lines };
  }

  leftCol.sort((a, b) => a.top - b.top);
  rightCol.sort((a, b) => a.top - b.top);

  const colTop = Math.min(leftCol[0].top, rightCol[0].top);
  const colBottom = Math.max(leftCol[leftCol.length - 1].bottom, rightCol[rightCol.length - 1].bottom);

  const topHeaders = fullSpan.filter((l) => l.top < colTop).sort((a, b) => a.top - b.top);
  const middleSpan = fullSpan.filter((l) => l.top >= colTop && l.top <= colBottom).sort((a, b) => a.top - b.top);
  const bottomFooters = fullSpan.filter((l) => l.top > colBottom).sort((a, b) => a.top - b.top);

  return {
    isTwoColumn: true,
    orderedLines: [...topHeaders, ...leftCol, ...middleSpan, ...rightCol, ...bottomFooters],
  };
}

/**
 * Checks whether consecutive multi-segment candidate lines genuinely form a table
 * (consistent column alignment, not two-column prose).
 */
function hasConsistentTableColumns(rows: RawFragment[][][]): boolean {
  if (rows.length < 2) return false;
  const { columnCount, alignedRows } = alignTableRows(rows);
  if (columnCount < 2 || columnCount > 12) return false;

  // Reject 2-column blocks where both columns contain long running prose sentences
  if (columnCount === 2) {
    let longProseCells = 0;
    let totalCells = 0;
    for (const row of alignedRows) {
      for (const cell of row) {
        const text = joinFragmentsText(cell);
        if (text.length > 0) {
          totalCells++;
          if (text.length > 42 && !/\d/.test(text.slice(0, 6))) {
            longProseCells++;
          }
        }
      }
    }
    if (totalCells >= 4 && longProseCells >= totalCells * 0.7) {
      return false;
    }
  }

  // Require at least 2 distinct columns to be populated in at least 2 rows
  let multiColRows = 0;
  for (const row of alignedRows) {
    const filled = row.filter((cell) => cell.length > 0).length;
    if (filled >= 2) multiColRows++;
  }
  return multiColRows >= 2;
}

/**
 * Splits a page's content lines into table blocks and prose line blocks, respecting
 * user toggles for `detectTables` and `detectColumns`.
 */
export function segmentLinesIntoBlocks(
  contentLines: DocumentLine[],
  options: { detectTables: boolean; detectColumns: boolean; pageWidth: number }
): LineBlock[] {
  if (contentLines.length === 0) return [];

  // Run two-column check first if enabled so two-column prose is not eaten as a table
  let workingLines = contentLines;
  let detectedTwoCol = false;
  if (options.detectColumns) {
    const colResult = orderTwoColumnLines(contentLines, options.pageWidth);
    if (colResult.isTwoColumn) {
      workingLines = colResult.orderedLines;
      detectedTwoCol = true;
    }
  }

  if (!options.detectTables || detectedTwoCol) {
    return [{ type: 'lines', lines: workingLines }];
  }

  const blocks: LineBlock[] = [];
  let i = 0;

  while (i < workingLines.length) {
    const segments = splitLineIntoSegments(workingLines[i]);

    if (segments.length >= 2) {
      const candidateRows: RawFragment[][][] = [segments];
      let j = i + 1;

      while (j < workingLines.length) {
        const prevLine = workingLines[j - 1];
        const nextLine = workingLines[j];
        const verticalGap = nextLine.top - prevLine.bottom;
        const avgFont = Math.max(8, nextLine.fragments[0]?.fontSize || 11);

        if (verticalGap > Math.max(32, avgFont * 3.0)) break;

        const nextSegs = splitLineIntoSegments(nextLine);
        if (nextSegs.length >= 2) {
          candidateRows.push(nextSegs);
          j++;
        } else {
          break;
        }
      }

      if (candidateRows.length >= 2 && hasConsistentTableColumns(candidateRows)) {
        const { columnCount, alignedRows } = alignTableRows(candidateRows);
        blocks.push({
          type: 'table',
          rows: candidateRows,
          alignedRows,
          columnCount,
        });
        i = j;
        continue;
      }
    }

    const last = blocks[blocks.length - 1];
    if (last && last.type === 'lines') {
      last.lines.push(workingLines[i]);
    } else {
      blocks.push({ type: 'lines', lines: [workingLines[i]] });
    }
    i++;
  }

  return blocks;
}

/**
 * Classifies a line's heading level from its font scale relative to document body text.
 */
export function classifyHeadingLevel(
  avgFontSize: number,
  medianFontSize: number,
  isBold: boolean,
  textLength: number
): HeadingLevelKey | undefined {
  if (!Number.isFinite(avgFontSize) || !Number.isFinite(medianFontSize) || medianFontSize <= 0) {
    return undefined;
  }
  if (textLength === 0 || textLength > 140) return undefined;

  const ratio = avgFontSize / medianFontSize;
  if (ratio >= 1.65) return 'H1';
  if (ratio >= 1.32) return 'H2';
  if (ratio >= 1.12 && isBold) return 'H3';
  return undefined;
}

const BULLET_PREFIX_RE = /^(?:[•◦▪▫●○■□‣⁃\u2022\u25E6\u25AA\u25AB\u25CF\u25CB]|\*|-)\s+(.*)$/;
const NUMBERED_PREFIX_RE = /^((?:\d{1,3}|[a-zA-Z]|[ivxIVX]{1,4})[.)])\s+(.*)$/;

/**
 * Detects bulleted or numbered list items while ignoring decimals, years, and em-dash dialogue.
 */
export function detectListItem(text: string): {
  type: 'bullet' | 'numbered';
  marker: string;
  content: string;
} | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const bulletMatch = BULLET_PREFIX_RE.exec(trimmed);
  if (bulletMatch && bulletMatch[1].trim().length > 0) {
    const marker = trimmed.slice(0, trimmed.length - bulletMatch[1].length).trim();
    return { type: 'bullet', marker, content: bulletMatch[1].trim() };
  }

  const numberedMatch = NUMBERED_PREFIX_RE.exec(trimmed);
  if (numberedMatch && numberedMatch[2].trim().length > 0) {
    const marker = numberedMatch[1];
    // Avoid misclassifying single-letter initials followed by a surname like "J. Smith"
    if (/^[A-Z]\.$/.test(marker) && /^[A-Z][a-z]+/.test(numberedMatch[2]) && numberedMatch[2].length < 28) {
      return null;
    }
    return { type: 'numbered', marker, content: numberedMatch[2].trim() };
  }

  return null;
}

/**
 * Returns true if a line ending with a hyphen should be joined directly to the next line
 * to repair line-wrap hyphenation (e.g. `"infor-"` + `"mation"` -> `"information"`).
 */
export function shouldDehyphenate(prevText: string, nextText: string): boolean {
  const prev = prevText.trimEnd();
  const next = nextText.trimStart();
  if (!/[A-Za-z]{2,}-$/.test(prev)) return false;
  if (/--$/.test(prev) || /\s-$/.test(prev)) return false;
  return /^[a-z]/.test(next);
}

/**
 * Strips leading bullet or numbered prefix from a line's fragment array without losing
 * formatting on the rest of the line.
 */
function stripLeadingMarkerFromFragments(
  fragments: RawFragment[],
  pattern: RegExp
): RawFragment[] {
  const out = fragments.map((f) => ({ ...f }));
  let remainingText = '';
  const combinedIndices: Array<{ idx: number; start: number; end: number }> = [];

  for (let i = 0; i < out.length; i++) {
    const start = remainingText.length;
    remainingText += sanitizeXmlText(out[i].str);
    combinedIndices.push({ idx: i, start, end: remainingText.length });
  }

  const match = pattern.exec(remainingText.trimStart());
  if (!match) return out;

  const leadingWhitespace = remainingText.length - remainingText.trimStart().length;
  const stripEnd = leadingWhitespace + match[0].length;

  for (const entry of combinedIndices) {
    if (entry.end <= stripEnd) {
      out[entry.idx].str = '';
    } else if (entry.start < stripEnd) {
      out[entry.idx].str = sanitizeXmlText(out[entry.idx].str).slice(stripEnd - entry.start);
      break;
    } else {
      break;
    }
  }

  return out.filter((f) => f.str.length > 0);
}

/**
 * Converts a sequence of ordered document lines into flowing paragraphs with headings,
 * properly distinguished bullet & numbered lists, de-hyphenation, and inline run styles.
 */
export function groupLinesIntoParagraphs(
  lines: DocumentLine[],
  medianFontSize: number
): ReconstructedParagraph[] {
  const paragraphs: ReconstructedParagraph[] = [];
  let curRuns: ParagraphRunData[] = [];
  let curHeading: HeadingLevelKey | undefined;
  let curListType: 'bullet' | 'numbered' | undefined;
  let curListMarker: string | undefined;
  let lastLineBottom: number | null = null;
  let lastLineText = '';
  let lastAvgFontSize = medianFontSize;

  const appendRun = (run: ParagraphRunData) => {
    const cleanText = sanitizeXmlText(run.text);
    if (!cleanText) return;
    const prev = curRuns[curRuns.length - 1];
    if (
      prev &&
      prev.bold === run.bold &&
      prev.italic === run.italic &&
      prev.isMono === run.isMono &&
      prev.fontSize === run.fontSize &&
      prev.linkUrl === run.linkUrl
    ) {
      prev.text += cleanText;
    } else {
      curRuns.push({ ...run, text: cleanText });
    }
  };

  const flush = () => {
    // Trim leading/trailing whitespace on paragraph boundary
    while (curRuns.length > 0 && curRuns[0].text.trim().length === 0) {
      curRuns.shift();
    }
    if (curRuns.length > 0) {
      curRuns[0].text = curRuns[0].text.replace(/^\s+/, '');
    }
    while (curRuns.length > 0 && curRuns[curRuns.length - 1].text.trim().length === 0) {
      curRuns.pop();
    }
    if (curRuns.length > 0) {
      curRuns[curRuns.length - 1].text = curRuns[curRuns.length - 1].text.replace(/\s+$/, '');
    }

    if (curRuns.length > 0) {
      paragraphs.push({
        runs: curRuns,
        heading: curHeading,
        listType: curListType,
        listMarker: curListMarker,
      });
    }
    curRuns = [];
    curHeading = undefined;
    curListType = undefined;
    curListMarker = undefined;
    lastLineBottom = null;
    lastLineText = '';
  };

  for (const line of lines) {
    const lineText = sanitizeXmlText(line.text).trim();
    if (!lineText) continue;

    const validFrags = line.fragments.filter((f) => sanitizeXmlText(f.str).length > 0);
    if (validFrags.length === 0) continue;

    const avgFontSize =
      validFrags.reduce((acc, f) => acc + (Number.isFinite(f.fontSize) && f.fontSize > 0 ? f.fontSize : medianFontSize), 0) /
      validFrags.length;

    const mostlyBold = validFrags.filter((f) => f.bold).length >= Math.ceil(validFrags.length * 0.6);
    const listInfo = detectListItem(lineText);
    const heading = listInfo ? undefined : classifyHeadingLevel(avgFontSize, medianFontSize, mostlyBold, lineText.length);

    const verticalGap = lastLineBottom !== null ? line.top - lastLineBottom : 0;
    const isLargeGap = lastLineBottom !== null && verticalGap > Math.max(lastAvgFontSize, avgFontSize) * 1.15;
    const sameHeadingContinuation =
      heading !== undefined && curHeading === heading && lastLineBottom !== null && !isLargeGap;

    const startsNewBlock =
      lastLineBottom !== null &&
      (isLargeGap ||
        listInfo !== null ||
        (heading !== undefined && !sameHeadingContinuation) ||
        (curHeading !== undefined && heading === undefined));

    if (startsNewBlock) {
      flush();
    }

    // Add spacing or de-hyphenate when continuing the current paragraph
    if (curRuns.length > 0) {
      if (shouldDehyphenate(lastLineText, lineText)) {
        // Remove the trailing hyphen from the previous run
        for (let r = curRuns.length - 1; r >= 0; r--) {
          if (curRuns[r].text.trimEnd().endsWith('-')) {
            const trimmedEnd = curRuns[r].text.trimEnd();
            curRuns[r].text = trimmedEnd.slice(0, -1);
            break;
          }
        }
      } else {
        appendRun({
          text: ' ',
          bold: false,
          italic: false,
          isMono: false,
          fontSize: curRuns[curRuns.length - 1].fontSize,
        });
      }
    }

    if (curRuns.length === 0) {
      curHeading = heading;
      if (listInfo) {
        curListType = listInfo.type;
        curListMarker = listInfo.marker;
      }
    }

    let lineFrags = validFrags;
    if (listInfo?.type === 'bullet') {
      lineFrags = stripLeadingMarkerFromFragments(validFrags, /^(?:[•◦▪▫●○■□‣⁃\u2022\u25E6\u25AA\u25AB\u25CF\u25CB]|\*|-)\s+/);
    } else if (listInfo?.type === 'numbered') {
      lineFrags = stripLeadingMarkerFromFragments(validFrags, /^(?:\d{1,3}|[a-zA-Z]|[ivxIVX]{1,4})[.)]\s+/);
    }

    let prevFrag: RawFragment | null = null;
    for (const frag of lineFrags) {
      const cleanStr = sanitizeXmlText(frag.str);
      if (!cleanStr) continue;
      if (prevFrag && shouldInsertSpaceBetween(prevFrag, { ...frag, str: cleanStr })) {
        appendRun({
          text: ' ',
          bold: false,
          italic: false,
          isMono: false,
          fontSize: frag.fontSize || medianFontSize,
          linkUrl: prevFrag.linkUrl && prevFrag.linkUrl === frag.linkUrl ? frag.linkUrl : undefined,
        });
      }
      appendRun({
        text: cleanStr,
        bold: frag.bold,
        italic: frag.italic,
        isMono: frag.isMono,
        fontSize: frag.fontSize || medianFontSize,
        linkUrl: frag.linkUrl,
      });
      prevFrag = { ...frag, str: cleanStr };
    }

    lastLineBottom = line.bottom;
    lastLineText = lineText;
    lastAvgFontSize = avgFontSize;
  }

  flush();
  return paragraphs;
}

/**
 * CRC-32 checksum for PNG chunk encoding.
 */
export function crc32(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    let byte = buf[i];
    for (let j = 0; j < 8; j++) {
      const bit = (crc ^ byte) & 1;
      crc = (crc >>> 1) ^ (bit ? 0xedb88320 : 0);
      byte >>>= 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Builds a spec-compliant PNG file from a valid zlib-compressed PNG scanline buffer
 * (each row MUST start with a PNG filter byte).
 */
export function buildPngFromZlibScanlines(
  width: number,
  height: number,
  zlibScanlines: Uint8Array,
  colorType: 0 | 2 | 6 = 2
): Uint8Array {
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  ihdr[0] = (width >>> 24) & 0xff;
  ihdr[1] = (width >>> 16) & 0xff;
  ihdr[2] = (width >>> 8) & 0xff;
  ihdr[3] = width & 0xff;
  ihdr[4] = (height >>> 24) & 0xff;
  ihdr[5] = (height >>> 16) & 0xff;
  ihdr[6] = (height >>> 8) & 0xff;
  ihdr[7] = height & 0xff;
  ihdr[8] = 8; // bit depth
  ihdr[9] = colorType; // 0 = grayscale, 2 = RGB, 6 = RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const makeChunk = (type: string, data: Uint8Array): Uint8Array => {
    const chunk = new Uint8Array(12 + data.length);
    const len = data.length;
    chunk[0] = (len >>> 24) & 0xff;
    chunk[1] = (len >>> 16) & 0xff;
    chunk[2] = (len >>> 8) & 0xff;
    chunk[3] = len & 0xff;
    for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
    chunk.set(data, 8);
    const crc = crc32(chunk.subarray(4, 8 + len));
    const off = 8 + len;
    chunk[off] = (crc >>> 24) & 0xff;
    chunk[off + 1] = (crc >>> 16) & 0xff;
    chunk[off + 2] = (crc >>> 8) & 0xff;
    chunk[off + 3] = crc & 0xff;
    return chunk;
  };

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', zlibScanlines);
  const iendChunk = makeChunk('IEND', new Uint8Array(0));

  const out = new Uint8Array(signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let offset = 0;
  out.set(signature, offset);
  offset += signature.length;
  out.set(ihdrChunk, offset);
  offset += ihdrChunk.length;
  out.set(idatChunk, offset);
  offset += idatChunk.length;
  out.set(iendChunk, offset);
  return out;
}

/**
 * Checks whether raw bytes start with a JPEG SOI marker (0xFF 0xD8).
 */
export function isValidJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/**
 * Scales image dimensions proportionally to fit within maxWidth x maxHeight
 * without ever squashing aspect ratio or returning invalid/zero sizes.
 */
export function computeImageDisplaySize(
  width: number,
  height: number,
  maxWidth: number = 468,
  maxHeight: number = 580
): { width: number; height: number } | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }
  const naturalW = width * 0.75;
  const naturalH = height * 0.75;
  const scale = Math.min(1, maxWidth / naturalW, maxHeight / naturalH);
  const displayW = Math.max(1, Math.round(naturalW * scale));
  const displayH = Math.max(1, Math.round(naturalH * scale));
  return { width: displayW, height: displayH };
}

/**
 * Maps low-level PDF.js / worker errors to clear, human-friendly messages.
 */
export function formatPDFToWordError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const name = err instanceof Error ? err.name : '';
  const lower = raw.toLowerCase();

  if (
    name === 'PasswordException' ||
    lower.includes('password') ||
    lower.includes('encrypted')
  ) {
    return 'This PDF is password-protected. Unlock it first using the Unlock PDF tool, then convert it to Word.';
  }
  if (lower.includes('invalid pdf') || name === 'InvalidPDFException') {
    return 'This file does not appear to be a valid or readable PDF document. Re-export it and try again.';
  }
  if (lower.includes('no pages')) {
    return 'This PDF document contains no pages to convert.';
  }
  if (lower.includes('cancel') || lower.includes('abort')) {
    return 'Conversion was cancelled.';
  }
  return raw || 'Failed to extract text and build the Word (.docx) document.';
}

/**
 * Converts a PDF file into an editable Microsoft Word (.docx) document 100% client-side.
 * Reconstructs layout structures: paragraphs, headings, bulleted/numbered lists,
 * multi-column reading order, aligned data tables, hyperlinks, valid embedded images,
 * and page breaks.
 */
export async function convertPDFToWord(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array,
  options: PDFToWordOptions = {}
): Promise<PDFToWordResult> {
  let worker: Worker | null = null;
  let isTerminated = false;
  let settled = false;
  let cancelled = false;
  let rejectFn: ((err: Error) => void) | null = null;

  const cleanup = () => {
    if (worker && !isTerminated) {
      isTerminated = true;
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
      worker = null;
    }
    if (options.signal) {
      options.signal.removeEventListener('abort', handleAbort);
    }
  };

  const cancel = () => {
    if (settled) return;
    cancelled = true;
    settled = true;
    cleanup();
    rejectFn?.(new Error('Conversion was cancelled by user.'));
  };

  const handleAbort = () => cancel();

  // Register cancellation hooks synchronously before any await
  if (options.onCancel) {
    options.onCancel(cancel);
  }
  if (options.signal) {
    if (options.signal.aborted) {
      throw new Error('Conversion was cancelled by user.');
    }
    options.signal.addEventListener('abort', handleAbort, { once: true });
  }

  let bytes: Uint8Array;
  try {
    bytes = await readFileBytes(fileOrData);
  } catch (err) {
    cleanup();
    throw new Error(formatPDFToWordError(err), { cause: err });
  }

  if (cancelled) {
    cleanup();
    throw new Error('Conversion was cancelled by user.');
  }

  if (bytes.length === 0) {
    cleanup();
    throw new Error('The selected PDF file is empty (0 bytes).');
  }

  return new Promise((resolve, reject) => {
    rejectFn = reject;

    try {
      worker = new Worker(new URL('../../workers/pdfToWord.worker.ts', import.meta.url), {
        type: 'module',
      });

      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2);

      worker.onmessage = (e: MessageEvent) => {
        if (settled) return;
        const data = e.data;
        if (!data || (data.id && data.id !== id)) return;

        if (data.type === 'progress') {
          if (options.onProgress) {
            options.onProgress(data.current, data.total, data.percent, data.statusText);
          }
        } else if (data.type === 'success') {
          settled = true;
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
          settled = true;
          cleanup();
          reject(new Error(formatPDFToWordError(new Error(data.error))));
        }
      };

      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(formatPDFToWordError(new Error(err.message || 'Worker thread error during conversion.'))));
      };

      worker.onmessageerror = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('Failed to transfer converted document data from the worker thread.'));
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
    } catch (err) {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(formatPDFToWordError(err)));
    }
  });
}
