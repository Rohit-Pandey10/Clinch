import { LOCAL_LIMITS } from '../config/limits';

/**
 * Capacity Guardrails for weak devices, mobile devices, and Safari canvas memory limits.
 * Protects against OOM crashes on weak hardware and silent canvas failures on iOS/Safari.
 */

export const SAFARI_CANVAS_MAX_PIXELS = 16_777_216; // 16.7M pixels (e.g. 4096 x 4096)
export const SAFARI_CANVAS_MAX_DIMENSION = 4096;

export interface DeviceMemoryInfo {
  deviceMemoryGB?: number;
  hardwareConcurrency: number;
  isLowMemoryDevice: boolean;
  isMobile: boolean;
}

/**
 * Estimates uncompressed RGBA pixel memory for rasterizing pages.
 * memoryBytes = pages * (width * scale) * (height * scale) * 4
 */
export function estimateRasterMemory(
  pages: number,
  width: number,
  height: number,
  scale: number
): number {
  const pixelWidth = Math.max(1, Math.round(width * scale));
  const pixelHeight = Math.max(1, Math.round(height * scale));
  return Math.round(pages * pixelWidth * pixelHeight * 4);
}

/**
 * Checks whether rendering at the specified scale exceeds Safari/iOS ~16.7M pixel limit
 * or max dimension limit (4096px). Clamps scale to safe threshold.
 */
export function checkCanvasLimits(
  width: number,
  height: number,
  scale: number
): { safeScale: number; clamped: boolean; pixelCount: number } {
  const targetW = width * scale;
  const targetH = height * scale;
  const pixelCount = targetW * targetH;

  const exceedsDim = targetW > SAFARI_CANVAS_MAX_DIMENSION || targetH > SAFARI_CANVAS_MAX_DIMENSION;
  const exceedsArea = pixelCount > SAFARI_CANVAS_MAX_PIXELS;

  if (exceedsDim || exceedsArea) {
    const maxDim = Math.max(width, height);
    const dimScale = (SAFARI_CANVAS_MAX_DIMENSION - 16) / maxDim;
    const areaScale = Math.sqrt((SAFARI_CANVAS_MAX_PIXELS - 100_000) / (width * height));
    const safeScale = Math.min(scale, dimScale, areaScale);
    return {
      safeScale: Math.max(0.2, Number(safeScale.toFixed(2))),
      clamped: true,
      pixelCount: Math.round((width * safeScale) * (height * safeScale)),
    };
  }

  return {
    safeScale: scale,
    clamped: false,
    pixelCount: Math.round(pixelCount),
  };
}

/**
 * Detects device hardware profile and memory constraints safely.
 */
export function getDeviceMemoryInfo(): DeviceMemoryInfo {
  let deviceMemoryGB: number | undefined;
  if (typeof navigator !== 'undefined' && 'deviceMemory' in navigator) {
    deviceMemoryGB = (navigator as any).deviceMemory;
  }

  const hardwareConcurrency = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
  const userAgent = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const isMobile = /iPhone|iPad|iPod|Android|Mobile/i.test(userAgent);

  // Consider low memory if explicitly <= 4GB, or mobile/tablet, or concurrency <= 4
  const isLowMemoryDevice = (deviceMemoryGB !== undefined && deviceMemoryGB <= 4) || (isMobile && (deviceMemoryGB === undefined || deviceMemoryGB <= 4));

  return {
    deviceMemoryGB,
    hardwareConcurrency,
    isLowMemoryDevice,
    isMobile,
  };
}

export interface CapacityGuardrailAssessment {
  isRisky: boolean;
  recommendedPreset: 'light' | 'recommended' | 'strong' | 'maximum';
  adjustedDpi: number;
  adjustedScale: number;
  userNotice?: string;
  estimatedMemoryBytes: number;
}

/**
 * Evaluates memory safety before heavy operations (Compress raster, PDF to JPG, OCR).
 * If risky, automatically provides lighter settings with a clear explanation:
 * "Using a lighter setting so your device can handle this file".
 */
export function evaluateCapacityGuardrail(options: {
  pageCount: number;
  width?: number;
  height?: number;
  requestedPreset?: 'light' | 'recommended' | 'strong' | 'maximum';
  requestedDpi?: number;
  requestedScale?: number;
}): CapacityGuardrailAssessment {
  const {
    pageCount,
    width = 595, // standard A4 width at 72 DPI
    height = 842, // standard A4 height at 72 DPI
    requestedPreset = 'recommended',
    requestedDpi,
    requestedScale,
  } = options;

  const deviceInfo = getDeviceMemoryInfo();

  const baseDpi = requestedDpi ?? (
    requestedPreset === 'light' ? 200 :
    requestedPreset === 'recommended' ? 150 :
    requestedPreset === 'strong' ? 110 : 96
  );

  const initialScale = requestedScale ?? (baseDpi / 72);
  const canvasCheck = checkCanvasLimits(width, height, initialScale);

  let finalScale = canvasCheck.safeScale;
  let finalDpi = Math.round(finalScale * 72);
  let recommendedPreset = requestedPreset;
  let isRisky = canvasCheck.clamped;

  // Single page canvas memory
  const perCanvasBytes = (width * finalScale) * (height * finalScale) * 4;
  // Total raster memory if not chunked / held in buffers
  const estimatedMemoryBytes = Math.round(perCanvasBytes * pageCount);

  // Memory limits based on device profile:
  // Low memory / mobile devices: 256 MB total or >25 pages at high DPI
  // Standard desktop devices: 1 GB total
  const memoryThreshold = deviceInfo.isLowMemoryDevice
    ? LOCAL_LIMITS.rasterMemoryLowBytes
    : LOCAL_LIMITS.rasterMemoryStandardBytes;

  if (
    estimatedMemoryBytes > memoryThreshold ||
    (deviceInfo.isLowMemoryDevice &&
      pageCount > LOCAL_LIMITS.rasterLowMemoryPageThreshold &&
      requestedPreset !== 'maximum')
  ) {
    isRisky = true;
    if (requestedPreset === 'light' || requestedPreset === 'recommended') {
      recommendedPreset = deviceInfo.isLowMemoryDevice ? 'maximum' : 'strong';
      finalDpi = recommendedPreset === 'maximum' ? 96 : 110;
      finalScale = finalDpi / 72;
    }
  }

  const userNotice = isRisky
    ? 'Using a lighter setting so your device can handle this file'
    : undefined;

  return {
    isRisky,
    recommendedPreset,
    adjustedDpi: finalDpi,
    adjustedScale: Number(finalScale.toFixed(2)),
    userNotice,
    estimatedMemoryBytes: Math.round((width * finalScale) * (height * finalScale) * 4 * pageCount),
  };
}

