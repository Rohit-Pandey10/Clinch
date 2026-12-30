import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import {
  stripUtf8Bom,
  detectSpreadsheetFormat,
  columnIndexToLetter,
  columnLetterToIndex,
  parseRangeRef,
  parseExcelColor,
  hasSolidFill,
  relativeLuminance,
  formatCellValue,
  friendlySpreadsheetError,
  parseSpreadsheetWorkbook,
  parseSpreadsheetSheets,
  getPageDimensions,
  resolveSheetOrientation,
  estimateColumnWidths,
  paginateColumns,
  segmentUnicodeRuns,
  stripUnsupportedEmoji,
  wrapTextLines,
  sanitizePdfFilename,
} from './excel';

describe('Excel to PDF helpers', () => {
  describe('stripUtf8Bom', () => {
    it('removes a leading UTF-8 BOM without altering content', () => {
      expect(stripUtf8Bom('\uFEFFName,Amount\nAlice,10')).toBe('Name,Amount\nAlice,10');
      expect(stripUtf8Bom('Name,Amount')).toBe('Name,Amount');
      expect(stripUtf8Bom('')).toBe('');
    });
  });

  describe('detectSpreadsheetFormat', () => {
    it('detects ZIP (.xlsx), OLE2 (.xls), and CSV buffers', () => {
      expect(detectSpreadsheetFormat(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00]))).toBe('xlsx');
      expect(
        detectSpreadsheetFormat(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))
      ).toBe('xls');
      expect(detectSpreadsheetFormat(new TextEncoder().encode('a,b,c\n1,2,3'))).toBe('csv');
      // Short/partial PK or OLE2 bytes must not misclassify as binary workbook
      expect(detectSpreadsheetFormat(new Uint8Array([0x50, 0x4b]))).toBe('csv');
      expect(detectSpreadsheetFormat(new Uint8Array([0xd0, 0xcf, 0x00]))).toBe('csv');
    });
  });

  describe('column label conversion & range parsing', () => {
    it('converts column indexes beyond Z cleanly', () => {
      expect(columnIndexToLetter(0)).toBe('A');
      expect(columnIndexToLetter(25)).toBe('Z');
      expect(columnIndexToLetter(26)).toBe('AA');
      expect(columnIndexToLetter(27)).toBe('AB');
      expect(columnIndexToLetter(51)).toBe('AZ');
      expect(columnIndexToLetter(52)).toBe('BA');
      expect(columnIndexToLetter(701)).toBe('ZZ');
      expect(columnIndexToLetter(702)).toBe('AAA');
    });

    it('converts column letters back to 1-based indexes', () => {
      expect(columnLetterToIndex('A')).toBe(1);
      expect(columnLetterToIndex('z')).toBe(26);
      expect(columnLetterToIndex('AA')).toBe(27);
      expect(columnLetterToIndex('AAA')).toBe(703);
      expect(columnLetterToIndex('123')).toBe(-1);
    });

    it('parses anchored, lowercase, single-cell, and wide range refs', () => {
      expect(parseRangeRef('A1:C5')).toEqual({ sR: 1, sC: 1, eR: 5, eC: 3 });
      expect(parseRangeRef('$AA$2:$AC$10')).toEqual({ sR: 2, sC: 27, eR: 10, eC: 29 });
      expect(parseRangeRef('b3')).toEqual({ sR: 3, sC: 2, eR: 3, eC: 2 });
      expect(parseRangeRef('C5:A1')).toEqual({ sR: 1, sC: 1, eR: 5, eC: 3 });
      expect(parseRangeRef('bad-ref')).toBeNull();
    });
  });

  describe('parseExcelColor & hasSolidFill', () => {
    it('parses 6-hex, 3-hex, and opaque 8-hex ARGB colors', () => {
      const red = parseExcelColor({ argb: 'FFFF0000' });
      expect(red).toEqual({ r: 1, g: 0, b: 0 });
      expect(parseExcelColor('#00ff00')).toEqual({ r: 0, g: 1, b: 0 });
      expect(parseExcelColor('#fff')).toEqual({ r: 1, g: 1, b: 1 });
    });

    it('treats fully transparent ARGB (00xxxxxx) as null', () => {
      expect(parseExcelColor({ argb: '00000000' })).toBeNull();
      expect(parseExcelColor({ argb: '00FFFFFF' })).toBeNull();
    });

    it('ignores pattern "none" fills even if fgColor is set', () => {
      expect(
        hasSolidFill({ type: 'pattern', pattern: 'none', fgColor: { argb: 'FF000000' } })
      ).toBeNull();
      expect(
        hasSolidFill({ type: 'pattern', pattern: 'solid', fgColor: { argb: '00000000' } })
      ).toBeNull();
      expect(
        hasSolidFill({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF181715' } })
      ).not.toBeNull();
    });

    it('computes relative luminance accurately for contrast decisions', () => {
      expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBeCloseTo(0, 4);
      expect(relativeLuminance({ r: 1, g: 1, b: 1 })).toBeCloseTo(1, 4);
      expect(relativeLuminance({ r: 0.1, g: 0.1, b: 0.1 })).toBeLessThan(0.35);
    });
  });

  describe('formatCellValue', () => {
    it('handles null, undefined, empty, and booleans', () => {
      expect(formatCellValue(null)).toBe('');
      expect(formatCellValue(undefined)).toBe('');
      expect(formatCellValue('')).toBe('');
      expect(formatCellValue(true)).toBe('TRUE');
      expect(formatCellValue(false)).toBe('FALSE');
    });

    it('formats rich text, hyperlinks, error objects, and formula cached values', () => {
      expect(formatCellValue({ richText: [{ text: 'Hello ' }, { text: 'World' }] })).toBe('Hello World');
      expect(formatCellValue({ text: 'Open Site', hyperlink: 'https://example.com' })).toBe('Open Site');
      expect(formatCellValue({ error: '#DIV/0!' })).toBe('#DIV/0!');
      expect(formatCellValue({ formula: 'SUM(A1:A5)', result: 1250 }, '$#,##0.00')).toBe('$1,250.00');
      expect(formatCellValue({ sharedFormula: 'B1', result: 42 })).toBe('42');
      expect(formatCellValue({ formula: 'NOW()' })).toBe('');
      expect(formatCellValue({ formula: '1/0', result: { error: '#DIV/0!' } })).toBe('#DIV/0!');
    });

    it('formats dates using UTC to avoid timezone off-by-one shifts', () => {
      const utcMidnight = new Date('2026-01-15T00:00:00.000Z');
      expect(formatCellValue(utcMidnight)).toBe('2026-01-15');
      expect(formatCellValue(utcMidnight, 'mm/dd/yyyy')).toBe('01/15/2026');
      expect(formatCellValue(utcMidnight, 'dd/mm/yyyy')).toBe('15/01/2026');
      expect(formatCellValue(utcMidnight, 'mmm dd, yyyy')).toBe('Jan 15, 2026');
    });

    it('formats currencies, percentages, negatives, and sectioned number formats', () => {
      expect(formatCellValue(1234.5, '$#,##0.00')).toBe('$1,234.50');
      expect(formatCellValue(-1234.5, '$#,##0.00;[Red]($#,##0.00);"-"')).toBe('($1,234.50)');
      expect(formatCellValue(0, '$#,##0.00;[Red]($#,##0.00);"-"')).toBe('-');
      expect(formatCellValue(0.256, '0.0%')).toBe('25.6%');
      expect(formatCellValue(99, '€#,##0')).toBe('€99');
      expect(formatCellValue(150000, '₹#,##0')).toBe('₹150,000');
      expect(formatCellValue(1000)).toBe('1,000');
      expect(formatCellValue(3.14159)).toBe('3.14159');
      expect(formatCellValue(NaN)).toBe('');
    });
  });

  describe('column widths, pagination, and orientation', () => {
    it('returns accurate A4 and Letter page dimensions', () => {
      expect(getPageDimensions('A4', false)).toEqual({ width: 595.28, height: 841.89 });
      expect(getPageDimensions('A4', true)).toEqual({ width: 841.89, height: 595.28 });
      expect(getPageDimensions('Letter', false)).toEqual({ width: 612, height: 792 });
      expect(getPageDimensions('Letter', true)).toEqual({ width: 792, height: 612 });
    });

    it('picks landscape automatically for wide tables and respects explicit choices', () => {
      expect(resolveSheetOrientation('auto', undefined, 4, 300)).toBe(false);
      expect(resolveSheetOrientation('auto', undefined, 9, 400)).toBe(true);
      expect(resolveSheetOrientation('auto', undefined, 5, 700)).toBe(true);
      expect(resolveSheetOrientation('auto', 'landscape', 3, 200)).toBe(true);
      expect(resolveSheetOrientation('portrait', 'landscape', 15, 1200)).toBe(false);
      expect(resolveSheetOrientation('landscape', 'portrait', 2, 100)).toBe(true);
    });

    it('scales columns proportionally in fit mode and reduces scaleFactor', () => {
      const result = estimateColumnWidths([200, 200, 200, 200], 400, 'fit');
      const total = result.colWidths.reduce((a, b) => a + b, 0);
      expect(total).toBeCloseTo(400, 2);
      expect(result.scaleFactor).toBeCloseTo(0.55, 2); // floored at 0.55
    });

    it('splits wide columns into multiple horizontal bands in split mode', () => {
      const bands = paginateColumns([1, 2, 3, 4, 5], [150, 150, 150, 150, 150], 350, 'split');
      expect(bands.length).toBe(3);
      expect(bands[0].cols).toEqual([1, 2]);
      expect(bands[1].cols).toEqual([3, 4]);
      expect(bands[2].cols).toEqual([5]);
    });

    it('clamps an oversized single column in split mode without dropping it', () => {
      const bands = paginateColumns([1, 2], [500, 120], 300, 'split');
      expect(bands.length).toBe(2);
      expect(bands[0].widths[0]).toBeLessThanOrEqual(300);
    });
  });

  describe('wrapTextLines & Unicode segmentation', () => {
    const monoMeasure = (t: string) => t.length * 6;

    it('respects explicit line breaks and wraps long words cleanly', () => {
      expect(wrapTextLines('Line 1\r\nLine 2', 200, monoMeasure)).toEqual(['Line 1', 'Line 2']);
      const broken = wrapTextLines('ABCDEFGHIJKLMNOPQRST', 36, monoMeasure);
      expect(broken.length).toBeGreaterThan(1);
      for (const line of broken) {
        expect(monoMeasure(line)).toBeLessThanOrEqual(36);
      }
    });

    it('caps lines with an ellipsis when maxLines is reached', () => {
      const lines = wrapTextLines('one two three four five six seven eight', 48, monoMeasure, 2);
      expect(lines.length).toBe(2);
      expect(lines[1].endsWith('…')).toBe(true);
    });

    it('strips unsupported emoji and segments Devanagari, Arabic, and CJK runs', () => {
      expect(stripUnsupportedEmoji('Sales 🚀 Q1 ✅')).toBe('Sales  Q1 ');
      const runs = segmentUnicodeRuns('Hi नमस्ते مرحبا 你好');
      const scripts = runs.map((r) => r.script);
      expect(scripts).toContain('latin');
      expect(scripts).toContain('devanagari');
      expect(scripts).toContain('arabic');
      expect(scripts).toContain('cjk');
      expect(runs.find((r) => r.script === 'arabic')?.isRtl).toBe(true);
    });
  });

  describe('CSV parsing & sheet inspection', () => {
    it('parses CSV with UTF-8 BOM, quoted commas, and quoted newlines', async () => {
      const csv = '\uFEFFName,Notes,Total\n"Acme, Inc.","Line one\nLine two",42.5\nBeta,"Simple",10\n';
      const bytes = new TextEncoder().encode(csv);

      const wb = parseSpreadsheetWorkbook(bytes);
      expect(wb.SheetNames.length).toBe(1);

      const sheets = await parseSpreadsheetSheets(bytes);
      expect(sheets[0].rowCount).toBe(3);
      expect(sheets[0].colCount).toBe(3);
      expect(sheets[0].isEmpty).toBe(false);
      expect(sheets[0].suggestedOrientation).toBe('portrait');

      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }) as string[][];
      expect(rows[0][0]).toBe('Name'); // BOM stripped!
      expect(rows[1][0]).toBe('Acme, Inc.');
      expect(rows[1][1]).toContain('Line one');
    });

    it('throws helpful error on empty file or whitespace-only CSV', async () => {
      expect(() => parseSpreadsheetWorkbook(new Uint8Array(0))).toThrow(/empty/i);
      await expect(parseSpreadsheetSheets(new TextEncoder().encode('   \n  '))).rejects.toThrow(/empty/i);
    });

    it('trims trailing empty columns and auto-suggests landscape for wide workbooks', async () => {
      const wb = XLSX.utils.book_new();
      const data = [
        ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', '', ''],
        [1, 2, 3, 4, 5, 6, 7, 8, '', ''],
      ];
      const ws = XLSX.utils.aoa_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'WideData');
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

      const sheets = await parseSpreadsheetSheets(new Uint8Array(out));
      expect(sheets[0].name).toBe('WideData');
      expect(sheets[0].rowCount).toBe(2);
      expect(sheets[0].colCount).toBe(8);
      expect(sheets[0].suggestedOrientation).toBe('landscape');
    });
  });

  describe('error formatting & filename sanitization', () => {
    it('maps password and corruption errors to helpful guidance', () => {
      expect(friendlySpreadsheetError(new Error('File is password-protected'))).toContain('Remove the password');
      expect(friendlySpreadsheetError(new Error('End of central directory not found'))).toContain('corrupted');
    });

    it('sanitizes output PDF filenames cleanly', () => {
      expect(sanitizePdfFilename('Q4-Report.xlsx')).toBe('Q4-Report.pdf');
      expect(sanitizePdfFilename('budget.2026.csv')).toBe('budget.2026.pdf');
      expect(sanitizePdfFilename('')).toBe('spreadsheet.pdf');
    });
  });
});
