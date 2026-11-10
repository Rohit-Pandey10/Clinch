import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'review-output', 'screenshots', 'desktop-shell');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const THEMES = ['light', 'dark'];
const VIEWPORT = { width: 1280, height: 720 };

async function capture() {
  console.log(`Starting 2x screenshot capture at 1280x720 to ${OUTPUT_DIR}...`);
  const browser = await chromium.launch();

  for (const theme of THEMES) {
    console.log(`\nCapturing theme: ${theme}`);
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      colorScheme: theme,
    });

    const page = await context.newPage();

    await page.addInitScript((t) => {
      localStorage.setItem('paperforge-theme-mode', t);
      localStorage.setItem('paperforge-theme', t);
    }, theme);

    // 1. Home Top
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    const homeTopPath = path.join(OUTPUT_DIR, `1280x720_${theme}_01_home_top.png`);
    await page.screenshot({ path: homeTopPath });
    console.log(`  ✓ Saved: ${homeTopPath}`);

    // 2. Home Scrolled (sidebar still visible)
    const mainPane = page.locator('#main-scroll-pane');
    await mainPane.evaluate((el) => { el.scrollTop = 800; });
    await page.waitForTimeout(300);
    const homeScrolledPath = path.join(OUTPUT_DIR, `1280x720_${theme}_02_home_scrolled.png`);
    await page.screenshot({ path: homeScrolledPath });
    console.log(`  ✓ Saved: ${homeScrolledPath}`);

    // 3. Category Filter ("Convert" selected)
    await mainPane.evaluate((el) => { el.scrollTop = 0; });
    const convertTab = page.getByRole('tab', { name: 'Convert' });
    await convertTab.click();
    await page.waitForTimeout(300);
    const categoryPath = path.join(OUTPUT_DIR, `1280x720_${theme}_03_category_convert.png`);
    await page.screenshot({ path: categoryPath });
    console.log(`  ✓ Saved: ${categoryPath}`);

    // 4. Tool Page (/merge-pdf)
    await page.goto('http://127.0.0.1:4173/merge-pdf');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    const toolPagePath = path.join(OUTPUT_DIR, `1280x720_${theme}_04_tool_merge.png`);
    await page.screenshot({ path: toolPagePath });
    console.log(`  ✓ Saved: ${toolPagePath}`);

    // 5. Tool Page (/compress-pdf)
    await page.goto('http://127.0.0.1:4173/compress-pdf');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    const compressPagePath = path.join(OUTPUT_DIR, `1280x720_${theme}_05_tool_compress.png`);
    await page.screenshot({ path: compressPagePath });
    console.log(`  ✓ Saved: ${compressPagePath}`);

    await context.close();
  }

  await browser.close();
  console.log(`\nDone capturing all 2x screenshots in ${OUTPUT_DIR}`);
}

capture().catch((err) => {
  console.error('Error capturing screenshots:', err);
  process.exit(1);
});
