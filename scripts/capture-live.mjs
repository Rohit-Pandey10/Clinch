import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const OUT_DIR = 'docs/screenshots';
const ARTIFACT_DIR = '/Users/rohitpandey/.gemini/antigravity/brain/004766d7-875d-4d6b-8dce-f69c8be8cc8a';

function saveImage(src) {
  const base = path.basename(src);
  const dest = path.join(ARTIFACT_DIR, base);
  fs.copyFileSync(src, dest);
}

async function run() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  // 1. Live Home Idle (Dark)
  await page.goto('https://paper-toolkit.vercel.app');
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    localStorage.setItem('paperforge-theme', 'dark');
  });
  await page.waitForTimeout(600);
  const p1 = `${OUT_DIR}/live_01_home_idle_dark.png`;
  await page.screenshot({ path: p1 });
  saveImage(p1);

  // 2. Live Typed "comp" (Dark)
  const input = page.getByPlaceholder(/Search (tools, actions|for a PDF tool)/i);
  await input.fill('comp');
  await page.waitForTimeout(600);
  const p2 = `${OUT_DIR}/live_02_typed_comp_dark.png`;
  await page.screenshot({ path: p2 });
  saveImage(p2);

  // 3. Live Typed "pdf" (Dark)
  await input.fill('pdf');
  await page.waitForTimeout(600);
  const p3 = `${OUT_DIR}/live_03_typed_pdf_dark.png`;
  await page.screenshot({ path: p3 });
  saveImage(p3);

  // 4. Live Typed "comp" (Light)
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    localStorage.setItem('paperforge-theme', 'light');
  });
  await input.fill('comp');
  await page.waitForTimeout(600);
  const p4 = `${OUT_DIR}/live_04_typed_comp_light.png`;
  await page.screenshot({ path: p4 });
  saveImage(p4);

  // 5. Live Tool Page /merge-pdf (Dark)
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    localStorage.setItem('paperforge-theme', 'dark');
  });
  await page.goto('https://paper-toolkit.vercel.app/merge-pdf');
  await page.waitForTimeout(600);
  const p5 = `${OUT_DIR}/live_05_merge_dropzone_dark.png`;
  await page.screenshot({ path: p5 });
  saveImage(p5);

  await browser.close();
  console.log('Successfully captured and saved all live screenshots!');
}

run().catch(console.error);
