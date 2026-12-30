import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import {
  isOle2Bytes,
  isZipBytes,
  isDocmFilename,
  isLegacyDocFilename,
  detectImageFormat,
  validateDocxContainer,
  WordValidationError,
  resolveFontUrl,
  parseCssColor,
  sanitizePdfText,
  isRtlString,
  formatListCounter,
  parseDocxNumberingRules,
  computeAspectFitBox,
  isPageContentEmpty,
  PAPER_SIZES_PX,
  MARGIN_PRESETS_PX,
} from './word';

const OLE2_MAGIC = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00, 0x00]);
const ZIP_MAGIC = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);

async function buildZip(entries: Record<string, string | Uint8Array>): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(entries)) {
    zip.file(name, content);
  }
  return zip.generateAsync({ type: 'uint8array' });
}

describe('word.ts magic byte & filename helpers', () => {
  it('detects OLE2 and ZIP headers accurately', () => {
    expect(isOle2Bytes(OLE2_MAGIC)).toBe(true);
    expect(isOle2Bytes(ZIP_MAGIC)).toBe(false);
    expect(isOle2Bytes(new Uint8Array([0xd0, 0xcf]))).toBe(false);

    expect(isZipBytes(ZIP_MAGIC)).toBe(true);
    expect(isZipBytes(OLE2_MAGIC)).toBe(false);
    expect(isZipBytes(new Uint8Array([]))).toBe(false);
  });

  it('detects .docm and legacy .doc/.dot filenames case-insensitively', () => {
    expect(isDocmFilename('report.docm')).toBe(true);
    expect(isDocmFilename('REPORT.DOCM')).toBe(true);
    expect(isDocmFilename('report.docx')).toBe(false);

    expect(isLegacyDocFilename('old.doc')).toBe(true);
    expect(isLegacyDocFilename('template.DOT')).toBe(true);
    expect(isLegacyDocFilename('modern.docx')).toBe(false);
  });

  it('detects image formats via magic bytes before URL fallback', () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00]);

    expect(detectImageFormat(pngBytes, 'image.jpg')).toBe('png');
    expect(detectImageFormat(jpgBytes, 'image.png')).toBe('jpg');
    expect(detectImageFormat(webpBytes, 'data:image/webp;base64,AAA')).toBe('other');
    expect(detectImageFormat(new Uint8Array([1, 2, 3]), 'data:image/png;base64,AAA')).toBe('png');
    expect(detectImageFormat(new Uint8Array([1, 2, 3]), 'data:image/jpeg;base64,AAA')).toBe('jpg');
  });
});

