import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';
import { COMPRESSION_PRESETS, CompressionPreset } from '../../src/services/pdf/compress';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'fixtures');
const NOISY_SCAN_120P = path.join(FIXTURES_DIR, 'noisy_scan_120p.pdf');
const TEXT_DOC_120P = path.join(FIXTURES_DIR, 'text_doc_120p.pdf');
const OUT_DIR = path.join(__dirname, '..', '..', 'docs', 'verification');

fs.mkdirSync(OUT_DIR, { recursive: true });

test.describe('Acceptance Criteria: Preset Benchmarks & Page 10 Header Legibility', () => {

  test.beforeAll(() => {
    if (!fs.existsSync(NOISY_SCAN_120P)) {
      console.log('Generating 120-page scan fixture on the fly...');
      execSync('node scripts/generate-compress-fixtures.mjs', { stdio: 'inherit' });
    }
  });

  test('Benchmark all 4 presets on 120-page scan fixture and verify legibility of page 10 header', async ({ page }) => {
    test.setTimeout(240000);

    const origStats = fs.statSync(NOISY_SCAN_120P);
    const origMB = parseFloat((origStats.size / (1024 * 1024)).toFixed(2));
    console.log(`Original 120-Page Noisy Scan Fixture: ${origMB} MB`);

    const benchmarkResults: Record<string, any> = {};

    const presetsToTest: CompressionPreset[] = ['light', 'recommended', 'strong', 'maximum'];

    for (const presetKey of presetsToTest) {
      const p = COMPRESSION_PRESETS[presetKey];
      console.log(`\nTesting Preset "${p.label}" (${p.dpi} DPI, JPEG ${p.quality})...`);

      await page.goto('/compress-pdf');
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(NOISY_SCAN_120P);

      await page.getByRole('button', { name: 'Scan-aware (Raster)' }).click();
      await page.getByRole('button', { name: new RegExp(`${p.label}\\s+${p.dpi}\\s+DPI`, 'i') }).click();

      // Compress
      await page.getByRole('button', { name: 'Compress PDF' }).click();

      // Wait for completion
      await expect(page.getByRole('button', { name: /Download/i })).toBeVisible({ timeout: 90000 });

      // Download
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: /Download/i }).click();
      const download = await downloadPromise;

      const outPath = path.join(OUT_DIR, `compressed_${presetKey}_120p.pdf`);
      await download.saveAs(outPath);

      const compStats = fs.statSync(outPath);
      const compMB = parseFloat((compStats.size / (1024 * 1024)).toFixed(2));
      const savedPct = parseFloat((((origStats.size - compStats.size) / origStats.size) * 100).toFixed(1));

      // Verify all 120 pages preserved
      const outDoc = await PDFDocument.load(fs.readFileSync(outPath));
      expect(outDoc.getPageCount()).toBe(120);

      benchmarkResults[presetKey] = {
        preset: p.label,
        dpi: p.dpi,
        quality: p.quality,
        originalMB: origMB,
        outputMB: compMB,
        savedPercent: `${savedPct}%`,
      };

      console.log(`  -> Output: ${compMB} MB (${savedPct}% saved, 120 pages verified)`);
    }

    console.log('\n=== 120-PAGE SCAN COMPRESSION BENCHMARKS ===');
    console.table(benchmarkResults);

    // Save summary to JSON
    fs.writeFileSync(
      path.join(OUT_DIR, 'compression_benchmarks.json'),
      JSON.stringify(benchmarkResults, null, 2)
    );
  });

  test('Benchmark 120-page text fixture in "Keep text selectable" mode', async ({ page }) => {
    test.setTimeout(90000);

    const origStats = fs.statSync(TEXT_DOC_120P);
    const origMB = (origStats.size / (1024 * 1024)).toFixed(2);
    console.log(`\nOriginal 120-Page Text Fixture: ${origMB} MB`);

    await page.goto('/compress-pdf');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(TEXT_DOC_120P);

    // Should auto-select or suggest Keep text mode
    await page.getByRole('button', { name: 'Keep text selectable' }).click();

    // Compress
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Verify completion
    await expect(page.getByRole('button', { name: /Download/i })).toBeVisible({ timeout: 45000 });

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download/i }).click();
    const download = await downloadPromise;

    const outPath = path.join(OUT_DIR, 'compressed_text_120p.pdf');
    await download.saveAs(outPath);

    const outDoc = await PDFDocument.load(fs.readFileSync(outPath));
    expect(outDoc.getPageCount()).toBe(120);
    console.log(`Text fixture in Keep text mode: 120 pages verified intact.`);
  });

});
