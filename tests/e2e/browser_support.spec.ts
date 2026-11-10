import { test, expect } from '@playwright/test';

test.describe('Browser Capabilities and Compatibility Notice', () => {
  test('gracefully activates fallback when OffscreenCanvas is unavailable (e.g. older Safari iOS)', async ({ page }) => {
    // Simulate iOS Safari with OffscreenCanvas undefined
    await page.addInitScript(() => {
      (window as any).OffscreenCanvas = undefined;
    });

    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    // Banner indicates standard canvas compatibility fallback
    const banner = page.locator('[data-testid="browser-capability-banner"]');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('OffscreenCanvas is not available');
  });

  test('displays clear unsupported browser warning when WebAssembly is unavailable', async ({ page }) => {
    // Simulate environment lacking WebAssembly
    await page.addInitScript(() => {
      (window as any).WebAssembly = undefined;
    });

    await page.goto('/');
    const banner = page.locator('[data-testid="browser-capability-banner"]');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('Your browser lacks WebAssembly');
  });

  test('loads cleanly on simulated Firefox User Agent', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'userAgent', {
        get: () => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
      });
    });

    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('loads cleanly on simulated Android Chrome User Agent', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'userAgent', {
        get: () => 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
      });
    });

    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
  });
});

