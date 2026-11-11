import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { TOOLS } from '../../src/data/tools';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');
const OUTPUT_DIR = path.resolve(__dirname, '../../review-output/typography-pass');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(path.join(OUTPUT_DIR, 'tools_empty_light'), { recursive: true });
fs.mkdirSync(path.join(OUTPUT_DIR, 'tools_empty_dark'), { recursive: true });

test.describe('Section 6: Verification 2x Screenshots Suite', () => {
  test.setTimeout(180000);

  const viewports = [
    { name: 'laptop', width: 1440, height: 900 },
    { name: 'phone', width: 390, height: 844 },
  ];

  const themes = ['light', 'dark'] as const;

  for (const vp of viewports) {
    for (const theme of themes) {
      test(`Core Screens: ${vp.name} (${theme})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.emulateMedia({ colorScheme: theme });
        await page.addInitScript((mode) => {
          localStorage.setItem('paperforge-theme-mode', mode);
          localStorage.setItem('paperforge-theme', mode);
          if (mode === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);

        const applyThemeClass = async () => {
          if (theme === 'dark') {
            await page.evaluate(() => document.documentElement.classList.add('dark'));
          } else {
            await page.evaluate(() => document.documentElement.classList.remove('dark'));
          }
        };

        // 1. Home
        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await applyThemeClass();
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `01_home_${vp.name}_${theme}.png`),
        });

        // 2. Rotate (empty)
        await page.goto('/rotate-pdf');
        await page.waitForLoadState('networkidle');
        await applyThemeClass();
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `02_rotate_empty_${vp.name}_${theme}.png`),
        });

        // 3. Rotate (loaded)
        const fileInput = page.locator('input[type="file"]').first();
        await fileInput.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));
        await expect(page.locator('text=sample1.pdf').first()).toBeVisible({ timeout: 10000 });
        await page.waitForTimeout(300);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `03_rotate_loaded_${vp.name}_${theme}.png`),
        });

        // 4. Rotate (result)
        const saveRotatedBtn = page.locator('button:has-text("Save Rotated PDF")').first();
        if (await saveRotatedBtn.isVisible()) {
          await saveRotatedBtn.click();
          await expect(page.locator('text=Document ready').first()).toBeVisible({ timeout: 15000 });
          await page.waitForTimeout(200);
          await page.screenshot({
            path: path.join(OUTPUT_DIR, `04_rotate_result_${vp.name}_${theme}.png`),
          });
        }

        // 5. Metadata (empty)
        await page.goto('/metadata');
        await page.waitForLoadState('networkidle');
        await applyThemeClass();
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `05_metadata_empty_${vp.name}_${theme}.png`),
        });

        // 6. Merge (loaded)
        await page.goto('/merge-pdf');
        await page.waitForLoadState('networkidle');
        await applyThemeClass();
        const mergeInput = page.locator('input[type="file"]').first();
        await mergeInput.setInputFiles([
          path.join(FIXTURES_DIR, 'sample1.pdf'),
          path.join(FIXTURES_DIR, 'sample2.pdf'),
        ]);
        await expect(page.locator('text=sample1.pdf').first()).toBeVisible({ timeout: 10000 });
        await page.waitForTimeout(300);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `06_merge_loaded_${vp.name}_${theme}.png`),
        });

        // 7. Compress (result)
        await page.goto('/compress-pdf');
        await page.waitForLoadState('networkidle');
        await applyThemeClass();
        const compInput = page.locator('input[type="file"]').first();
        await compInput.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));
        await expect(page.locator('button:has-text("Compress PDF")').first()).toBeVisible({ timeout: 10000 });
        await page.locator('button:has-text("Compress PDF")').first().click();
        await expect(page.locator('button:has-text("Download")').first()).toBeVisible({ timeout: 25000 });
        await page.waitForTimeout(300);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `07_compress_result_${vp.name}_${theme}.png`),
        });

        // 8. Compress (error) - load corrupted file and click Compress
        await page.goto('/compress-pdf');
        await page.waitForLoadState('networkidle');
        await applyThemeClass();
        const compErrorInput = page.locator('input[type="file"]').first();
        await compErrorInput.setInputFiles(path.join(FIXTURES_DIR, 'corrupted.pdf'));
        await expect(page.locator('button:has-text("Compress PDF")').first()).toBeVisible({ timeout: 10000 });
        await page.locator('button:has-text("Compress PDF")').first().click();
        await expect(page.locator('[role="alert"]').first()).toBeVisible({ timeout: 15000 });
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `08_compress_error_${vp.name}_${theme}.png`),
        });

        // 9. Privacy (reading page)
        await page.goto('/privacy');
        await page.waitForLoadState('networkidle');
        await applyThemeClass();
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `09_privacy_${vp.name}_${theme}.png`),
        });
      });
    }
  }

  // 10. Contact Sheet of all 21 empty states in both themes
  for (const theme of themes) {
    test(`Capture All 21 Empty States (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript((mode) => {
        localStorage.setItem('paperforge-theme-mode', mode);
        localStorage.setItem('paperforge-theme', mode);
        if (mode === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }, theme);

      const targetSubdir = theme === 'dark' ? 'tools_empty_dark' : 'tools_empty_light';

      for (let i = 0; i < TOOLS.length; i++) {
        const tool = TOOLS[i];
        await page.goto(tool.path);
        await page.waitForLoadState('networkidle');
        if (theme === 'dark') {
          await page.evaluate(() => document.documentElement.classList.add('dark'));
        } else {
          await page.evaluate(() => document.documentElement.classList.remove('dark'));
        }
        await page.waitForTimeout(150);

        const filename = `${String(i + 1).padStart(2, '0')}_${tool.id}_${theme}.png`;
        await page.screenshot({
          path: path.join(OUTPUT_DIR, targetSubdir, filename),
        });
      }
    });
  }
});
