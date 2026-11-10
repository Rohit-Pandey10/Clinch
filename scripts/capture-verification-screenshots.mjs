#!/usr/bin/env node
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'review-output', 'screenshots', 'ui-fix-pass');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const DEVICES = [
  { name: 'pixel7', width: 412, height: 915, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36' },
  { name: 'iphone13', width: 390, height: 844, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1' },
  { name: 'mobile360', width: 360, height: 800, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 11; SM-A205U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36' },
  { name: 'laptop1440', width: 1440, height: 900, isMobile: false },
  { name: 'laptop1280', width: 1280, height: 720, isMobile: false },
];

const THEMES = ['light', 'dark'];

async function main() {
  console.log(`Starting matrix screenshot capture at 2x resolution to: ${OUTPUT_DIR}`);
  const browser = await chromium.launch();

  for (const dev of DEVICES) {
    for (const theme of THEMES) {
      console.log(`\n--- Capturing for ${dev.name} (${theme}) ---`);
      const context = await browser.newContext({
        viewport: { width: dev.width, height: dev.height },
        deviceScaleFactor: 2,
        isMobile: dev.isMobile,
        hasTouch: dev.isMobile,
        userAgent: dev.userAgent,
        colorScheme: theme,
      });

      const page = await context.newPage();

      // Ensure theme state in localStorage
      await page.addInitScript((t) => {
        localStorage.setItem('paperforge-theme-mode', t);
        localStorage.setItem('paperforge-theme', t);
      }, theme);

      const prefix = `${dev.name}_${theme}`;

      // 1. Home (top)
      await page.goto('http://127.0.0.1:4173/');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUTPUT_DIR, `${prefix}_home_top.png`) });
      console.log(`  ✓ ${prefix}_home_top.png`);

      // 2. Home (scrolled)
      await page.evaluate(() => window.scrollTo(0, 500));
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUTPUT_DIR, `${prefix}_home_scrolled.png`) });
      console.log(`  ✓ ${prefix}_home_scrolled.png`);

      // 3. Home (search open)
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(200);
      const searchInput = page.locator('input[role="combobox"]');
      if (await searchInput.isVisible()) {
        await searchInput.click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(OUTPUT_DIR, `${prefix}_home_search_open.png`) });
        console.log(`  ✓ ${prefix}_home_search_open.png`);
      }

      // 4. Merge PDF
      await page.goto('http://127.0.0.1:4173/merge-pdf');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUTPUT_DIR, `${prefix}_merge.png`) });
      console.log(`  ✓ ${prefix}_merge.png`);

      // 5. Compress PDF
      await page.goto('http://127.0.0.1:4173/compress-pdf');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUTPUT_DIR, `${prefix}_compress.png`) });
      console.log(`  ✓ ${prefix}_compress.png`);

      await context.close();
    }
  }

  await browser.close();
  console.log(`\nAll matrix screenshots captured successfully in ${OUTPUT_DIR}`);
}

main().catch((err) => {
  console.error('Error during screenshot capture:', err);
  process.exit(1);
});

