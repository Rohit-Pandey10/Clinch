import { describe, it, expect } from 'vitest';
import { PDFDocument, PDFName, degrees } from 'pdf-lib';
import {
  clampCropInsets,
  createBlankPdfBytes,
  deletePageState,
  duplicatePageState,
  exportEditedPDF,
  insertBlankPageAfter,
  loadPdfPageStates,
  reorderPageStates,
  rotatePageState,
  visualBoxToPdfRect,
  visualToPdfPoint,
} from './editorEngine';
import type { EditorAnnotation } from './editorTypes';

describe('PDF Editor Engine', () => {
  it('maps visual coordinates to PDF user space accurately for 0° and 90° rotations', async () => {
    const doc = await PDFDocument.create();
    const p0 = doc.addPage([400, 600]);
    expect(visualToPdfPoint(p0, 0, 0)).toEqual({ x: 0, y: 600 });
    expect(visualToPdfPoint(p0, 1, 1)).toEqual({ x: 400, y: 0 });

    const r0 = visualBoxToPdfRect(p0, 0.25, 0.1, 0.5, 0.2);
    expect(r0).toEqual({ x: 100, y: 420, width: 200, height: 120 });

    const p90 = doc.addPage([400, 600]);
    p90.setRotation(degrees(90));
    expect(visualToPdfPoint(p90, 0, 0)).toEqual({ x: 0, y: 0 });
    expect(visualToPdfPoint(p90, 1, 1)).toEqual({ x: 400, y: 600 });
  });

  it('clamps crop insets safely to keep positive page area', () => {
    const clamped = clampCropInsets({ top: 0.7, bottom: 0.6, left: -0.2, right: 0.1 });
    expect(clamped.top).toBeLessThanOrEqual(0.45);
    expect(clamped.bottom).toBeLessThanOrEqual(0.45);
    expect(clamped.left).toBe(0);
    expect(clamped.right).toBe(0.1);
  });

  it('performs page rotate, duplicate, insert blank, reorder, and delete safely', async () => {
    const bytes = await createBlankPdfBytes(500, 700);
    let pages = await loadPdfPageStates(bytes, 0);
    expect(pages).toHaveLength(1);

    const firstId = pages[0].id;
    // Cannot delete the last remaining page
    expect(deletePageState(pages, firstId)).toHaveLength(1);

    pages = rotatePageState(pages, firstId, 90);
    expect(pages[0].rotationDelta).toBe(90);

    const dup = duplicatePageState(pages, firstId);
    pages = dup.pages;
    expect(pages).toHaveLength(2);

    const blank = insertBlankPageAfter(pages, firstId, 612, 792);
    pages = blank.pages;
    expect(pages).toHaveLength(3);
    expect(pages[1].kind).toBe('blank');

    pages = reorderPageStates(pages, 1, 2);
    expect(pages[2].kind).toBe('blank');

    pages = deletePageState(pages, dup.newPageId!);
    expect(pages).toHaveLength(2);
  });

  it('exports an edited PDF with text, shapes, highlight, whiteout, ink, stamp, sticky note, and crop', async () => {
    const srcBytes = await createBlankPdfBytes(600, 800);
    const pages = await loadPdfPageStates(srcBytes, 0);
    const p1 = pages[0];
    p1.crop = { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 };

    const annotations: EditorAnnotation[] = [
      {
        id: 'a-text',
        pageId: p1.id,
        type: 'text',
        x: 0.1,
        y: 0.1,
        width: 0.4,
        height: 0.1,
        opacity: 1,
        zIndex: 1,
        text: 'Hello Acrobat-style Editor — test',
        fontSize: 16,
        fontFamily: 'Helvetica',
        bold: true,
        italic: false,
        color: '#181715',
      },
      {
        id: 'a-rect',
        pageId: p1.id,
        type: 'rect',
        x: 0.1,
        y: 0.25,
        width: 0.2,
        height: 0.1,
        opacity: 1,
        zIndex: 2,
        strokeColor: '#B8341A',
        fillColor: 'transparent',
        strokeWidth: 2,
      },
      {
        id: 'a-hl',
        pageId: p1.id,
        type: 'highlight',
        x: 0.1,
        y: 0.4,
        width: 0.3,
        height: 0.04,
        opacity: 0.4,
        zIndex: 3,
        strokeColor: 'transparent',
        fillColor: '#FDE047',
        strokeWidth: 0,
      },
      {
        id: 'a-whiteout',
        pageId: p1.id,
        type: 'whiteout',
        x: 0.5,
        y: 0.4,
        width: 0.2,
        height: 0.04,
        opacity: 1,
        zIndex: 4,
        strokeColor: 'transparent',
        fillColor: '#FFFFFF',
        strokeWidth: 0,
      },
      {
        id: 'a-arrow',
        pageId: p1.id,
        type: 'arrow',
        x: 0.1,
        y: 0.5,
        width: 0.2,
        height: 0.1,
        x1: 0.1,
        y1: 0.5,
        x2: 0.3,
        y2: 0.6,
        opacity: 1,
        zIndex: 5,
        strokeColor: '#2452B8',
        strokeWidth: 2,
      },
      {
        id: 'a-draw',
        pageId: p1.id,
        type: 'draw',
        x: 0.4,
        y: 0.5,
        width: 0.2,
        height: 0.1,
        points: [
          { x: 0.4, y: 0.5 },
          { x: 0.5, y: 0.55 },
          { x: 0.6, y: 0.5 },
        ],
        opacity: 1,
        zIndex: 6,
        strokeColor: '#181715',
        strokeWidth: 2,
      },
      {
        id: 'a-stamp',
        pageId: p1.id,
        type: 'stamp',
        x: 0.55,
        y: 0.12,
        width: 0.28,
        height: 0.06,
        opacity: 0.9,
        zIndex: 7,
        label: 'APPROVED',
        color: '#176E40',
      },
      {
        id: 'a-note',
        pageId: p1.id,
        type: 'note',
        x: 0.8,
        y: 0.8,
        width: 0.04,
        height: 0.04,
        opacity: 1,
        zIndex: 8,
        text: 'Check this paragraph',
        color: '#FDE047',
      },
    ];

    const outBytes = await exportEditedPDF(
      [{ id: 'src-0', name: 'sample.pdf', bytes: srcBytes }],
      pages,
      annotations
    );

    const parsed = await PDFDocument.load(outBytes);
    expect(parsed.getPageCount()).toBe(1);
    const outPage = parsed.getPages()[0];
    const cb = outPage.getCropBox();
    expect(Math.round(cb.width)).toBe(540);
    expect(Math.round(cb.height)).toBe(720);
    const annots = outPage.node.lookup(PDFName.of('Annots'));
    expect(annots).toBeDefined();
  });
  it('embeds supported Unicode text and rejects unsupported glyphs', async () => {
    const bytes = await createBlankPdfBytes();
    const pages = await loadPdfPageStates(bytes, 0);
    const text: EditorAnnotation = {
      id: 'text', pageId: pages[0].id, type: 'text',
      x: 0.1, y: 0.1, width: 0.7, height: 0.1, opacity: 1, zIndex: 1,
      text: 'Hello नमस्ते', fontSize: 14, fontFamily: 'Helvetica',
      bold: false, italic: false, color: '#181715',
    };
    const output = await exportEditedPDF([{ id: 'source', name: 'test.pdf', bytes }], pages, [text]);
    expect((await PDFDocument.load(output)).getPageCount()).toBe(1);
    await expect(exportEditedPDF(
      [{ id: 'source', name: 'test.pdf', bytes }], pages, [{ ...text, text: 'Hello 😀' }]
    )).rejects.toThrow(/unsupported/i);
  });

});
