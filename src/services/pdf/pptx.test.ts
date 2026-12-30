import { describe, it, expect } from 'vitest';
import {
  EMU_PER_POINT,
  emuToPt,
  isOle2Magic,
  isZipMagic,
  detectImageFormat,
  parseHexColor,
  applyColorTransforms,
  formatAspectLabel,
  parseSlideDimensions,
  resolveZipPath,
  getRelsPath,
  getSlideNumberFromPath,
  sortSlidePaths,
  decodeXmlEntities,
  getTextScript,
  detectNonLatinScripts,
  sanitizeSlideText,
  wrapStyledTokens,
  convertPptxToPDF,
  isCancelledError,
  StyledTextToken,
} from './pptx';

describe('pptx helpers', () => {
  describe('slide ordering', () => {
    it('sorts slide paths numerically so slide10 follows slide9', () => {
      const input = [
        'ppt/slides/slide1.xml',
        'ppt/slides/slide10.xml',
        'ppt/slides/slide2.xml',
        'ppt/slides/slide11.xml',
        'ppt/slides/slide9.xml',
        'ppt/slides/slide3.xml',
      ];
      expect(sortSlidePaths(input)).toEqual([
        'ppt/slides/slide1.xml',
        'ppt/slides/slide2.xml',
        'ppt/slides/slide3.xml',
        'ppt/slides/slide9.xml',
        'ppt/slides/slide10.xml',
        'ppt/slides/slide11.xml',
      ]);
    });

    it('handles mixed-case filenames and non-standard slide paths', () => {
      expect(getSlideNumberFromPath('ppt/slides/Slide12.xml')).toBe(12);
      expect(getSlideNumberFromPath('ppt/slides/custom.xml')).toBe(Number.POSITIVE_INFINITY);
      expect(
        sortSlidePaths(['ppt/slides/Slide10.xml', 'ppt/slides/slide2.xml', 'ppt/slides/custom.xml'])
      ).toEqual(['ppt/slides/slide2.xml', 'ppt/slides/Slide10.xml', 'ppt/slides/custom.xml']);
    });
  });

  describe('zip path & relationship resolution', () => {
    it('resolves relative, rooted, and parent paths cleanly without duplicate ppt/', () => {
      expect(resolveZipPath('ppt', 'slides/slide1.xml')).toBe('ppt/slides/slide1.xml');
      expect(resolveZipPath('ppt', '/ppt/slides/slide2.xml')).toBe('ppt/slides/slide2.xml');
      expect(resolveZipPath('ppt/slides', '../media/image1.png')).toBe('ppt/media/image1.png');
      expect(resolveZipPath('ppt/slides', '../slideLayouts/slideLayout1.xml')).toBe(
        'ppt/slideLayouts/slideLayout1.xml'
      );
      expect(resolveZipPath('ppt', 'ppt/slides/slide3.xml')).toBe('ppt/slides/slide3.xml');
      expect(resolveZipPath('ppt/slides', '../media/logo%20final.png')).toBe('ppt/media/logo final.png');
    });

    it('builds exact _rels path for any entry name or casing', () => {
      expect(getRelsPath('ppt/slides/slide10.xml')).toBe('ppt/slides/_rels/slide10.xml.rels');
      expect(getRelsPath('ppt/slides/Slide1.xml')).toBe('ppt/slides/_rels/Slide1.xml.rels');
      expect(getRelsPath('ppt/presentation.xml')).toBe('ppt/_rels/presentation.xml.rels');
    });
  });

  describe('EMU conversions & slide dimensions', () => {
    it('converts EMUs to points accurately', () => {
      expect(emuToPt(EMU_PER_POINT)).toBe(1);
      expect(emuToPt('9144000')).toBe(720);
      expect(emuToPt(null, 12)).toBe(12);
      expect(emuToPt('not-a-number', 5)).toBe(5);
    });

    it('parses 16:9, widescreen 16:9, 4:3, and custom dimensions', () => {
      const standard16x9 = parseSlideDimensions({ cx: '9144000', cy: '5143500' });
      expect(standard16x9).toEqual({ widthPt: 720, heightPt: 405, aspectLabel: '16:9' });

      const wide16x9 = parseSlideDimensions({ cx: '12192000', cy: '6858000' });
      expect(wide16x9).toEqual({ widthPt: 960, heightPt: 540, aspectLabel: '16:9' });

      const classic4x3 = parseSlideDimensions({ cx: '9144000', cy: '6858000', type: 'screen4x3' });
      expect(classic4x3).toEqual({ widthPt: 720, heightPt: 540, aspectLabel: '4:3' });

      const custom = parseSlideDimensions({ cx: '6350000', cy: '6350000' });
      expect(custom).toEqual({ widthPt: 500, heightPt: 500, aspectLabel: '1:1' });
    });

    it('falls back safely on missing, zero, or invalid slide dimensions', () => {
      expect(parseSlideDimensions(null)).toEqual({ widthPt: 720, heightPt: 405, aspectLabel: '16:9' });
      expect(parseSlideDimensions({ type: 'screen4x3' })).toEqual({
        widthPt: 720,
        heightPt: 540,
        aspectLabel: '4:3',
      });
      expect(parseSlideDimensions({ cx: '0', cy: '-100' })).toEqual({
        widthPt: 720,
        heightPt: 405,
        aspectLabel: '16:9',
      });
      expect(formatAspectLabel(842, 595)).toBe('A4 Landscape');
      expect(formatAspectLabel(612, 792)).toBe('Letter Portrait');
    });
  });

  describe('color parsing & transforms', () => {
    it('parses 6-digit, 3-digit, and #-prefixed hex colors', () => {
      expect(parseHexColor('FF0000')).toEqual([1, 0, 0]);
      expect(parseHexColor('#00ff00')).toEqual([0, 1, 0]);
      expect(parseHexColor('00f')).toEqual([0, 0, 1]);
      expect(parseHexColor('invalid')).toBeNull();
      expect(parseHexColor(null)).toBeNull();
    });

    it('applies alpha, tint, shade, and luminance transforms', () => {
      const faded = applyColorTransforms([1, 0, 0], { alpha: 50000 });
      expect(faded.opacity).toBeCloseTo(0.5, 4);
      expect(faded.rgb).toEqual([1, 0, 0]);

      const tinted = applyColorTransforms([0, 0, 0], { tint: 50000 });
      expect(tinted.rgb[0]).toBeCloseTo(0.5, 4);
      expect(tinted.rgb[1]).toBeCloseTo(0.5, 4);
      expect(tinted.rgb[2]).toBeCloseTo(0.5, 4);

      const shaded = applyColorTransforms([1, 1, 1], { shade: 25000 });
      expect(shaded.rgb).toEqual([0.25, 0.25, 0.25]);

      const lumLight = applyColorTransforms([0, 0, 0], { lumMod: 100000, lumOff: 80000 });
      expect(lumLight.rgb[0]).toBeCloseTo(0.8, 3);
    });
  });

  describe('XML entities, script detection, and sanitization', () => {
    it('decodes named and numeric XML entities without double-decoding', () => {
      expect(decodeXmlEntities('A &amp; B &lt; C &gt; D &quot;E&quot; &apos;F&apos;')).toBe(
        'A & B < C > D "E" \'F\''
      );
      expect(decodeXmlEntities('&#x2022; Item &#65;')).toBe('• Item A');
      expect(decodeXmlEntities('&amp;lt;literal&amp;gt;')).toBe('&lt;literal&gt;');
    });

    it('detects non-Latin scripts accurately', () => {
      expect(getTextScript('न'.codePointAt(0)!)).toBe('devanagari');
      expect(getTextScript('م'.codePointAt(0)!)).toBe('arabic');
      expect(getTextScript('中'.codePointAt(0)!)).toBe('cjk');
      expect(detectNonLatinScripts('Hello नमस्ते 世界')).toEqual({
        devanagari: true,
        arabic: false,
        cjk: true,
      });
      expect(detectNonLatinScripts('Plain English text 123')).toEqual({
        devanagari: false,
        arabic: false,
        cjk: false,
      });
    });

    it('sanitizes control characters and emoji while preserving Unicode scripts', () => {
      expect(sanitizeSlideText('Hello\tWorld\r\nLine 2\u0007 🚀 नमस्ते مرحبا 你好')).toBe(
        'Hello    World\nLine 2  नमस्ते مرحبا 你好'
      );
    });
  });

  describe('word wrapping', () => {
    const fixedMeasure = (text: string, fontSize: number) => text.length * fontSize * 0.5;
    const makeToken = (text: string, overrides: Partial<StyledTextToken> = {}): StyledTextToken => ({
      text,
      fontSize: 12,
      isBold: false,
      isItalic: false,
      color: [0, 0, 0],
      ...overrides,
    });

    it('wraps long multi-word sentences cleanly within maxWidth', () => {
      const lines = wrapStyledTokens(
        [makeToken('Quarterly financial report overview for FY2026')],
        90, // ~15 chars per line at 12pt * 0.5 = 6pt/char
        fixedMeasure
      );
      expect(lines.length).toBeGreaterThan(2);
      for (const line of lines) {
        const lineText = line.map((t) => t.text).join('');
        expect(lineText.length * 6).toBeLessThanOrEqual(90);
      }
      expect(lines.map((l) => l.map((t) => t.text).join('')).join(' ')).toBe(
        'Quarterly financial report overview for FY2026'
      );
    });

    it('preserves bold/italic styling across wrapped lines and respects explicit breaks', () => {
      const tokens: StyledTextToken[] = [
        makeToken('Title ', { isBold: true }),
        makeToken('one two three', { isItalic: true }),
        makeToken('', { isLineBreak: true }),
        makeToken('Second line'),
      ];
      const lines = wrapStyledTokens(tokens, 72, fixedMeasure);
      expect(lines.length).toBeGreaterThanOrEqual(3);
      expect(lines[0][0].isBold).toBe(true);
      expect(lines[lines.length - 1].map((t) => t.text).join('')).toBe('Second line');
    });

    it('breaks ultra-long single words at character boundaries', () => {
      const lines = wrapStyledTokens([makeToken('Supercalifragilisticexpialidocious')], 60, fixedMeasure);
      expect(lines.length).toBeGreaterThan(2);
      const joined = lines.map((l) => l.map((t) => t.text).join('')).join('');
      expect(joined).toBe('Supercalifragilisticexpialidocious');
      for (const line of lines) {
        expect(line.map((t) => t.text).join('').length * 6).toBeLessThanOrEqual(60);
      }
    });

    it('returns empty array for empty token list', () => {
      expect(wrapStyledTokens([], 100, fixedMeasure)).toEqual([]);
    });
  });

  describe('binary header & image format detection', () => {
    it('identifies OLE2, ZIP, and image formats by magic bytes', () => {
      expect(isOle2Magic(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))).toBe(true);
      expect(isOle2Magic(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBe(false);

      expect(isZipMagic(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBe(true);
      expect(isZipMagic(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBe(false);

      expect(detectImageFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
      expect(detectImageFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
      expect(detectImageFormat(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBe('gif');
      expect(
        detectImageFormat(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))
      ).toBe('webp');
      expect(detectImageFormat(new Uint8Array([0x42, 0x4d, 0x00, 0x00]))).toBe('bmp');
      expect(detectImageFormat(new Uint8Array([0x01, 0x02, 0x03]))).toBe('unknown');
    });
  });

  describe('convertPptxToPDF input validation', () => {
    it('rejects empty input with a clear error', async () => {
      await expect(convertPptxToPDF(new Uint8Array(0))).rejects.toThrow(/empty/i);
    });

    it('rejects legacy OLE2 .ppt bytes with guidance', async () => {
      const ole2 = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00, 0x00]);
      await expect(convertPptxToPDF(ole2)).rejects.toThrow(/\.pptx/i);
    });

    it('rejects non-ZIP garbage bytes with a clear error', async () => {
      const junk = new Uint8Array([0x00, 0x11, 0x22, 0x33, 0x44, 0x55]);
      await expect(convertPptxToPDF(junk)).rejects.toThrow(/archive header/i);
    });

    it('recognizes cancellation errors reliably', () => {
      expect(isCancelledError(new Error('Conversion was cancelled by user.'))).toBe(true);
      expect(isCancelledError(new Error('Corrupt archive'))).toBe(false);
    });
  });
});
