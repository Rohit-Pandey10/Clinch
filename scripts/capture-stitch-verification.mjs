import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const FIXTURES_DIR = path.join(ROOT_DIR, 'tests', 'fixtures');
const OUTPUT_DIR = path.join(ROOT_DIR, 'review-output', 'stitch-verification');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

async function capture() {
  console.log('Launching browser to capture 2x Stitch verification screenshots...');
  const browser = await chromium.launch();

  const themes = ['dark', 'light'];

  for (const theme of themes) {
    console.log(`\n=== Capturing Theme: ${theme.toUpperCase()} ===`);

    // ------------------------------------------------------------------------
    // 1. Desktop Home (1440 x 900, 2x scale)
    // ------------------------------------------------------------------------
    console.log(`Capturing Desktop Home (${theme})...`);
    const desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: theme,
    });
    const desktopPage = await desktopContext.newPage();
    await desktopPage.addInitScript((t) => {
      localStorage.setItem('clinch-theme-mode', t);
      localStorage.setItem('clinch-theme', t);
      if (t === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
    }, theme);

    await desktopPage.goto('http://127.0.0.1:4173/');
    await desktopPage.waitForLoadState('networkidle');
    await desktopPage.waitForTimeout(400);

    const homeDesktopPath = path.join(OUTPUT_DIR, `01_home_desktop_${theme}.png`);
    await desktopPage.screenshot({ path: homeDesktopPath });
    console.log(`  ✓ Saved: ${homeDesktopPath}`);

    // ------------------------------------------------------------------------
    // 2. Desktop Compress PDF - Empty (1440 x 900, 2x scale)
    // ------------------------------------------------------------------------
    console.log(`Capturing Desktop Compress PDF - Empty (${theme})...`);
    await desktopPage.goto('http://127.0.0.1:4173/compress-pdf');
    await desktopPage.waitForLoadState('networkidle');
    await desktopPage.waitForTimeout(400);

    const compressEmptyPath = path.join(OUTPUT_DIR, `02_compress_empty_desktop_${theme}.png`);
    await desktopPage.screenshot({ path: compressEmptyPath });
    console.log(`  ✓ Saved: ${compressEmptyPath}`);

    // ------------------------------------------------------------------------
    // 3. Desktop Compress PDF - Result (1440 x 900, 2x scale)
    // ------------------------------------------------------------------------
    console.log(`Capturing Desktop Compress PDF - Result (${theme})...`);
    const fileInput = desktopPage.locator('input[type="file"]');
    const samplePdf = path.join(FIXTURES_DIR, 'sample1.pdf');
    await fileInput.setInputFiles(samplePdf);
    await desktopPage.waitForTimeout(500);

    // Click "Compress PDF" button
    const compressBtn = desktopPage.getByRole('button', { name: /Compress PDF/i });
    if (await compressBtn.isVisible()) {
      await compressBtn.click();
      // Wait for result screen
      await desktopPage.waitForSelector('[data-testid="compress-result"], text=Compression complete, text=Download', { timeout: 15000 }).catch(() => {});
      await desktopPage.waitForTimeout(800);
    }

    const compressResultPath = path.join(OUTPUT_DIR, `03_compress_result_desktop_${theme}.png`);
    await desktopPage.screenshot({ path: compressResultPath });
    console.log(`  ✓ Saved: ${compressResultPath}`);

    // ------------------------------------------------------------------------
    // 4. Desktop Merge PDF - Loaded (1440 x 900, 2x scale)
    // ------------------------------------------------------------------------
    console.log(`Capturing Desktop Merge PDF - Loaded (${theme})...`);
    await desktopPage.goto('http://127.0.0.1:4173/merge-pdf');
    await desktopPage.waitForLoadState('networkidle');
    const mergeInput = desktopPage.locator('input[type="file"]');
    await mergeInput.setInputFiles([
      path.join(FIXTURES_DIR, 'sample1.pdf'),
      path.join(FIXTURES_DIR, 'sample2.pdf'),
    ]);
    await desktopPage.waitForTimeout(600);

    const mergeLoadedPath = path.join(OUTPUT_DIR, `04_merge_loaded_desktop_${theme}.png`);
    await desktopPage.screenshot({ path: mergeLoadedPath });
    console.log(`  ✓ Saved: ${mergeLoadedPath}`);

    await desktopContext.close();

    // ------------------------------------------------------------------------
    // 5. Mobile Home (390 x 844, 2x scale)
    // ------------------------------------------------------------------------
    console.log(`Capturing Mobile Home (${theme})...`);
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      colorScheme: theme,
    });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.addInitScript((t) => {
      localStorage.setItem('clinch-theme-mode', t);
      localStorage.setItem('clinch-theme', t);
      if (t === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
    }, theme);

    await mobilePage.goto('http://127.0.0.1:4173/');
    await mobilePage.waitForLoadState('networkidle');
    await mobilePage.waitForTimeout(400);

    const homeMobilePath = path.join(OUTPUT_DIR, `05_home_mobile_${theme}.png`);
    await mobilePage.screenshot({ path: homeMobilePath });
    console.log(`  ✓ Saved: ${homeMobilePath}`);

    await mobileContext.close();
  }

  await browser.close();
  console.log(`\nAll 10 verification screenshots captured successfully in ${OUTPUT_DIR}`);
}

capture().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
