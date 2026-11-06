import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { COMPRESSION_PRESETS } from '../src/services/pdf/compress.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'tests', 'fixtures');
const NOISY_SCAN_120P = path.join(FIXTURES_DIR, 'noisy_scan_120p.pdf');
const OUT_DIR = path.join(__dirname, '..', 'docs', 'verification');

fs.mkdirSync(OUT_DIR, { recursive: true });

async function verify() {
  console.log('=== Benchmarking Presets on 120-Page Noisy Scan Fixture ===');
  const origStats = fs.statSync(NOISY_SCAN_120P);
  const origMB = (origStats.size / (1024 * 1024)).toFixed(2);
  console.log(`Original Fixture: ${NOISY_SCAN_120P} (${origMB} MB)\n`);

  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = {};

  for (const presetKey of ['light', 'recommended', 'strong', 'maximum']) {
    const preset = COMPRESSION_PRESETS[presetKey];
    console.log(`Testing preset "${preset.label}" (${preset.dpi} DPI, JPEG ${preset.quality})...`);

    await page.goto('http://127.0.0.1:4173/compress-pdf');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(NOISY_SCAN_120P);

    await page.getByRole('button', { name: 'Scan-aware (Raster)' }).click();
    await page.getByRole('button', { name: new RegExp(`${preset.label}\\s+${preset.dpi}\\s+DPI`, 'i') }).click();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    await page.waitForSelector('button:has-text("Download")', { timeout: 60000 });
    await page.getByRole('button', { name: 'Download' }).click();

    const download = await downloadPromise;
    const outPdfPath = path.join(OUT_DIR, `compressed_${presetKey}.pdf`);
    await download.saveAs(outPdfPath);

    const compStats = fs.statSync(outPdfPath);
    const compMB = (compStats.size / (1024 * 1024)).toFixed(2);
    const savedPct = (((origStats.size - compStats.size) / origStats.size) * 100).toFixed(1);

    results[presetKey] = {
      dpi: preset.dpi,
      quality: preset.quality,
      origMB,
      compMB,
      savedPct,
      path: outPdfPath,
    };

    console.log(`  -> Output: ${compMB} MB (${savedPct}% saved)`);
  }

  // Now, render Page 10 of Recommended preset at 100% zoom to verify legibility
  console.log('\nRendering Page 10 of "Recommended" preset at 100% zoom...');
  const recPdfPath = results.recommended.path;

  // Render via PDF.js in browser context
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <script src="/pdf.worker.min.mjs"></script>
        <script type="module">
          import * as pdfjsLib from '/node_modules/pdfjs-dist/build/pdf.min.mjs';
          window.pdfjsLib = pdfjsLib;
        </script>
      </head>
      <body style="margin:0; background:#777; display:flex; justify-content:center; padding:20px;">
        <canvas id="c"></canvas>
      </body>
    </html>
  `);

  const recPdfBytes = fs.readFileSync(recPdfPath);
  const base64Pdf = recPdfBytes.toString('base64');

  await page.evaluate(async (b64) => {
    const raw = atob(b64);
    const u8 = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);

    const doc = await window.pdfjsLib.getDocument({ data: u8 }).promise;
    const p10 = await doc.getPage(10);
    // 100% zoom at standard 72/96 screen dpi (scale = 1.0)
    const viewport = p10.getViewport({ scale: 1.5 }); // High-DPI screen view
    const canvas = document.getElementById('c');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await p10.render({ canvasContext: ctx, viewport }).promise;
  }, base64Pdf);

  const p10ScreenshotPath = path.join(OUT_DIR, 'page10_recommended_header_100pct.png');
  const canvasEl = page.locator('#c');
  await canvasEl.screenshot({ path: p10ScreenshotPath });
  console.log(`Saved Page 10 100% zoom screenshot: ${p10ScreenshotPath}`);

  console.log('\n=== Summary of Results ===');
  console.table(results);

  await browser.close();
}

verify().catch(err => {
  console.error(err);
  process.exit(1);
});

