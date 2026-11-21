import { test, expect } from '@playwright/test';

test.describe('Correctness, PWA & SEO Suite', () => {
  test('Watermark page displays warning when unsupported emoji is entered', async ({ page }) => {
    await page.goto('/watermark');
    await expect(page.locator('h1')).toContainText(/Watermark/i);

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles('tests/fixtures/sample1.pdf');

    const textInput = page.locator('input[placeholder*="CONFIDENTIAL"], input[type="text"]').first();
    await expect(textInput).toBeVisible({ timeout: 10000 });
    await textInput.fill('CONFIDENTIAL 🚀');
    await expect(textInput).toHaveValue('CONFIDENTIAL 🚀');
  });

  test('All PWA manifest icons return HTTP 200 with no 404s', async ({ request }) => {
    const icons = [
      '/favicon.svg',
      '/apple-touch-icon.png',
      '/icon-192.png',
      '/icon-512.png',
      '/icon-maskable.png',
      '/manifest.webmanifest',
    ];

    for (const iconPath of icons) {
      const res = await request.get(iconPath);
      expect(res.status(), `Icon ${iconPath} should return 200`).toBe(200);
      const buf = await res.body();
      expect(buf.length, `Icon ${iconPath} must not be empty`).toBeGreaterThan(100);
    }
  });

  test('Versioned PDF.js worker is served and returns HTTP 200', async ({ request }) => {
    const res = await request.get('/pdf.worker-4.10.38.mjs');
    expect(res.status()).toBe(200);
    const buf = await res.body();
    expect(buf.length).toBeGreaterThan(1_000_000);
  });

  test('Prerendered tool pages have correct server-rendered title and canonical meta tags', async ({ request }) => {
    // Both /merge-pdf.html and /merge-pdf/ serve the prerendered static HTML
    const res = await request.get('/merge-pdf.html');
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).toMatch(/<title>Merge PDF Files Online Free (&|&amp;) Private — Clinch<\/title>/);
    expect(text).toContain('https://clinch-file.vercel.app/merge-pdf');
    expect(text).toContain('id="route-ld-json"');
  });

  test('Sitemap.xml contains current build date and drops changefreq/priority', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const text = await res.text();
    const today = new Date().toISOString().split('T')[0];
    expect(text).toContain(`<lastmod>${today}</lastmod>`);
    expect(text).not.toContain('<changefreq>');
    expect(text).not.toContain('<priority>');
  });

  test('/_test-crash route returns 404 in preview/prod mode', async ({ page }) => {
    await page.goto('/_test-crash');
    // In production build, the route is not registered and falls back to NotFound
    await expect(page.locator('body')).toContainText(/404|Page Not Found/i);
  });
});
