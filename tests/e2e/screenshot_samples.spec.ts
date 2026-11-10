import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ARTIFACT_DIR = process.env.ARTIFACT_DIR || path.resolve(__dirname, '../temp_downloads');
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Generate Sample Screenshots', () => {
  test('Convert and render screenshots of Excel and PowerPoint sample outputs', async ({ page }) => {
    if (!fs.existsSync(ARTIFACT_DIR)) {
      fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    }

    // --- 1. Excel to PDF ---
    await page.goto('/excel-to-pdf');
    const excelInput = page.locator('input[type="file"]');
    await excelInput.setInputFiles(path.join(FIXTURES_DIR, 'multi_sheet.xlsx'));

    await expect(page.getByText('multi_sheet.xlsx')).toBeVisible({ timeout: 10000 });
    // Select all sheets
    const selectAllBtn = page.getByRole('button', { name: /Select All/i });
    if (await selectAllBtn.isVisible()) {
      await selectAllBtn.click();
    }

    await page.getByRole('button', { name: /Convert to PDF/i }).click();

    const excelDownloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Generated PDF/i })).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: /Download Generated PDF/i }).click();

    const excelDownload = await excelDownloadPromise;
    const excelPdfPath = path.join(ARTIFACT_DIR, 'sample_excel_output.pdf');
    await excelDownload.saveAs(excelPdfPath);

    // --- 2. PowerPoint to PDF ---
    await page.goto('/powerpoint-to-pdf');
    const pptxInput = page.locator('input[type="file"]');
    await pptxInput.setInputFiles(path.join(FIXTURES_DIR, 'sample_deck.pptx'));

    await expect(page.getByText('sample_deck.pptx')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Convert to PDF' }).click();

    const pptxDownloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Generated Slide Deck/i })).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: /Download Generated Slide Deck/i }).click();

    const pptxDownload = await pptxDownloadPromise;
    const pptxPdfPath = path.join(ARTIFACT_DIR, 'sample_pptx_output.pdf');
    await pptxDownload.saveAs(pptxPdfPath);

    // Verify downloaded PDFs are valid and non-empty
    expect(fs.existsSync(excelPdfPath)).toBe(true);
    expect(fs.statSync(excelPdfPath).size).toBeGreaterThan(1000);

    expect(fs.existsSync(pptxPdfPath)).toBe(true);
    expect(fs.statSync(pptxPdfPath).size).toBeGreaterThan(1000);
  });
});

