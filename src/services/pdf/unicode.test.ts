import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { addWatermarkToPDF } from './watermark';
import { addTextToPDF } from './text';
import { detectUnsupportedGlyphs } from './fontManager';

describe('Unicode Text Support in Watermark and Add Text', () => {
  async function createBlankPdf(): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    doc.addPage([500, 500]);
    return await doc.save();
  }

  it('renders Hindi (Devanagari) text without throwing', async () => {
    const pdfBytes = await createBlankPdf();
    const result = await addWatermarkToPDF(pdfBytes, {
      text: 'नमस्ते दुनिया',
      fontSize: 24,
      opacity: 0.5,
      rotationAngle: 0,
      color: '#000000',
      pages: 'all',
    });
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBeGreaterThan(pdfBytes.length);
  });

  it('renders Arabic (RTL) text without throwing', async () => {
    const pdfBytes = await createBlankPdf();
    const result = await addWatermarkToPDF(pdfBytes, {
      text: 'مرحبا بالعالم',
      fontSize: 24,
      opacity: 0.5,
      rotationAngle: 0,
      color: '#000000',
      pages: 'all',
    });
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBeGreaterThan(pdfBytes.length);
  });

  it('renders Chinese (CJK) text without throwing', async () => {
    const pdfBytes = await createBlankPdf();
    const result = await addWatermarkToPDF(pdfBytes, {
      text: '你好世界',
      fontSize: 24,
      opacity: 0.5,
      rotationAngle: 0,
      color: '#000000',
      pages: 'all',
    });
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBeGreaterThan(pdfBytes.length);
  });

  it('handles emoji gracefully by emitting warning instead of throwing', async () => {
    const pdfBytes = await createBlankPdf();
    let warningMsg: string | undefined;

    const check = detectUnsupportedGlyphs('Report 🚀🔥 Draft');
    expect(check.hasUnsupported).toBe(true);
    expect(check.unsupportedGlyphs).toContain('🚀');
    expect(check.unsupportedGlyphs).toContain('🔥');
    expect(check.cleanText).toBe('Report  Draft');

    const result = await addWatermarkToPDF(pdfBytes, {
      text: 'Report 🚀🔥 Draft',
      fontSize: 24,
      opacity: 0.5,
      rotationAngle: 0,
      color: '#000000',
      pages: 'all',
      onWarning: (w) => {
        warningMsg = w;
      },
    });

    expect(result).toBeInstanceOf(Uint8Array);
    expect(warningMsg).toBeDefined();
    expect(warningMsg).toContain('not supported');
  });

  it('renders mixed text (Latin + Devanagari + Arabic + Chinese) correctly', async () => {
    const pdfBytes = await createBlankPdf();
    const result = await addTextToPDF(pdfBytes, {
      text: 'Doc नमस्ते مرحبا 你好',
      fontSize: 16,
      color: '#202124',
      xPercent: 10,
      yPercent: 80,
      pages: 'all',
    });
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBeGreaterThan(pdfBytes.length);
  });
});

