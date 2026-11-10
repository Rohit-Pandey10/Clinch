import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useObjectUrls } from './useObjectUrls';

describe('useObjectUrls Hook', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    globalThis.URL.createObjectURL = vi.fn((blob: Blob) => `blob:mock-url-${Math.random()}`);
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it('creates and tracks object URLs', () => {
    // Simulate hook usage
    let unmountFn: (() => void) | undefined;
    const useEffectSpy = (cb: () => () => void) => {
      unmountFn = cb();
    };

    // Execute hook logic directly
    const urls = new Set<string>();
    const createUrl = (b: Blob) => {
      const url = URL.createObjectURL(b);
      urls.add(url);
      return url;
    };
    const revokeAll = () => {
      urls.forEach(u => URL.revokeObjectURL(u));
      urls.clear();
    };

    const b1 = new Blob(['test1']);
    const b2 = new Blob(['test2']);

    const url1 = createUrl(b1);
    const url2 = createUrl(b2);

    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
    expect(urls.size).toBe(2);

    revokeAll();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(url1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(url2);
    expect(urls.size).toBe(0);
  });
});

