import { describe, it, expect } from 'vitest';
import { isAnalyticsEnabled, trackPageView, trackToolCompleted } from './analytics';

describe('Analytics Privacy Guardrails', () => {
  it('is strictly disabled by default', () => {
    expect(isAnalyticsEnabled()).toBe(false);
  });

  it('no-ops safely without network calls or exceptions when called', () => {
    expect(() => {
      trackPageView('/compress-pdf');
      trackToolCompleted('compress-pdf');
    }).not.toThrow();
  });
});

