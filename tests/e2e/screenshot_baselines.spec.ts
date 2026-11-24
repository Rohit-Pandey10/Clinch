import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Guard 4: Visual Regression Baselines (toHaveScreenshot)', () => {
  const themes = ['light', 'dark'] as const;
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    for (const theme of themes) {
      test.describe(`${vp.name} (${theme})`, () => {
        test.beforeEach(async ({ page }) => {
          await page.emulateMedia({ colorScheme: theme });
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.addInitScript((mode) => {
            localStorage.setItem('clinch-theme-mode', mode);
            localStorage.setItem('clinch-theme', mode);
            if (mode === 'dark') {
              document.documentElement.classList.add('dark');
            } else {
              document.documentElement.classList.remove('dark');
            }
          }, theme);
        });

        // 1. Home
        test('Home', async ({ page }) => {
          await page.goto('/');
          await page.waitForLoadState('domcontentloaded');
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
          await page.waitForTimeout(200);
          await expect(page).toHaveScreenshot(`baseline-home-${vp.name}-${theme}.png`, {
            maxDiffPixelRatio: 0.05,
          });
        });

        // 2. Search open
        test('Search open', async ({ page }) => {
          await page.goto('/');
          await page.waitForLoadState('domcontentloaded');
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
          const searchInput = page.locator('[data-testid="spotlight-search-input"]').first();
          if (await searchInput.isVisible()) {
            await searchInput.click();
            await page.waitForTimeout(300);
          }
          await expect(page).toHaveScreenshot(`baseline-search-open-${vp.name}-${theme}.png`, {
            maxDiffPixelRatio: 0.05,
          });
        });

        // 3. Rotate (empty)
        test('Rotate (empty)', async ({ page }) => {
          await page.goto('/rotate-pdf');
          await page.waitForLoadState('domcontentloaded');
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
          await expect(page.locator('h1')).toHaveText('Rotate PDF');
          await page.waitForTimeout(200);
          await expect(page).toHaveScreenshot(`baseline-rotate-empty-${vp.name}-${theme}.png`, {
            maxDiffPixelRatio: 0.05,
          });
        });

        // 4. Merge (loaded)
        test('Merge (loaded)', async ({ page }) => {
          await page.goto('/merge-pdf');
          await page.waitForLoadState('domcontentloaded');
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
          const fileInput = page.locator('input[type="file"]').first();
          await fileInput.setInputFiles([
            path.join(FIXTURES_DIR, 'sample1.pdf'),
            path.join(FIXTURES_DIR, 'sample2.pdf'),
          ]);
          await expect(page.locator('text=sample1.pdf').first()).toBeVisible({ timeout: 5000 });
          await expect(page.locator('text=sample2.pdf').first()).toBeVisible({ timeout: 5000 });
          await page.waitForTimeout(300);
          await expect(page).toHaveScreenshot(`baseline-merge-loaded-${vp.name}-${theme}.png`, {
            maxDiffPixelRatio: 0.05,
          });
        });

        // 5. Compress (processing)
        test('Compress (processing)', async ({ page }) => {
          test.setTimeout(45000);
          await page.goto('/compress-pdf');
          await page.waitForLoadState('domcontentloaded');
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
          const fileInput = page.locator('input[type="file"]').first();
          await fileInput.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));
          await expect(page.locator('button:has-text("Compress PDF")').first()).toBeVisible({ timeout: 5000 });
          await page.locator('button:has-text("Compress PDF")').first().click();
          // Verify progressbar appears
          await expect(page.locator('[role="progressbar"]').first()).toBeVisible({ timeout: 5000 });
          await expect(page).toHaveScreenshot(`baseline-compress-processing-${vp.name}-${theme}.png`, {
            maxDiffPixelRatio: 0.1,
          });
        });

        // 6. Compress (result)
        test('Compress (result)', async ({ page }) => {
          test.setTimeout(45000);
          await page.goto('/compress-pdf');
          await page.waitForLoadState('domcontentloaded');
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
          const fileInput = page.locator('input[type="file"]').first();
          await fileInput.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));
          await expect(page.locator('button:has-text("Compress PDF")').first()).toBeVisible({ timeout: 5000 });
          await page.locator('button:has-text("Compress PDF")').first().click();
          await expect(page.locator('button:has-text("Download")').first()).toBeVisible({ timeout: 25000 });
          await page.waitForTimeout(300);
          await expect(page).toHaveScreenshot(`baseline-compress-result-${vp.name}-${theme}.png`, {
            maxDiffPixelRatio: 0.05,
          });
        });

        // 7. Error sheet
        test('Error sheet', async ({ page }) => {
          await page.goto('/merge-pdf');
          await page.waitForLoadState('domcontentloaded');
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
          const fileInput = page.locator('input[type="file"]').first();
          await fileInput.setInputFiles({
            name: 'corrupted-document.pdf',
            mimeType: 'application/pdf',
            buffer: Buffer.from('NOT A VALID PDF FILE HEADER CONTENT'),
          });
          await expect(page.locator('[data-testid="error-code-badge"]').first()).toBeVisible({ timeout: 5000 });
          await page.waitForTimeout(300);
          await expect(page).toHaveScreenshot(`baseline-error-sheet-${vp.name}-${theme}.png`, {
            maxDiffPixelRatio: 0.05,
          });
        });
      });
    }
  }
});
