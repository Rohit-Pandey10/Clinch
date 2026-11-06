import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'tests', 'fixtures');
const SAMPLE_1 = path.join(FIXTURES_DIR, 'sample1.pdf');
const NOISY_SCAN_120P = path.join(FIXTURES_DIR, 'noisy_scan_120p.pdf');
const SCREENSHOT_DIR = path.join(__dirname, '..', 'docs', 'screenshots', 'compress');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function capture() {
  const browser = await chromium.launch();
  const themes = ['light', 'dark'];

  for (const theme of themes) {
    console.log(`\n=== Capturing 2x screenshots for ${theme.toUpperCase()} theme ===`);
    
    // Desktop context (1280x800 @ 2x deviceScaleFactor)
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const applyTheme = async () => {
      await page.evaluate((t) => {
        localStorage.setItem('paperforge-theme', t);
        localStorage.setItem('paperforge-theme-mode', t);
        if (t === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }, theme);
    };

    // 1. Empty Dropzone
    await page.goto('http://127.0.0.1:4173/compress-pdf');
    await applyTheme();
    await page.reload();
    await page.waitForTimeout(300);
    const emptyPath = path.join(SCREENSHOT_DIR, `01_empty_dropzone_${theme}.png`);
    await page.screenshot({ path: emptyPath });
    console.log(`Captured: ${emptyPath}`);

    // 2. File Loaded with Presets
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(SAMPLE_1);
    await page.getByRole('button', { name: 'Scan-aware (Raster)' }).click();
    await page.waitForTimeout(300);
    const loadedPath = path.join(SCREENSHOT_DIR, `02_file_loaded_presets_${theme}.png`);
    await page.screenshot({ path: loadedPath });
    console.log(`Captured: ${loadedPath}`);

    // 3. Sidebar Collapsed
    const toggleBtn = page.getByRole('button', { name: /Toggle Sidebar/i });
    await toggleBtn.click();
    await page.waitForTimeout(200);
    const collapsedPath = path.join(SCREENSHOT_DIR, `03_sidebar_collapsed_${theme}.png`);
    await page.screenshot({ path: collapsedPath });
    console.log(`Captured: ${collapsedPath}`);
    await toggleBtn.click(); // restore
    await page.waitForTimeout(200);

    // 4. Processing at 0%
    // We can simulate progress directly or pause
    await page.evaluate(() => {
      // Find the component and trigger simulated state if needed or click compress
    });
    // Let's compress with sample1
    await page.getByRole('button', { name: 'Compress PDF' }).click();
    await page.waitForTimeout(60);
    const proc0Path = path.join(SCREENSHOT_DIR, `04_processing_0pct_${theme}.png`);
    await page.screenshot({ path: proc0Path });
    console.log(`Captured: ${proc0Path}`);

    // Wait for result
    await page.waitForSelector('button:has-text("Download")', { timeout: 30000 });
    const resultPath = path.join(SCREENSHOT_DIR, `06_result_with_notice_${theme}.png`);
    await page.screenshot({ path: resultPath });
    console.log(`Captured: ${resultPath}`);

    // 5. Adjust Quality Flow
    await page.getByRole('button', { name: /Adjust quality/i }).click();
    await page.waitForTimeout(300);
    const adjustPath = path.join(SCREENSHOT_DIR, `07_adjust_quality_flow_${theme}.png`);
    await page.screenshot({ path: adjustPath });
    console.log(`Captured: ${adjustPath}`);

    await context.close();

    // 6. Mobile 390px Viewport
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto('http://127.0.0.1:4173/compress-pdf');
    await mobilePage.evaluate((t) => {
      localStorage.setItem('paperforge-theme', t);
      localStorage.setItem('paperforge-theme-mode', t);
      if (t === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }, theme);
    await mobilePage.reload();
    await mobilePage.waitForTimeout(300);
    const mobilePath = path.join(SCREENSHOT_DIR, `08_mobile_390px_${theme}.png`);
    await mobilePage.screenshot({ path: mobilePath });
    console.log(`Captured: ${mobilePath}`);
    await mobileContext.close();
  }

  await browser.close();
  console.log('\nAll screenshots captured successfully!');
}

capture().catch(err => {
  console.error(err);
  process.exit(1);
});

