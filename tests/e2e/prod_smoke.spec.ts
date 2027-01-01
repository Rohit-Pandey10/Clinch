import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';

const ALL_ROUTES = [
  { path: '/', titleExpected: /Clinch/i },
  { path: '/merge-pdf', titleExpected: /Merge.*PDF/i },
  { path: '/split-pdf', titleExpected: /Split.*PDF/i },
  { path: '/compress-pdf', titleExpected: /Compress.*PDF/i },
  { path: '/pdf-to-jpg', titleExpected: /PDF to JPG/i },
  { path: '/jpg-to-pdf', titleExpected: /JPG.*PDF/i },
  { path: '/rotate-pdf', titleExpected: /Rotate.*PDF/i },
  { path: '/organize-pdf', titleExpected: /Organize.*PDF/i },
  { path: '/delete-pages', titleExpected: /Delete.*Pages/i },
  { path: '/extract-pages', titleExpected: /Extract.*Pages/i },
  { path: '/add-page-numbers', titleExpected: /Page Numbers/i },
  { path: '/watermark', titleExpected: /Watermark/i },
  { path: '/pdf-to-word', titleExpected: /PDF to Word/i },
  { path: '/word-to-pdf', titleExpected: /Word.*PDF/i },
  { path: '/excel-to-pdf', titleExpected: /Excel.*PDF/i },
  { path: '/powerpoint-to-pdf', titleExpected: /PowerPoint.*PDF/i },
  { path: '/add-text', titleExpected: /Add Text/i },
  { path: '/crop-pdf', titleExpected: /Crop.*PDF/i },
  { path: '/metadata', titleExpected: /Metadata/i },
  { path: '/ocr-pdf', titleExpected: /OCR/i },
  { path: '/protect-pdf', titleExpected: /Protect.*PDF/i },
  { path: '/unlock-pdf', titleExpected: /Unlock.*PDF/i },
  { path: '/privacy', titleExpected: /Privacy/i }
];

test.describe('Production Smoke Test Suite', () => {
  for (const { path, titleExpected } of ALL_ROUTES) {
    test(`Route ${path}: direct load has content, valid title, and zero errors`, async ({ page }) => {
      const pageErrors: Error[] = [];
      const consoleErrors: string[] = [];

      page.on('pageerror', (err) => pageErrors.push(err));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      const response = await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle', timeout: 30000 });
      expect(response?.status()).toBe(200);

      // Verify title is set and not 404
      const title = await page.title();
      expect(title).toMatch(titleExpected);
      expect(title).not.toContain('404');

      // Verify main content region is visible and non-empty
      const main = page.locator('main');
      await expect(main).toBeVisible();
      const text = (await main.innerText()).trim();
      expect(text.length).toBeGreaterThan(10);

      // Verify no runtime crashes
      expect(pageErrors).toEqual([]);
    });
  }

  test('Service Worker navigation & reload verification on deep routes', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    // 1. Visit root to register SW
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toBeVisible();

    // 2. Direct navigate to /organize-pdf and reload
    const organizeRes = await page.goto(`${BASE_URL}/organize-pdf`, { waitUntil: 'networkidle' });
    expect(organizeRes?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();

    const reloadRes = await page.reload({ waitUntil: 'networkidle' });
    expect(reloadRes?.status()).toBe(200);
    expect(await page.title()).toMatch(/Organize.*PDF/i);
    await expect(page.locator('main')).toBeVisible();

    await context.close();
  });

  test('Chunk load recovery: unregisters SW, clears caches, and recovers cleanly', async ({ browser }) => {
    // Fresh context with context-level routing
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    let intercepted = false;
    await context.route('**/*OCRPDF*.js', async (route) => {
      if (!intercepted) {
        intercepted = true;
        await route.abort('failed');
      } else {
        await route.continue();
      }
    });

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });

    // Client-side navigate to /ocr-pdf
    const link = page.locator('main a[href="/ocr-pdf"]').first();
    await link.click();

    // After retry/reload, page recovers cleanly and loads OCR tool
    await expect(page).toHaveTitle(/OCR/i, { timeout: 15000 });
    await expect(page.locator('main')).toBeVisible();

    await context.close();
  });

  test('ErrorBoundary fallback prevents blank screen when an unrecoverable crash occurs', async ({ page }) => {
    await page.goto(`${BASE_URL}/_test-crash?test=1`, { waitUntil: 'domcontentloaded' });

    // The ErrorBoundary fallback must render visibly with "Something went wrong. Reload"
    await expect(page.getByText('Something went wrong. Reload')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Reload Application/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Return to Home/i })).toBeVisible();
  });
});
