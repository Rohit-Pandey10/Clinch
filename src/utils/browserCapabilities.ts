/**
 * Browser capability detection and graceful fallbacks.
 * Checks for OffscreenCanvas, WebAssembly, and Web Worker modules.
 */

export interface BrowserCapabilityReport {
  isFullySupported: boolean;
  hasOffscreenCanvas: boolean;
  hasWebAssembly: boolean;
  hasWebWorkers: boolean;
  missingFeatures: string[];
  fallbackActive: boolean;
  noticeMessage?: string;
}

export function supportsOffscreenCanvas(): boolean {
  return typeof OffscreenCanvas !== 'undefined';
}

export function supportsWebAssembly(): boolean {
  try {
    return typeof WebAssembly !== 'undefined' && typeof WebAssembly.instantiate === 'function';
  } catch {
    return false;
  }
}

export function supportsWebWorkers(): boolean {
  return typeof Worker !== 'undefined';
}

/**
 * Checks all runtime capabilities and determines whether the app can run natively
 * or if graceful fallbacks (e.g. standard DOM canvas) or warning notices are needed.
 */
export function checkBrowserCapabilities(): BrowserCapabilityReport {
  const hasOffscreenCanvas = supportsOffscreenCanvas();
  const hasWebAssembly = supportsWebAssembly();
  const hasWebWorkers = supportsWebWorkers();

  const missingFeatures: string[] = [];
  if (!hasOffscreenCanvas) missingFeatures.push('OffscreenCanvas');
  if (!hasWebAssembly) missingFeatures.push('WebAssembly');
  if (!hasWebWorkers) missingFeatures.push('Web Workers');

  // OffscreenCanvas is non-fatal because PaperForge gracefully falls back to document.createElement('canvas')
  const fallbackActive = !hasOffscreenCanvas && typeof document !== 'undefined';

  // Critical features: WebAssembly or Web Workers
  const criticalMissing = !hasWebAssembly || !hasWebWorkers;

  let noticeMessage: string | undefined;
  if (criticalMissing) {
    noticeMessage = 'Your browser lacks WebAssembly or Web Worker support required for local in-memory PDF processing. Please use modern Safari 16.4+, Chrome 80+, or Firefox 100+.';
  } else if (!hasOffscreenCanvas) {
    noticeMessage = 'OffscreenCanvas is not available on this browser. PaperForge is running in standard canvas fallback mode.';
  }

  return {
    isFullySupported: !criticalMissing && hasOffscreenCanvas,
    hasOffscreenCanvas,
    hasWebAssembly,
    hasWebWorkers,
    missingFeatures,
    fallbackActive,
    noticeMessage,
  };
}

