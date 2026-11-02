import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, '../../docs/screenshots');

test.describe('Live Production Verification Suite', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(OUT_DIR)) {
      fs.mkdirSync(OUT_DIR, { recursive: true });
    }
  });

  test('Verify and capture Live Home (1440x900)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Check Spotlight exists, is visible without interaction, and centered
    const searchInput = page.getByPlaceholder('Search for a PDF tool or describe a task');
    await expect(searchInput).toBeVisible();
    await expect(page.getByText('What would you like to do?')).toBeVisible();

    // Check all 21 tools in the grid
    const toolCards = page.locator('main a[href^="/"]');
    expect(await toolCards.count()).toBe(21);

    const outPath = path.join(OUT_DIR, 'live_home.png');
    await page.screenshot({ path: outPath, fullPage: false });
    expect(fs.existsSync(outPath)).toBe(true);
  });

  test('Verify and capture Live Home with "comp" typed (1440x900)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const searchInput = page.getByPlaceholder('Search for a PDF tool or describe a task');
    await searchInput.fill('comp');

    // Verify connected results panel with Top Hit
    await expect(page.getByText('Top Hit')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Compress PDF' })).toBeVisible();
    await expect(page.getByText('Open', { exact: true })).toBeVisible();

    const outPath = path.join(OUT_DIR, 'live_home_search_comp.png');
    await page.screenshot({ path: outPath, fullPage: false });
    expect(fs.existsSync(outPath)).toBe(true);
  });

  test('Verify and capture Live Merge Page (1440x900)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/merge-pdf');

    await expect(page.getByRole('heading', { name: 'Merge PDF' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Choose Files', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to all tools' })).toBeVisible();

    const outPath = path.join(OUT_DIR, 'live_merge.png');
    await page.screenshot({ path: outPath, fullPage: false });
    expect(fs.existsSync(outPath)).toBe(true);
  });
});
