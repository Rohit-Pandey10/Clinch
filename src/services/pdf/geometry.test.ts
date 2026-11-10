import { describe, it, expect } from 'vitest';
import { PDFDocument, degrees } from 'pdf-lib';
import { getPageFrame } from './geometry';
import { addPageNumbersToPDF } from './pageNumbers';
import { cropPDFPages } from './crop';

describe('Page Geometry Helper (getPageFrame)', () => {
  it('correctly handles rotations (0, 90, 180, 270)', async () => {
    const doc = await PDFDocument.create();

    const p0 = doc.addPage([400, 600]);
    p0.setRotation(degrees(0));
    const f0 = getPageFrame(p0);
    expect(f0.rotation).toBe(0);
    expect(f0.viewWidth).toBe(400);
    expect(f0.viewHeight).toBe(600);
    expect(f0.centerX).toBe(200);
    expect(f0.centerY).toBe(300);

    const p90 = doc.addPage([400, 600]);
    p90.setRotation(degrees(90));
    const f90 = getPageFrame(p90);
    expect(f90.rotation).toBe(90);
    expect(f90.viewWidth).toBe(600);
    expect(f90.viewHeight).toBe(400);
    expect(f90.centerX).toBe(200);
    expect(f90.centerY).toBe(300);

    const p180 = doc.addPage([400, 600]);
    p180.setRotation(degrees(180));
    const f180 = getPageFrame(p180);
    expect(f180.rotation).toBe(180);
    expect(f180.viewWidth).toBe(400);
    expect(f180.viewHeight).toBe(600);

    const p270 = doc.addPage([400, 600]);
    p270.setRotation(degrees(270));
    const f270 = getPageFrame(p270);
    expect(f270.rotation).toBe(270);
    expect(f270.viewWidth).toBe(600);
    expect(f270.viewHeight).toBe(400);
  });

  it('handles non-zero MediaBox origin and CropBox correctly', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([600, 800]);
    page.setMediaBox(50, 100, 600, 800);
    page.setCropBox(70, 120, 500, 700);

    const frame = getPageFrame(page);
    expect(frame.x).toBe(70);
    expect(frame.y).toBe(120);
    expect(frame.width).toBe(500);
    expect(frame.height).toBe(700);
    expect(frame.centerX).toBe(70 + 250);
    expect(frame.centerY).toBe(120 + 350);
  });

  it('positions page numbers correctly on non-zero origin pages', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([500, 700]);
    page.setMediaBox(50, 100, 500, 700);
    const bytes = await doc.save();

    const numberedBytes = await addPageNumbersToPDF(bytes, {
      position: 'bottom',
      align: 'center',
      startFrom: 1,
      format: 'simple',
      fontSize: 12,
      margin: 20,
      pages: 'all',
    });

    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loaded = await pdfjs.getDocument({ data: numberedBytes }).promise;
    const p1 = await loaded.getPage(1);
    const tc = await p1.getTextContent();
    const item = tc.items[0] as any;
    // Y should be frame.y + margin = 100 + 20 = 120
    expect(item.transform[5]).toBe(120);
  });

  it('crops correctly relative to non-zero origin page frames', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([600, 800]);
    page.setMediaBox(50, 100, 600, 800);
    const bytes = await doc.save();

    const croppedBytes = await cropPDFPages(bytes, {
      left: 10,
      bottom: 20,
      right: 15,
      top: 25,
      pages: 'all',
    });

    const reloaded = await PDFDocument.load(croppedBytes);
    const croppedPage = reloaded.getPage(0);
    const cropBox = croppedPage.getCropBox();
    expect(cropBox.x).toBe(50 + 10);
    expect(cropBox.y).toBe(100 + 20);
    expect(cropBox.width).toBe(600 - 10 - 15);
    expect(cropBox.height).toBe(800 - 20 - 25);
  });
});

