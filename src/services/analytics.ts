/**
 * Optional cookieless self-hosted counter for page views and completed-tool events ONLY.
 *
 * STRICT PRIVACY GUARANTEES:
 * 1. Default is OFF (disabled).
 * 2. Never tracks file names, file contents, file sizes, or personal data.
 * 3. Never sets cookies, local storage tracking tokens, or fingerprint identifiers.
 * 4. Only tracks aggregate event counts (e.g. "Compress PDF completed") if explicitly enabled.
 */

export interface AnalyticsEvent {
  type: 'page_view' | 'tool_completed';
  toolId?: string;
  timestamp: number;
}

/**
 * Analytics is strictly disabled by default unless explicitly configured and approved.
 */
export function isAnalyticsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return import.meta.env.VITE_ENABLE_ANALYTICS === 'true';
}

/**
 * Optional page view counter (no-op by default).
 */
export function trackPageView(path: string): void {
  if (!isAnalyticsEnabled()) return;

  try {
    // Sanitized path without query params or sensitive hashes
    const sanitizedPath = path.split('?')[0].split('#')[0];
    const event: AnalyticsEvent = {
      type: 'page_view',
      toolId: sanitizedPath,
      timestamp: Date.now(),
    };
    // Self-hosted endpoint could be called here via navigator.sendBeacon
    if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
      // In a self-hosted setup: navigator.sendBeacon('/api/count', JSON.stringify(event));
    }
  } catch {
    // Fail silent
  }
}

/**
 * Optional completed tool event counter (no-op by default).
 * NEVER accepts file names or file data.
 */
export function trackToolCompleted(toolId: string): void {
  if (!isAnalyticsEnabled()) return;

  try {
    const event: AnalyticsEvent = {
      type: 'tool_completed',
      toolId,
      timestamp: Date.now(),
    };
    if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
      // In a self-hosted setup: navigator.sendBeacon('/api/count', JSON.stringify(event));
    }
  } catch {
    // Fail silent
  }
}

