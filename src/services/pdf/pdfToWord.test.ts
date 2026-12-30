import { describe, it, expect } from 'vitest';
import {
  sanitizeXmlText,
  isValidHyperlinkUrl,
  detectFontStyle,
  clampHalfPoints,
  buildDocxFilename,
  joinFragmentsText,
  groupFragmentsIntoLines,
  filterRunningHeadersAndFooters,
  splitLineIntoSegments,
  alignTableRows,
  orderTwoColumnLines,
  segmentLinesIntoBlocks,
  classifyHeadingLevel,
  detectListItem,
  shouldDehyphenate,
  groupLinesIntoParagraphs,
  crc32,
  buildPngFromZlibScanlines,
  isValidJpeg,
  computeImageDisplaySize,
  formatPDFToWordError,
  convertPDFToWord,
  type RawFragment,
} from './pdfToWord';

function makeFrag(
  str: string,
  x: number,
  top: number,
  overrides: Partial<RawFragment> = {}
): RawFragment {
  const fontSize = overrides.fontSize ?? 11;
  const width = overrides.width ?? str.length * fontSize * 0.5;
  const height = overrides.height ?? fontSize;
  return {
    str,
    x,
    y: top + height,
    top,
    bottom: top + height,
    width,
    height,
    fontSize,
    fontName: overrides.fontName ?? 'g_d0_f1',
    bold: overrides.bold ?? false,
    italic: overrides.italic ?? false,
    isMono: overrides.isMono ?? false,
    linkUrl: overrides.linkUrl,
  };
}

