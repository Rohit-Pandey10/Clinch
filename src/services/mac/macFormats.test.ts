import { describe, it, expect } from 'vitest';
import {
  isHeicMagic,
  isTiffMagic,
  isIcnsMagic,
  detectMacFileKind,
  parseIcnsFrames,
  selectIWorkPreviewPath,
  replaceFileExtension,
} from './macFormats';

describe('Mac format detection & parsers', () => {
  it('detects HEIC/HEIF ISO BMFF containers', () => {
    const heic = new Uint8Array([
      0x00, 0x00, 0x00, 0x18, // box size 24
      0x66, 0x74, 0x79, 0x70, // 'ftyp'
      0x68, 0x65, 0x69, 0x63, // 'heic'
      0x00, 0x00, 0x00, 0x00,
      0x6d, 0x69, 0x66, 0x31, // 'mif1'
      0x68, 0x65, 0x69, 0x63,
    ]);
    expect(isHeicMagic(heic)).toBe(true);
    expect(detectMacFileKind('photo.bin', heic)).toBe('heic');
    expect(detectMacFileKind('IMG_001.HEIC')).toBe('heic');
  });

  it('detects TIFF little-endian and big-endian headers', () => {
    const tiffLE = new Uint8Array([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]);
    const tiffBE = new Uint8Array([0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08]);
    expect(isTiffMagic(tiffLE)).toBe(true);
    expect(isTiffMagic(tiffBE)).toBe(true);
    expect(detectMacFileKind('scan.tif', tiffLE)).toBe('tiff');
  });

  it('parses embedded PNG frames from an ICNS container largest-first', () => {
    const fakePng128 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const fakePng512 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 4, 5, 6, 7]);
    const total = 8 + (8 + fakePng128.length) + (8 + fakePng512.length);
    const buf = new Uint8Array(total);
    const view = new DataView(buf.buffer);

    // Header 'icns' + length
    buf.set([0x69, 0x63, 0x6e, 0x73], 0);
    view.setUint32(4, total, false);

    // ic07 (128)
    let off = 8;
    buf.set([0x69, 0x63, 0x30, 0x37], off);
    view.setUint32(off + 4, 8 + fakePng128.length, false);
    buf.set(fakePng128, off + 8);
    off += 8 + fakePng128.length;

    // ic09 (512)
    buf.set([0x69, 0x63, 0x30, 0x39], off);
    view.setUint32(off + 4, 8 + fakePng512.length, false);
    buf.set(fakePng512, off + 8);

    expect(isIcnsMagic(buf)).toBe(true);
    const frames = parseIcnsFrames(buf);
    expect(frames).toHaveLength(2);
    expect(frames[0].size).toBe(512);
    expect(frames[0].type).toBe('ic09');
    expect(frames[1].size).toBe(128);
    expect(frames[1].type).toBe('ic07');
  });

  it('selects best QuickLook preview from iWork ZIP entries', () => {
    expect(
      selectIWorkPreviewPath(['Data/doc.iwa', 'preview-web.jpg', 'QuickLook/Preview.pdf'])
    ).toEqual({ path: 'QuickLook/Preview.pdf', kind: 'pdf' });

    expect(
      selectIWorkPreviewPath(['Index/Document.iwa', 'preview.jpg'])
    ).toEqual({ path: 'preview.jpg', kind: 'image' });

    expect(selectIWorkPreviewPath(['Index/Document.iwa', 'Metadata/Properties.plist'])).toBeNull();
  });

  it('replaces extensions cleanly', () => {
    expect(replaceFileExtension('IMG_2026.HEIC', 'jpg')).toBe('IMG_2026.jpg');
    expect(replaceFileExtension('Report.pages', '.pdf')).toBe('Report.pdf');
    expect(replaceFileExtension('AppIcon.icns', 'png')).toBe('AppIcon.png');
  });
});
