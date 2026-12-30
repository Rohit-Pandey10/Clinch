import { describe, it, expect } from 'vitest';
import {
  computeCropRect,
  computeOutputDimensions,
  formatOutputFilename,
  getExtensionForMime,
  resolveOutputMime,
} from './imageStudio';

describe('Image Studio pure helpers', () => {
  it('resolves output MIME types properly', () => {
    expect(resolveOutputMime('image/png', 'original')).toBe('image/png');
    expect(resolveOutputMime('image/webp', 'original')).toBe('image/webp');
    expect(resolveOutputMime('image/jpeg', 'original')).toBe('image/jpeg');
    expect(resolveOutputMime('image/bmp', 'original')).toBe('image/bmp');
    expect(resolveOutputMime('image/svg+xml', 'original')).toBe('image/png');
    expect(resolveOutputMime('image/x-icon', 'original')).toBe('image/x-icon');
    expect(resolveOutputMime('image/gif', 'original')).toBe('image/jpeg');
    expect(resolveOutputMime('image/png', 'image/webp')).toBe('image/webp');
    expect(resolveOutputMime('image/jpeg', 'image/png')).toBe('image/png');
  });

  it('maps MIME types to extensions and formats output filenames cleanly', () => {
    expect(getExtensionForMime('image/jpeg')).toBe('jpg');
    expect(getExtensionForMime('image/png')).toBe('png');
    expect(getExtensionForMime('image/webp')).toBe('webp');
    expect(getExtensionForMime('image/avif')).toBe('avif');
    expect(getExtensionForMime('image/bmp')).toBe('bmp');
    expect(getExtensionForMime('image/x-icon')).toBe('ico');
    expect(formatOutputFilename('vacation.photo.PNG', 'image/webp', 'compressed')).toBe('vacation.photo-compressed.webp');
    expect(formatOutputFilename('logo.svg', 'image/x-icon', 'converted')).toBe('logo-converted.ico');
    expect(formatOutputFilename('scan.jpeg', 'image/jpeg', 'resized')).toBe('scan-resized.jpg');
  });

  it('computes centered aspect-ratio crop rectangles accurately', () => {
    expect(computeCropRect(1600, 900, '1:1', 0)).toEqual({ sx: 350, sy: 0, sw: 900, sh: 900 });
    expect(computeCropRect(1000, 1000, '16:9', 0)).toEqual({ sx: 0, sy: 218, sw: 1000, sh: 563 });
    expect(computeCropRect(1000, 800, 'none', 10)).toEqual({ sx: 100, sy: 80, sw: 800, sh: 640 });
  });

  it('resizes by percent, maxEdge, and exact pixels with aspect lock', () => {
    expect(
      computeOutputDimensions(2000, 1000, {
        resizeMode: 'percent',
        scalePercent: 50,
        lockAspectRatio: true,
        maxEdge: 1920,
        neverUpscale: true,
      })
    ).toEqual({ width: 1000, height: 500 });

    expect(
      computeOutputDimensions(4000, 2000, {
        resizeMode: 'maxEdge',
        scalePercent: 100,
        lockAspectRatio: true,
        maxEdge: 1200,
        neverUpscale: true,
      })
    ).toEqual({ width: 1200, height: 600 });

    expect(
      computeOutputDimensions(1000, 500, {
        resizeMode: 'pixels',
        targetWidth: 1920,
        targetHeight: undefined,
        lockAspectRatio: true,
        scalePercent: 100,
        maxEdge: 1920,
        neverUpscale: true,
      })
    ).toEqual({ width: 1000, height: 500 });

    expect(
      computeOutputDimensions(1000, 500, {
        resizeMode: 'pixels',
        targetWidth: 800,
        targetHeight: 800,
        lockAspectRatio: false,
        scalePercent: 100,
        maxEdge: 1920,
        neverUpscale: false,
      })
    ).toEqual({ width: 800, height: 800 });
  });
});
