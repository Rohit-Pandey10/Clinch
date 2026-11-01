import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ARTIFACT_DIR = '/Users/rohitpandey/.gemini/antigravity/brain/b9a5b5d9-b27f-4683-8ab0-52b51bbd7241';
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

    // --- 3. Render pages to PNG using PDF.js inside the browser ---
    const renderPdf = async (pdfPath: string, prefix: string) => {
      const pdfBytes = fs.readFileSync(pdfPath);
      const base64 = pdfBytes.toString('base64');

      const pngList = await page.evaluate(async (b64) => {
        // Load pdfjsLib
        const pdfjsLib = (window as any).pdfjsLib || await import('pdfjs-dist');
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        }
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          u8[i] = bin.charCodeAt(i);
        }

        const doc = await pdfjsLib.getDocument({ data: u8 }).promise;
        const images: string[] = [];

        for (let p = 1; p <= doc.numPages; p++) {
          const pageObj = await doc.getPage(p);
          const viewport = pageObj.getViewport({ scale: 2.0 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d')!;
          await pageObj.render({ canvasContext: ctx, viewport }).promise;
          images.push(canvas.toDataURL('image/png'));
        }
        await doc.destroy();
        return images;
      }, base64);

      for (let i = 0; i < pngList.length; i++) {
        const base64Data = pngList[i].replace(/^data:image\/png;base64,/, '');
        const filename = `${prefix}_page_${i + 1}.png`;
        const dest = path.join(ARTIFACT_DIR, filename);
        fs.writeFileSync(dest, Buffer.from(base64Data, 'base64'));
        console.log(`Rendered: ${filename} (${(fs.statSync(dest).size / 1024).toFixed(1)} KB)`);
      }
    };

    await renderPdf(excelPdfPath, 'sample_excel');
    await renderPdf(pptxPdfPath, 'sample_pptx');
  });
});