describe('validateDocxContainer', () => {
  it('rejects empty 0-byte files', async () => {
    await expect(validateDocxContainer(new Uint8Array(0), 'empty.docx')).rejects.toMatchObject({
      name: 'WordValidationError',
      code: 'EMPTY_FILE',
    });
  });

  it('rejects .docm macro-enabled filenames with helpful guidance', async () => {
    const bytes = await buildZip({
      '[Content_Types].xml': '<Types/>',
      'word/document.xml': '<w:document/>',
    });
    await expect(validateDocxContainer(bytes, 'macros.docm')).rejects.toMatchObject({
      code: 'MACRO_ENABLED',
    });
  });

  it('rejects renamed .docx containing word/vbaProject.bin', async () => {
    const bytes = await buildZip({
      '[Content_Types].xml': '<Types/>',
      'word/document.xml': '<w:document/>',
      'word/vbaProject.bin': new Uint8Array([1, 2, 3]),
    });
    await expect(validateDocxContainer(bytes, 'sneaky.docx')).rejects.toMatchObject({
      code: 'MACRO_ENABLED',
    });
  });

  it('rejects legacy OLE2 binary .doc files with LEGACY_DOC code', async () => {
    try {
      await validateDocxContainer(OLE2_MAGIC, 'renamed.docx');
      expect.unreachable('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(WordValidationError);
      expect((err as WordValidationError).code).toBe('LEGACY_DOC');
      expect((err as Error).message).toContain('older Word file (.doc)');
    }
  });

  it('distinguishes encrypted OOXML containers from legacy .doc', async () => {
    const marker = new TextEncoder().encode('E\0n\0c\0r\0y\0p\0t\0e\0d\0P\0a\0c\0k\0a\0g\0e\0');
    const combined = new Uint8Array(OLE2_MAGIC.length + marker.length);
    combined.set(OLE2_MAGIC, 0);
    combined.set(marker, OLE2_MAGIC.length);

    await expect(validateDocxContainer(combined, 'locked.docx')).rejects.toMatchObject({
      code: 'ENCRYPTED_DOCX',
    });
  });

  it('rejects non-ZIP and truncated/corrupt ZIP buffers', async () => {
    const plainText = new TextEncoder().encode('not a zip file at all');
    await expect(validateDocxContainer(plainText, 'fake.docx')).rejects.toMatchObject({
      code: 'INVALID_ZIP',
    });

    await expect(validateDocxContainer(ZIP_MAGIC, 'corrupt.docx')).rejects.toMatchObject({
      code: 'INVALID_ZIP',
    });
  });

  it('rejects .pptx and .xlsx archives dropped into Word to PDF', async () => {
    const pptxBytes = await buildZip({
      '[Content_Types].xml': '<Types/>',
      'ppt/presentation.xml': '<p:presentation/>',
    });
    await expect(validateDocxContainer(pptxBytes, 'slides.docx')).rejects.toMatchObject({
      code: 'WRONG_OFFICE_FORMAT',
    });

    const xlsxBytes = await buildZip({
      '[Content_Types].xml': '<Types/>',
      'xl/workbook.xml': '<workbook/>',
    });
    await expect(validateDocxContainer(xlsxBytes, 'sheet.docx')).rejects.toMatchObject({
      code: 'WRONG_OFFICE_FORMAT',
    });
  });

  it('rejects ZIP archives missing required OpenXML parts', async () => {
    const incomplete = await buildZip({ '[Content_Types].xml': '<Types/>' });
    await expect(validateDocxContainer(incomplete, 'missing.docx')).rejects.toMatchObject({
      code: 'MISSING_XML',
    });
  });

  it('accepts a valid minimal DOCX and reports media count', async () => {
    const validBytes = await buildZip({
      '[Content_Types].xml': '<Types/>',
      'word/document.xml': '<w:document><w:body/></w:document>',
      'word/media/image1.png': new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
      'word/media/image2.jpg': new Uint8Array([0xff, 0xd8, 0xff]),
    });

    const result = await validateDocxContainer(validBytes, 'sample.docx');
    expect(result).toEqual({
      valid: true,
      hasMacros: false,
      mediaCount: 2,
    });
  });
});

describe('parseCssColor', () => {
  it('parses rgb, rgba, modern space syntax, and hex colors', () => {
    const r1 = parseCssColor('rgb(255, 0, 128)');
    expect(r1?.alpha).toBe(1);
    expect(r1?.color.red).toBeCloseTo(1);
    expect(r1?.color.green).toBeCloseTo(0);

    const r2 = parseCssColor('rgba(0, 128, 255, 0.5)');
    expect(r2?.alpha).toBeCloseTo(0.5);

    const r3 = parseCssColor('rgb(255 128 0 / 50%)');
    expect(r3?.alpha).toBeCloseTo(0.5);
    expect(r3?.color.red).toBeCloseTo(1);

    const r4 = parseCssColor('#b8341a');
    expect(r4?.alpha).toBe(1);
    expect(r4?.color.red).toBeCloseTo(0xb8 / 255);

    const r5 = parseCssColor('#0f0');
    expect(r5?.color.green).toBeCloseTo(1);

    expect(parseCssColor('transparent')).toBeNull();
    expect(parseCssColor('rgba(0, 0, 0, 0)')).toBeNull();
    expect(parseCssColor('#00000000')).toBeNull();
    expect(parseCssColor('')).toBeNull();
  });
});

describe('resolveFontUrl', () => {
  it('maps serif, mono, and sans font families and weights accurately', () => {
    expect(resolveFontUrl('Times New Roman, serif', '400', 'normal')).toBe('/fonts/LiberationSerif-Regular.ttf');
    expect(resolveFontUrl('Georgia', '700', 'italic')).toBe('/fonts/LiberationSerif-BoldItalic.ttf');
    expect(resolveFontUrl('Consolas, monospace', 'bold', 'normal')).toBe('/fonts/LiberationMono-Bold.ttf');
    expect(resolveFontUrl('Courier New', '400', 'oblique')).toBe('/fonts/LiberationMono-Italic.ttf');
    expect(resolveFontUrl('Calibri, Arial, sans-serif', '600', 'normal')).toBe('/fonts/LiberationSans-Bold.ttf');
    expect(resolveFontUrl('Helvetica', '400', 'normal')).toBe('/fonts/LiberationSans-Regular.ttf');
  });
});

describe('sanitizePdfText & isRtlString', () => {
  it('normalizes NBSP and strips control/zero-width characters', () => {
    expect(sanitizePdfText('Hello\u00a0World\u200b!\u00ad\u0000')).toBe('Hello World!');
  });

  it('detects RTL scripts accurately', () => {
    expect(isRtlString('مرحبا')).toBe(true);
    expect(isRtlString('שלום')).toBe(true);
    expect(isRtlString('Hello World')).toBe(false);
  });
});

describe('formatListCounter & parseDocxNumberingRules', () => {
  it('formats bullets, decimals, letters, and Roman numerals', () => {
    expect(formatListCounter(1, 'disc')).toBe('•');
    expect(formatListCounter(1, 'circle')).toBe('◦');
    expect(formatListCounter(1, 'square')).toBe('▪');
    expect(formatListCounter(3, 'decimal')).toBe('3');
    expect(formatListCounter(4, 'decimal-leading-zero')).toBe('04');
    expect(formatListCounter(1, 'lower-alpha')).toBe('a');
    expect(formatListCounter(27, 'lower-alpha')).toBe('aa');
    expect(formatListCounter(3, 'upper-alpha')).toBe('C');
    expect(formatListCounter(4, 'lower-roman')).toBe('iv');
    expect(formatListCounter(14, 'upper-roman')).toBe('XIV');
    expect(formatListCounter(1, 'none')).toBe('');
  });

  it('parses docx-preview generated numbering CSS rules', () => {
    const css = `
      p.docx-num-1-0:before {
        content: "counter(docx-num-1-0, decimal).\\9";
        counter-increment: docx-num-1-0;
      }
      p.docx-num-1-0 {
        display: list-item;
        list-style-type: decimal;
        counter-set: docx-num-1-0 2;
      }
      p.docx-num-2-0:before {
        content: "\\F0B7\\9";
      }
    `;

    const rules = parseDocxNumberingRules(css);
    expect(rules.get('1-0')).toMatchObject({
      id: '1',
      level: 0,
      isBullet: false,
      numFormat: 'decimal',
      start: 3,
    });
    expect(rules.get('2-0')).toMatchObject({
      id: '2',
      level: 0,
      isBullet: true,
      levelText: '•',
    });
  });
});

describe('computeAspectFitBox', () => {
  it('preserves aspect ratio when box ratio differs significantly from image ratio', () => {
    // 200x100 (2:1) image placed inside a 100x100 square box -> 100x50 centered vertically
    const fitted = computeAspectFitBox(200, 100, 10, 20, 100, 100);
    expect(fitted.width).toBeCloseTo(100);
    expect(fitted.height).toBeCloseTo(50);
    expect(fitted.x).toBeCloseTo(10);
    expect(fitted.y).toBeCloseTo(45);
  });

  it('keeps exact box dimensions when aspect ratio matches within tolerance', () => {
    const fitted = computeAspectFitBox(1000, 500, 0, 0, 200, 101);
    expect(fitted).toEqual({ x: 0, y: 0, width: 200, height: 101 });
  });
});

describe('isPageContentEmpty', () => {
  it('treats whitespace-only pages with no media/cells/shapes as empty', () => {
    expect(isPageContentEmpty({ text: '   \n\t  ', imageCount: 0, tableCellCount: 0, hasShapes: false })).toBe(true);
    expect(isPageContentEmpty({ text: 'Hello', imageCount: 0, tableCellCount: 0, hasShapes: false })).toBe(false);
    expect(isPageContentEmpty({ text: '', imageCount: 1, tableCellCount: 0, hasShapes: false })).toBe(false);
    expect(isPageContentEmpty({ text: '', imageCount: 0, tableCellCount: 1, hasShapes: false })).toBe(false);
    expect(isPageContentEmpty({ text: '', imageCount: 0, tableCellCount: 0, hasShapes: true })).toBe(false);
  });

  it('exposes accurate A4/Letter pixel dimensions and margin presets at 96 DPI', () => {
    expect(PAPER_SIZES_PX.Letter).toEqual({ width: 816, height: 1056 });
    expect(PAPER_SIZES_PX.A4.height).toBeGreaterThan(PAPER_SIZES_PX.A4.width);
    expect(MARGIN_PRESETS_PX.narrow).toBeLessThan(MARGIN_PRESETS_PX.normal);
    expect(MARGIN_PRESETS_PX.normal).toBeLessThan(MARGIN_PRESETS_PX.wide);
  });
});
