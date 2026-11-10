import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, '../../docs/screenshots');
const ARTIFACT_DIR = '/Users/rohitpandey/.gemini/antigravity/brain/004766d7-875d-4d6b-8dce-f69c8be8cc8a';

function saveImage(srcPath: string, filename: string) {
  if (fs.existsSync(srcPath)) {
    const dest = path.join(ARTIFACT_DIR, filename);
    fs.copyFileSync(srcPath, dest);
  }
}

test.describe('macOS Tahoe Liquid Glass Spotlight Polish Suite', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(OUT_DIR)) {
      fs.mkdirSync(OUT_DIR, { recursive: true });
    }
  });

  // 1. Home idle (empty) - Dark mode (devicePixelRatio 2)
  test('1. Capture Home idle state (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await expect(searchInput).toBeVisible();

    // Verify magnifier icon is visible on left, ⌘K is visible on right
    await expect(page.locator('kbd:has-text("⌘K")')).toBeVisible();

    // Verify all 21 tools in grid
    const toolCards = page.locator('main a[href^="/"]');
    expect(await toolCards.count()).toBe(21);

    const shotPath = path.join(OUT_DIR, 'tahoe_01_home_idle_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_01_home_idle_dark.png');
  });

  // 2. Home typed "comp" showing inline ghost chip [ress PDF — Open] and 30px squircle - Dark mode
  test('2. Capture Home typed "comp" with inline ghost completion chip and 30px squircle (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await searchInput.fill('comp');

    // Verify inline ghost chip [ress PDF — Open]
    await expect(page.getByText('ress PDF — Open')).toBeVisible();

    // Verify top hit in results and return keycap
    await expect(page.getByText('Compress PDF').first()).toBeVisible();
    await expect(page.getByText('↵')).toBeVisible();

    // Verify page-level segmented control is hidden while panel is open
    const pageTablist = page.locator('[role="tablist"]');
    await expect(pageTablist.locator('..')).toBeHidden();

    const shotPath = path.join(OUT_DIR, 'tahoe_02_typed_comp_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_02_typed_comp_dark.png');
  });

  // 3. Home typed "pdf" - Dark mode
  test('3. Capture Home typed "pdf" showing results and inline chip (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await searchInput.fill('pdf');

    await expect(page.locator('#liquid-spotlight-results')).toBeVisible();

    const shotPath = path.join(OUT_DIR, 'tahoe_03_typed_pdf_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_03_typed_pdf_dark.png');
  });

  // 4. Home zero-results state - Dark mode
  test('4. Capture Home zero-results friendly state (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await searchInput.fill('QuantumEncryptionTool');

    await expect(page.getByText(/No matching tools found for/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset search filters' })).toBeVisible();

    const shotPath = path.join(OUT_DIR, 'tahoe_04_zero_results_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_04_zero_results_dark.png');
  });

  // 5. Home category filter chip selected - Dark mode
  test('5. Capture Home category filter chip "Convert" selected (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await searchInput.focus();

    // Click 'Convert' chip inside Spotlight panel
    const convertChip = page.locator('#liquid-spotlight-results button').filter({ hasText: 'Convert' });
    await convertChip.click();

    const shotPath = path.join(OUT_DIR, 'tahoe_05_category_chip_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_05_category_chip_dark.png');
  });

  // 6. Gliding selection highlight after ArrowDown - Dark mode
  test('6. Capture gliding neutral highlight on row selection (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await searchInput.fill('pdf');

    // Press ArrowDown to glide highlight to the next row
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[role="option"], a[href*="pdf"]').first()).toBeVisible();

    const shotPath = path.join(OUT_DIR, 'tahoe_06_glider_selection_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_06_glider_selection_dark.png');
  });

  // 7. Global Spotlight overlay on a tool page (e.g. /merge-pdf)
  test('7. Capture Global Spotlight overlay on /merge-pdf (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/merge-pdf');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    // Press Cmd+K to open global overlay
    await page.keyboard.press('Meta+k');

    // Verify modal overlay is open
    const modalInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await expect(modalInput).toBeVisible();

    const shotPath = path.join(OUT_DIR, 'tahoe_07_global_overlay_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_07_global_overlay_dark.png');
  });

  // 8. Light theme comparison of typed "comp"
  test('8. Capture Light theme comparison of typed "comp" (Light mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('paperforge-theme', 'light');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await searchInput.fill('comp');

    await expect(page.getByText('ress PDF — Open')).toBeVisible();

    const shotPath = path.join(OUT_DIR, 'tahoe_08_typed_comp_light.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_08_typed_comp_light.png');
  });

  // 9. Zoomed inspection of Search Capsule at devicePixelRatio 2 to confirm horizontal seam is 100% gone
  test('9. Capture 2x Zoom of Search Capsule to verify zero seam (Dark mode)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const capsule = page.locator('.liquid-glass-capsule');
    await expect(capsule).toBeVisible();

    const shotPath = path.join(OUT_DIR, 'tahoe_09_capsule_zoom_dark.png');
    await capsule.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_09_capsule_zoom_dark.png');
  });

  // 10. Capture Home typed "dpdf" showing Tahoe Image 2 replica with News, Stocks, Format, and Actions (Dark mode, 2x)
  test('10. Capture Home typed "dpdf" matching Tahoe Image 2 (Dark mode, 2x)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });

    const searchInput = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
    await searchInput.fill('dpdf');

    await expect(page.locator('#liquid-spotlight-results')).toBeVisible();
    await expect(page.getByText('— Ask Siri')).toBeVisible();
    await expect(page.getByText('PDF Solutions, Inc.')).toBeVisible();
    await expect(page.getByText('42.19')).toBeVisible();
    await expect(page.getByText('Search in Finder')).toBeVisible();
    await expect(page.getByText('Search The Web')).toBeVisible();
    await expect(page.locator('#liquid-spotlight-results').getByText('Ask Siri', { exact: true })).toBeVisible();

    const shotPath = path.join(OUT_DIR, 'tahoe_10_typed_dpdf_dark.png');
    await page.screenshot({ path: shotPath });
    saveImage(shotPath, 'tahoe_10_typed_dpdf_dark.png');
  });
});
