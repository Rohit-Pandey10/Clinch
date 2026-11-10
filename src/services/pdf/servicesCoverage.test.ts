import { describe, it, expect, beforeEach } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { mergePDFs } from './merge';
import { extractPagesToSinglePDF, splitPDFToZip, parsePageRangeString, parseMultiRangeGroups } from './split';
import { rotatePDFPages } from './rotate';
import { readPDFMetadata, updatePDFMetadata } from './metadata';
import { cropPDFPages } from './crop';
import { getRecentToolIds, addRecentTool, clearRecentTools } from '../search/recentTools';

describe('Services Coverage Suite', () => {
  async function createTestPdf(pageCount: number = 3): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pageCount; i++) {
      const page = doc.addPage([400, 600]);
      page.drawText(`Page ${i + 1}`);
    }
    return await doc.save();
  }

  describe('split.ts: parsePageRangeString & extractPagesToSinglePDF', () => {
    it('parses valid comma-separated and hyphenated page ranges', () => {
      const pages = parsePageRangeString('1-3, 5, 7-8', 10);
      expect(pages).toEqual([1, 2, 3, 5, 7, 8]);
    });

    it('throws descriptive error on invalid or out of bounds ranges', () => {
      expect(() => parsePageRangeString('4-2', 5)).toThrow(/start <= end/i);
      expect(() => parsePageRangeString('abc', 5)).toThrow(/out of bounds/i);
    });

    it('parses multi-range groups for batch split operations', () => {
      const groups = parseMultiRangeGroups('1-2, 3-4', 5);
      expect(groups).toEqual([[1, 2], [3, 4]]);
    });

    it('extracts specific pages into a single merged PDF', async () => {
      const pdfBytes = await createTestPdf(5);
      const splitResult = await extractPagesToSinglePDF(pdfBytes, [1, 3]);

      const doc = await PDFDocument.load(splitResult);
      expect(doc.getPageCount()).toBe(2);
    });

    it('splits pages into a zip archive with individual PDFs', async () => {
      const pdfBytes = await createTestPdf(3);
      const zipBlob = await splitPDFToZip(pdfBytes, [[1], [2, 3]], 'test');
      expect(zipBlob.size).toBeGreaterThan(500);
    });
  });

  describe('merge.ts: mergePDFs', () => {
    it('merges multiple PDF buffers into a unified document', async () => {
      const pdf1 = await createTestPdf(2);
      const pdf2 = await createTestPdf(3);

      const merged = await mergePDFs([pdf1, pdf2]);
      const doc = await PDFDocument.load(merged);
      expect(doc.getPageCount()).toBe(5);
    });
  });

  describe('rotate.ts: rotatePDFPages', () => {
    it('applies rotation angles to selected pages via Map', async () => {
      const pdfBytes = await createTestPdf(2);
      const rotations = new Map<number, number>([[0, 90]]);
      const rotated = await rotatePDFPages(pdfBytes, rotations);

      const doc = await PDFDocument.load(rotated);
      const pages = doc.getPages();
      expect(pages[0].getRotation().angle).toBe(90);
      expect(pages[1].getRotation().angle).toBe(0);
    });

    it('applies uniform rotation to all pages when passed a single number', async () => {
      const pdfBytes = await createTestPdf(2);
      const rotated = await rotatePDFPages(pdfBytes, 180);

      const doc = await PDFDocument.load(rotated);
      const pages = doc.getPages();
      expect(pages[0].getRotation().angle).toBe(180);
      expect(pages[1].getRotation().angle).toBe(180);
    });
  });

  describe('metadata.ts: readPDFMetadata & updatePDFMetadata', () => {
    it('writes and reads back document title, author, subject, and keywords', async () => {
      const pdfBytes = await createTestPdf(1);
      const updatedBytes = await updatePDFMetadata(pdfBytes, {
        title: 'Quarterly Financials',
        author: 'Finance Team',
        subject: 'Confidential Audit',
        keywords: ['finance, audit, 2026'],
        creator: 'PaperForge',
        producer: 'PaperForge PDF Engine'
      });

      const meta = await readPDFMetadata(updatedBytes);
      expect(meta.title).toBe('Quarterly Financials');
      expect(meta.author).toBe('Finance Team');
      expect(meta.subject).toBe('Confidential Audit');
      expect(meta.keywords).toContain('finance');
      expect(meta.pageCount).toBe(1);
    });
  });

  describe('crop.ts: cropPDFPages', () => {
    it('adjusts page CropBox dimensions for specified margins', async () => {
      const pdfBytes = await createTestPdf(1);
      const croppedBytes = await cropPDFPages(pdfBytes, {
        top: 20,
        bottom: 30,
        left: 40,
        right: 50,
        pages: 'all'
      });

      const doc = await PDFDocument.load(croppedBytes);
      const page = doc.getPages()[0];
      const cropBox = page.getCropBox();
      expect(cropBox.x).toBe(40);
      expect(cropBox.y).toBe(30);
      expect(cropBox.width).toBe(400 - 40 - 50);
      expect(cropBox.height).toBe(600 - 20 - 30);
    });
  });

  describe('recentTools.ts: local storage history tracking', () => {
    beforeEach(() => {
      const store = new Map<string, string>();
      const mockStorage = {
        getItem: (key: string) => store.get(key) || null,
        setItem: (key: string, val: string) => { store.set(key, val); },
        removeItem: (key: string) => { store.delete(key); },
        clear: () => store.clear(),
        length: 0,
        key: () => null,
      };
      (globalThis as any).window = { localStorage: mockStorage };
      clearRecentTools();
    });

    it('records and retrieves recently accessed tools in FIFO priority', () => {
      expect(getRecentToolIds()).toEqual([]);

      addRecentTool('merge-pdf');
      addRecentTool('split-pdf');
      addRecentTool('compress-pdf');

      const recent = getRecentToolIds();
      expect(recent[0]).toBe('compress-pdf');
      expect(recent[1]).toBe('split-pdf');
      expect(recent[2]).toBe('merge-pdf');
    });

    it('prevents duplicates and moves re-visited tools to top', () => {
      addRecentTool('merge-pdf');
      addRecentTool('split-pdf');
      addRecentTool('merge-pdf');

      const recent = getRecentToolIds();
      expect(recent).toEqual(['merge-pdf', 'split-pdf']);
    });
  });
});
