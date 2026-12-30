import { describe, it, expect } from 'vitest';
import { encodeRGBAAsBMP, buildICOFromPNGFrames } from './imageEncoders';

describe('Pure image encoders', () => {
  it('encodes RGBA pixels into a valid 24-bit BMP buffer', () => {
    // 2x2 image: top row red/green, bottom row blue/white
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255,   0, 255, 0, 255,
      0, 0, 255, 255,   255, 255, 255, 255,
    ]);
    const bmp = encodeRGBAAsBMP(2, 2, rgba);
    const view = new DataView(bmp.buffer);

    // Signature 'BM'
    expect(bmp[0]).toBe(0x42);
    expect(bmp[1]).toBe(0x4d);
    // Row size padded to 4 bytes: 2*3 = 6 -> 8 bytes/row -> 16 bytes pixel data + 54 header = 70
    expect(bmp.byteLength).toBe(70);
    expect(view.getUint32(2, true)).toBe(70);
    expect(view.getInt32(18, true)).toBe(2); // width
    expect(view.getInt32(22, true)).toBe(2); // height
    expect(view.getUint16(28, true)).toBe(24); // bpp

    // Bottom row first (blue = BGR 255,0,0)
    expect(bmp[54]).toBe(255);
    expect(bmp[55]).toBe(0);
    expect(bmp[56]).toBe(0);
    // Top row second (red = BGR 0,0,255)
    expect(bmp[62]).toBe(0);
    expect(bmp[63]).toBe(0);
    expect(bmp[64]).toBe(255);
  });

  it('builds a valid multi-size ICO container header and offsets', () => {
    const fake16 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]);
    const fake256 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 3, 4, 5, 6]);
    const ico = buildICOFromPNGFrames([
      { size: 16, pngBytes: fake16 },
      { size: 256, pngBytes: fake256 },
    ]);
    const view = new DataView(ico.buffer);

    expect(view.getUint16(0, true)).toBe(0); // reserved
    expect(view.getUint16(2, true)).toBe(1); // type = ICO
    expect(view.getUint16(4, true)).toBe(2); // frame count

    // Entry 0 (16x16)
    expect(ico[6]).toBe(16);
    expect(ico[7]).toBe(16);
    expect(view.getUint32(14, true)).toBe(fake16.length);
    expect(view.getUint32(18, true)).toBe(6 + 32);

    // Entry 1 (256x256 encodes dimension byte as 0)
    expect(ico[22]).toBe(0);
    expect(ico[23]).toBe(0);
    expect(view.getUint32(30, true)).toBe(fake256.length);
    expect(view.getUint32(34, true)).toBe(6 + 32 + fake16.length);
    expect(ico.byteLength).toBe(6 + 32 + fake16.length + fake256.length);
  });
});