describe('pdfToWord pure reconstruction helpers', () => {
  describe('sanitizeXmlText', () => {
    it('strips illegal XML 1.0 control characters and keeps valid whitespace', () => {
      expect(sanitizeXmlText('Hello\x00\x08\x0B\x0C\x1F\x7F\tWorld\n!')).toBe('Hello\tWorld\n!');
    });

    it('drops lone UTF-16 surrogates while preserving valid emoji pairs', () => {
      const loneHigh = String.fromCharCode(0xd83d);
      const loneLow = String.fromCharCode(0xde00);
      expect(sanitizeXmlText(`a${loneHigh}b${loneLow}c👍`)).toBe('abc👍');
    });

    it('normalizes PDF ligatures, non-breaking spaces, and soft hyphens', () => {
      expect(sanitizeXmlText('o\uFB03ce\u00A0pro\u00ADfile\u00A0\uFB01le')).toBe('office profile file');
    });
  });

  describe('isValidHyperlinkUrl', () => {
    it('accepts http, https, and mailto URLs', () => {
      expect(isValidHyperlinkUrl('https://example.com/path?a=1')).toBe('https://example.com/path?a=1');
      expect(isValidHyperlinkUrl('http://example.org')).toBe('http://example.org/');
      expect(isValidHyperlinkUrl('mailto:team@example.com')).toBe('mailto:team@example.com');
    });

    it('rejects javascript, data, and malformed URLs', () => {
      expect(isValidHyperlinkUrl('javascript:alert(1)')).toBeUndefined();
      expect(isValidHyperlinkUrl('data:text/html,hi')).toBeUndefined();
      expect(isValidHyperlinkUrl('not a url')).toBeUndefined();
      expect(isValidHyperlinkUrl(undefined)).toBeUndefined();
    });
  });

  describe('detectFontStyle', () => {
    it('does NOT falsely mark PDF.js internal font IDs like g_d0_f1 or b0 as bold', () => {
      expect(detectFontStyle('g_d0_f1')).toEqual({ bold: false, italic: false, isMono: false });
      expect(detectFontStyle('g_d1_f2', { name: 'TimesRoman' })).toEqual({
        bold: false,
        italic: false,
        isMono: false,
      });
      expect(detectFontStyle('b0')).toEqual({ bold: false, italic: false, isMono: false });
    });

    it('detects bold, italic, and monospace accurately from font names and flags', () => {
      expect(detectFontStyle('g_d0_f1', { name: 'Helvetica-Bold' }).bold).toBe(true);
      expect(detectFontStyle('g_d0_f2', { name: 'Georgia-Italic' }).italic).toBe(true);
      expect(detectFontStyle('g_d0_f3', { name: 'CourierNewPSMT' }).isMono).toBe(true);
      expect(detectFontStyle('g_d0_f4', { bold: true, italic: true })).toEqual({
        bold: true,
        italic: true,
        isMono: false,
      });
    });
  });

  describe('clampHalfPoints & buildDocxFilename', () => {
    it('clamps invalid, tiny, and huge font sizes safely', () => {
      expect(clampHalfPoints(0, 11)).toBe(22);
      expect(clampHalfPoints(NaN, 12)).toBe(24);
      expect(clampHalfPoints(2)).toBe(12);
      expect(clampHalfPoints(120)).toBe(144);
      expect(clampHalfPoints(11.5)).toBe(23);
    });

    it('handles uppercase extensions, extra dots, and empty filenames', () => {
      expect(buildDocxFilename('Report.2026.PDF')).toBe('Report.2026.docx');
      expect(buildDocxFilename('notes')).toBe('notes.docx');
      expect(buildDocxFilename('   ')).toBe('document.docx');
    });
  });

  describe('joinFragmentsText & groupFragmentsIntoLines', () => {
    it('keeps kerning splits together while inserting spaces on word gaps', () => {
      const frags = [
        makeFrag('Hel', 50, 100, { width: 16 }),
        makeFrag('lo', 66.2, 100, { width: 10 }),
        makeFrag('world', 82, 100, { width: 28 }),
        makeFrag('!', 110.5, 100, { width: 4 }),
      ];
      expect(joinFragmentsText(frags)).toBe('Hello world!');
    });

    it('groups close-baseline fragments into sorted lines', () => {
      const lines = groupFragmentsIntoLines([
        makeFrag('world', 90, 101),
        makeFrag('Second', 50, 120),
        makeFrag('Hello', 50, 100, { width: 28 }),
      ]);
      expect(lines).toHaveLength(2);
      expect(lines[0].text).toBe('Hello world');
      expect(lines[1].text).toBe('Second');
    });
  });

  describe('filterRunningHeadersAndFooters', () => {
    it('preserves all-caps headings and titles on single-page documents', () => {
      const pageLines = groupFragmentsIntoLines([
        makeFrag('INVOICE', 50, 20),
        makeFrag('One-page summary', 50, 760),
      ]);
      const filtered = filterRunningHeadersAndFooters([{ pageHeight: 792, lines: pageLines }]);
      expect(filtered[0].map((l) => l.text)).toEqual(['INVOICE', 'One-page summary']);
    });

    it('removes repeating headers and page numbers across multi-page documents', () => {
      const p1 = groupFragmentsIntoLines([
        makeFrag('ACME Annual Report', 50, 20),
        makeFrag('Chapter 1 Introduction', 50, 120),
        makeFrag('Page 1 of 2', 260, 760),
      ]);
      const p2 = groupFragmentsIntoLines([
        makeFrag('ACME Annual Report', 50, 20),
        makeFrag('Chapter 2 Financials', 50, 120),
        makeFrag('Page 2 of 2', 260, 760),
      ]);

      const filtered = filterRunningHeadersAndFooters([
        { pageHeight: 792, lines: p1 },
        { pageHeight: 792, lines: p2 },
      ]);
      expect(filtered[0].map((l) => l.text)).toEqual(['Chapter 1 Introduction']);
      expect(filtered[1].map((l) => l.text)).toEqual(['Chapter 2 Financials']);
    });
  });

  describe('tables & multi-column detection', () => {
    it('does NOT turn inline bold words inside normal prose into fake tables', () => {
      const lines = groupFragmentsIntoLines([
        makeFrag('This is', 50, 100, { width: 35 }),
        makeFrag('bold', 89, 100, { width: 22, bold: true }),
        makeFrag('text in a line.', 115, 100, { width: 70 }),
        makeFrag('And another', 50, 118, { width: 58 }),
        makeFrag('italic', 112, 118, { width: 28, italic: true }),
        makeFrag('sentence here.', 144, 118, { width: 68 }),
      ]);
      expect(splitLineIntoSegments(lines[0])).toHaveLength(1);
      const blocks = segmentLinesIntoBlocks(lines, {
        detectTables: true,
        detectColumns: true,
        pageWidth: 612,
      });
      expect(blocks).toHaveLength(1);
      expect(blocks[0].type).toBe('lines');
    });

    it('detects aligned tables and aligns sparse rows into the correct column', () => {
      const lines = groupFragmentsIntoLines([
        makeFrag('Item', 50, 100, { width: 30, bold: true }),
        makeFrag('Qty', 220, 100, { width: 25, bold: true }),
        makeFrag('Price', 380, 100, { width: 35, bold: true }),
        makeFrag('Paper', 50, 120, { width: 32 }),
        makeFrag('10', 220, 120, { width: 15 }),
        makeFrag('$20', 380, 120, { width: 22 }),
        makeFrag('Total', 50, 140, { width: 30, bold: true }),
        makeFrag('$20', 380, 140, { width: 22, bold: true }),
      ]);

      const blocks = segmentLinesIntoBlocks(lines, {
        detectTables: true,
        detectColumns: true,
        pageWidth: 612,
      });
      expect(blocks).toHaveLength(1);
      expect(blocks[0].type).toBe('table');
      if (blocks[0].type === 'table') {
        expect(blocks[0].columnCount).toBe(3);
        // Sparse third row should have Total in col 0, empty col 1, $20 in col 2
        expect(blocks[0].alignedRows[2][0][0].str).toBe('Total');
        expect(blocks[0].alignedRows[2][1]).toHaveLength(0);
        expect(blocks[0].alignedRows[2][2][0].str).toBe('$20');
      }

      // Disabled toggle must skip table detection
      const disabledBlocks = segmentLinesIntoBlocks(lines, {
        detectTables: false,
        detectColumns: false,
        pageWidth: 612,
      });
      expect(disabledBlocks).toHaveLength(1);
      expect(disabledBlocks[0].type).toBe('lines');
    });

    it('detects two-column prose and orders left column before right column without creating a table', () => {
      const lines = groupFragmentsIntoLines([
        makeFrag('Main Full Width Title Header Spanning Both Columns', 50, 60, { width: 480 }),
        makeFrag('Left column first line with enough prose text', 50, 100, { width: 220 }),
        makeFrag('Right column first line with enough prose text', 330, 100, { width: 220 }),
        makeFrag('Left column second line continues the thought', 50, 118, { width: 220 }),
        makeFrag('Right column second line continues the thought', 330, 118, { width: 220 }),
        makeFrag('Left column third line finishes paragraph one', 50, 136, { width: 220 }),
        makeFrag('Right column third line finishes paragraph two', 330, 136, { width: 220 }),
      ]);

      const colResult = orderTwoColumnLines(lines, 612);
      expect(colResult.isTwoColumn).toBe(true);
      expect(colResult.orderedLines[0].text).toContain('Main Full Width');
      expect(colResult.orderedLines[1].text).toContain('Left column first');
      expect(colResult.orderedLines[3].text).toContain('Left column third');
      expect(colResult.orderedLines[4].text).toContain('Right column first');

      const blocks = segmentLinesIntoBlocks(lines, {
        detectTables: true,
        detectColumns: true,
        pageWidth: 612,
      });
      expect(blocks).toHaveLength(1);
      expect(blocks[0].type).toBe('lines');
    });

    it('alignTableRows keeps single-column tables valid and handles overlapping headers', () => {
      const aligned = alignTableRows([
        [[makeFrag('Name', 40, 100, { width: 30 })], [makeFrag('Role', 200, 100, { width: 30 })]],
        [[makeFrag('Ada Lovelace', 42, 120, { width: 70 })], [makeFrag('Engineer', 202, 120, { width: 50 })]],
      ]);
      expect(aligned.columnCount).toBe(2);
      expect(aligned.alignedRows).toHaveLength(2);
    });
  });

  describe('headings, lists, de-hyphenation, and paragraphs', () => {
    it('classifies headings relative to median font size and rejects long paragraphs', () => {
      expect(classifyHeadingLevel(22, 11, false, 20)).toBe('H1');
      expect(classifyHeadingLevel(15, 11, false, 20)).toBe('H2');
      expect(classifyHeadingLevel(13, 11, true, 20)).toBe('H3');
      expect(classifyHeadingLevel(13, 11, false, 20)).toBeUndefined();
      expect(classifyHeadingLevel(22, 11, true, 200)).toBeUndefined();
    });

    it('detects bullet and numbered lists while ignoring initials and decimals', () => {
      expect(detectListItem('• First bullet')).toEqual({
        type: 'bullet',
        marker: '•',
        content: 'First bullet',
      });
      expect(detectListItem('2. Second step')).toEqual({
        type: 'numbered',
        marker: '2.',
        content: 'Second step',
      });
      expect(detectListItem('2025. Annual review')).toBeNull();
      expect(detectListItem('J. Smith')).toBeNull();
      expect(detectListItem('— Hello there')).toBeNull();
    });

    it('de-hyphenates wrapped words without breaking spaced dashes', () => {
      expect(shouldDehyphenate('This docu-', 'mentation works.')).toBe(true);
      expect(shouldDehyphenate('Note -', 'important')).toBe(false);
      expect(shouldDehyphenate('Wait--', 'what')).toBe(false);
      expect(shouldDehyphenate('multi-', 'Line')).toBe(false);
    });

    it('merges wrapped lines, fixes missing space after period, and strips list markers', () => {
      const lines = groupFragmentsIntoLines([
        makeFrag('Introduction', 50, 50, { fontSize: 20, bold: true }),
        makeFrag('See Fig. 1.', 50, 90, { fontSize: 11 }),
        makeFrag('This infor-', 50, 104, { fontSize: 11 }),
        makeFrag('mation flows cleanly.', 50, 118, { fontSize: 11 }),
        makeFrag('• Alpha item', 50, 150, { fontSize: 11 }),
        makeFrag('1. First numbered step', 50, 175, { fontSize: 11 }),
      ]);

      const paras = groupLinesIntoParagraphs(lines, 11);
      expect(paras).toHaveLength(4);
      expect(paras[0].heading).toBe('H1');
      expect(paras[1].runs.map((r) => r.text).join('')).toBe('See Fig. 1. This information flows cleanly.');
      expect(paras[2].listType).toBe('bullet');
      expect(paras[2].runs.map((r) => r.text).join('')).toBe('Alpha item');
      expect(paras[3].listType).toBe('numbered');
      expect(paras[3].listMarker).toBe('1.');
      expect(paras[3].runs.map((r) => r.text).join('')).toBe('First numbered step');
    });
  });

  describe('image & PNG helpers', () => {
    it('computes CRC-32 and builds a valid PNG header and chunk sequence', () => {
      expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
      const png = buildPngFromZlibScanlines(2, 2, new Uint8Array([0x78, 0x9c, 0x03, 0x00, 0x00, 0x00, 0x00, 0x01]), 2);
      expect(Array.from(png.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      expect(new TextDecoder().decode(png.subarray(12, 16))).toBe('IHDR');
      expect(new TextDecoder().decode(png.subarray(png.length - 8, png.length - 4))).toBe('IEND');
    });

    it('validates JPEG SOI marker and scales dimensions proportionally', () => {
      expect(isValidJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]))).toBe(true);
      expect(isValidJpeg(new Uint8Array([0x00, 0x01, 0x02, 0x03]))).toBe(false);

      expect(computeImageDisplaySize(0, 100)).toBeNull();
      const tall = computeImageDisplaySize(1000, 4000, 468, 580);
      expect(tall).not.toBeNull();
      expect(tall!.height).toBe(580);
      expect(tall!.width).toBe(145);
    });
  });

  describe('error formatting & cancellation guards', () => {
    it('formats password, invalid PDF, and empty PDF errors clearly', () => {
      const pwErr = new Error('No password given');
      pwErr.name = 'PasswordException';
      expect(formatPDFToWordError(pwErr)).toMatch(/Unlock PDF/i);

      expect(formatPDFToWordError(new Error('Invalid PDF structure'))).toMatch(/valid or readable/i);
      expect(formatPDFToWordError(new Error('no pages'))).toMatch(/no pages/i);
    });

    it('rejects immediately on empty input or already-aborted AbortSignal', async () => {
      const controller = new AbortController();
      controller.abort();
      await expect(convertPDFToWord(new Uint8Array([1, 2, 3]), { signal: controller.signal })).rejects.toThrow(
        /cancelled/i
      );

      await expect(convertPDFToWord(new Uint8Array(0))).rejects.toThrow(/empty/i);
    });
  });
});
