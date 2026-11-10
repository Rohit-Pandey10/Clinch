import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { addWatermarkToPDF } from './watermark';

describe('Watermark Centering', () => {
  const angles = [0, 45, 90, 315];

  for (const angle of angles) {
    it(`centers watermark within 1pt of page center at ${angle} degrees`, async () => {
      const pageWidth = 500;
      const pageHeight = 700;
      const cx = pageWidth / 2;
      const cy = pageHeight / 2;

      const doc = await PDFDocument.create();
      doc.addPage([pageWidth, pageHeight]);
      const initialBytes = await doc.save();

      const watermarkedBytes = await addWatermarkToPDF(initialBytes, {
        text: 'CONFIDENTIAL',
        fontSize: 36,
        opacity: 0.5,
        rotationAngle: angle,
        color: '#E84B3C',
        pages: 'all',
      });

      // Extract text content and transform matrix via pdfjs-dist
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const loadedDoc = await pdfjs.getDocument({ data: watermarkedBytes }).promise;
      const page = await loadedDoc.getPage(1);
      const textContent = await page.getTextContent();
      expect(textContent.items.length).toBeGreaterThan(0);

      // Total width of all items
      let totalWidth = 0;
      for (const item of textContent.items as any[]) {
        totalWidth += item.width || 0;
      }
      const firstItem = textContent.items[0] as any;
      const [a, b, c, d, e, f] = firstItem.transform;

      const rad = (angle * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      // Reconstruct center of the text bounding box in page coordinate space
      const textHeight = 36;
      const calculatedCenterX = e + (totalWidth / 2) * cos - (textHeight / 2) * sin;
      const calculatedCenterY = f + (totalWidth / 2) * sin + (textHeight / 2) * cos;

      const deltaX = Math.abs(calculatedCenterX - cx);
      const deltaY = Math.abs(calculatedCenterY - cy);

      expect(deltaX).toBeLessThanOrEqual(1.0);
      expect(deltaY).toBeLessThanOrEqual(1.0);
    });
  }
});

