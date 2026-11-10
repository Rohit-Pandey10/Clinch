import { describe, it, expect, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { mergePDFs } from './merge';
import { splitPDFToZip } from './split';
import { organizePDF } from './organize';
import { convertPDFToImages } from './images';
import { runOCROnPDF } from './ocr';

describe('Cancellation Support across PDF Operations', () => {
  async function createBlankPdf(): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    doc.addPage([200, 200]);
    return await doc.save();
  }

  it('aborts mergePDFs immediately when signal is aborted', async () => {
    const pdf1 = await createBlankPdf();
    const pdf2 = await createBlankPdf();

    const controller = new AbortController();
    controller.abort();

    await expect(mergePDFs([pdf1, pdf2], undefined, controller.signal)).rejects.toThrow(
      'Operation cancelled'
    );
  });

  it('aborts splitPDFToZip immediately when signal is aborted', async () => {
    const pdf = await createBlankPdf();
    const controller = new AbortController();
    controller.abort();

    await expect(splitPDFToZip(pdf, [[1]], 'doc', undefined, controller.signal)).rejects.toThrow(
      'Operation cancelled'
    );
  });

  it('aborts organizePDF immediately when signal is aborted', async () => {
    const pdf = await createBlankPdf();
    const controller = new AbortController();
    controller.abort();

    await expect(
      organizePDF(pdf, [{ originalIndex: 0, rotation: 0 }], undefined, controller.signal)
    ).rejects.toThrow('Operation cancelled');
  });

  it('aborts convertPDFToImages immediately when signal is aborted', async () => {
    const pdf = await createBlankPdf();
    const controller = new AbortController();
    controller.abort();

    await expect(
      convertPDFToImages(pdf, 'image/jpeg', 0.9, 1.0, undefined, controller.signal)
    ).rejects.toThrow('Operation cancelled');
  });

  it('aborts runOCROnPDF immediately and terminates worker when signal is aborted', async () => {
    const pdf = await createBlankPdf();
    const controller = new AbortController();
    controller.abort();

    await expect(runOCROnPDF(pdf, 'eng', undefined, controller.signal)).rejects.toThrow(
      'Operation cancelled'
    );
  });
});

