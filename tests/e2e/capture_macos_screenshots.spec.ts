import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');
const OUT_DIR = path.resolve(__dirname, '../../docs/screenshots');

const VIEWPORTS = [
  { name: '1440px', width: 1440, height: 900 },
  { name: '900px', width: 900, height: 800 },
  { name: '390px', width: 390, height: 844 },
];

const THEMES: ('light' | 'dark')[] = ['light', 'dark'];

test.describe('macOS Redesign Screenshot Capture Suite', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(OUT_DIR)) {
      fs.mkdirSync(OUT_DIR, { recursive: true });
    }
  });

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      test(`Capture Home (${theme}, ${vp.name})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/');
        await page.evaluate((t) => {
          localStorage.setItem('paperforge-theme', t);
          localStorage.setItem('paperforge-theme-mode', t);
          if (t === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);
        await page.reload();
        await expect(page.locator('main')).toBeVisible();

        const outPath = path.join(OUT_DIR, `home_${theme}_${vp.name}.png`);
        await page.screenshot({ path: outPath, fullPage: false });
        expect(fs.existsSync(outPath)).toBe(true);
      });

      test(`Capture Home Search 'comp' (${theme}, ${vp.name})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/');
        await page.evaluate((t) => {
          localStorage.setItem('paperforge-theme', t);
          localStorage.setItem('paperforge-theme-mode', t);
          if (t === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);
        await page.reload();
        
        const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
        await searchInput.focus();
        await searchInput.fill('comp');
        await expect(page.locator('[role="option"]').first()).toBeVisible();

        const outPath = path.join(OUT_DIR, `home_search_comp_${theme}_${vp.name}.png`);
        await page.screenshot({ path: outPath, fullPage: false });
        expect(fs.existsSync(outPath)).toBe(true);
      });

      test(`Capture Home Search 'rotate' (${theme}, ${vp.name})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/');
        await page.evaluate((t) => {
          localStorage.setItem('paperforge-theme', t);
          localStorage.setItem('paperforge-theme-mode', t);
          if (t === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);
        await page.reload();
        
        const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
        await searchInput.focus();
        await searchInput.fill('rotate');
        await expect(page.locator('[role="option"]').first()).toBeVisible();

        const outPath = path.join(OUT_DIR, `home_search_rotate_${theme}_${vp.name}.png`);
        await page.screenshot({ path: outPath, fullPage: false });
        expect(fs.existsSync(outPath)).toBe(true);
      });

      test(`Capture Merge PDF (${theme}, ${vp.name})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/merge-pdf');
        await page.evaluate((t) => {
          localStorage.setItem('paperforge-theme', t);
          localStorage.setItem('paperforge-theme-mode', t);
          if (t === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);
        await page.reload();
        await expect(page.locator('main')).toBeVisible();

        const outPath = path.join(OUT_DIR, `merge_${theme}_${vp.name}.png`);
        await page.screenshot({ path: outPath, fullPage: false });
        expect(fs.existsSync(outPath)).toBe(true);
      });

      test(`Capture Compress PDF (${theme}, ${vp.name})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/compress-pdf');
        await page.evaluate((t) => {
          localStorage.setItem('paperforge-theme', t);
          localStorage.setItem('paperforge-theme-mode', t);
          if (t === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);
        await page.reload();
        await expect(page.locator('main')).toBeVisible();

        const outPath = path.join(OUT_DIR, `compress_${theme}_${vp.name}.png`);
        await page.screenshot({ path: outPath, fullPage: false });
        expect(fs.existsSync(outPath)).toBe(true);
      });

      test(`Capture Settings-heavy Watermark (${theme}, ${vp.name})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/watermark');
        await page.evaluate((t) => {
          localStorage.setItem('paperforge-theme', t);
          localStorage.setItem('paperforge-theme-mode', t);
          if (t === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);
        await page.reload();

        // Upload sample PDF to enter settings state
        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));
        await expect(page.locator('input[placeholder*="CONFIDENTIAL"], input[type="text"]').first()).toBeVisible();

        const outPath = path.join(OUT_DIR, `watermark_settings_${theme}_${vp.name}.png`);
        await page.screenshot({ path: outPath, fullPage: false });
        expect(fs.existsSync(outPath)).toBe(true);
      });
    }
  }
});

