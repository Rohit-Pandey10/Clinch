import { describe, it, expect } from 'vitest';
import {
  estimateRasterMemory,
  checkCanvasLimits,
  getDeviceMemoryInfo,
  evaluateCapacityGuardrail,
  SAFARI_CANVAS_MAX_PIXELS,
  SAFARI_CANVAS_MAX_DIMENSION,
} from './capacityGuardrails';

describe('Capacity Guardrails', () => {
  it('estimates uncompressed raster memory accurately', () => {
    // 10 pages, 595 x 842 at scale 1.0 (72 DPI) -> 10 * 595 * 842 * 4 = 20,039,600 bytes (~19.1 MB)
    const mem = estimateRasterMemory(10, 595, 842, 1.0);
    expect(mem).toBe(10 * 595 * 842 * 4);
  });

  it('preserves scale for standard pages within Safari/iOS canvas limits', () => {
    const { safeScale, clamped, pixelCount } = checkCanvasLimits(595, 842, 2.0); // 1190 x 1684 = ~2M pixels
    expect(clamped).toBe(false);
    expect(safeScale).toBe(2.0);
    expect(pixelCount).toBeLessThan(SAFARI_CANVAS_MAX_PIXELS);
  });

  it('clamps scale when page dimensions or pixel count exceed Safari 16.7M limit', () => {
    // 3000 x 3000 at scale 2.0 -> 6000 x 6000 = 36M pixels (exceeds 16.7M limit and 4096 dim limit)
    const { safeScale, clamped, pixelCount } = checkCanvasLimits(3000, 3000, 2.0);
    expect(clamped).toBe(true);
    expect(safeScale).toBeLessThan(2.0);
    expect(pixelCount).toBeLessThanOrEqual(SAFARI_CANVAS_MAX_PIXELS);
    expect(3000 * safeScale).toBeLessThanOrEqual(SAFARI_CANVAS_MAX_DIMENSION);
  });

  it('returns valid hardware capability diagnostics', () => {
    const info = getDeviceMemoryInfo();
    expect(typeof info.hardwareConcurrency).toBe('number');
    expect(typeof info.isLowMemoryDevice).toBe('boolean');
    expect(typeof info.isMobile).toBe('boolean');
  });

  it('evaluates safe settings without triggering warnings for small files', () => {
    const assessment = evaluateCapacityGuardrail({
      pageCount: 3,
      width: 595,
      height: 842,
      requestedPreset: 'recommended',
    });
    expect(assessment.adjustedDpi).toBe(150);
    expect(assessment.userNotice).toBeUndefined();
  });

  it('automatically triggers lighter preset and user notice for heavy documents', () => {
    const assessment = evaluateCapacityGuardrail({
      pageCount: 150, // very large document
      width: 595,
      height: 842,
      requestedPreset: 'light',
    });
    expect(assessment.isRisky).toBe(true);
    expect(assessment.userNotice).toBe('Using a lighter setting so your device can handle this file');
    expect(['strong', 'maximum']).toContain(assessment.recommendedPreset);
    expect(assessment.adjustedDpi).toBeLessThanOrEqual(110);
  });
});

