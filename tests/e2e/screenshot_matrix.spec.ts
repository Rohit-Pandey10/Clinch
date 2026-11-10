import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { PDFDocument } from 'pdf-lib';

const OUTPUT_DIR = path.resolve('review-output/screenshots');

const PROFILES = [
  {
    name: 'android',
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
  {
    name: 'iphone',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
  {
    name: 'desktop',
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    isMobile: false,
    hasTouch: false,
  },
];

async function createMultiPageSample(name: string, pages: number = 2): Promise<string> {
  const doc = await PDFDocument.create();
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([595, 842]);
    page.drawText(`${name} - Page ${i}`, { x: 50, y: 780, size: 24 });
    page.drawText('PaperForge Test Document for Reorder & Merge Verification', { x: 50, y: 740, size: 14 });
  }
  const bytes = await doc.save();
  const filePath = path.resolve(`/tmp/${name}.pdf`);
  fs.writeFileSync(filePath, Buffer.from(bytes));
  return filePath;
}

test.describe('Deliverable 10: Device Test Matrix Screenshots (2x)', () => {
  let fileA: string;
  let fileB: string;
  let corruptedFile: string;
  const highresFile = path.resolve('tests/fixtures/highres_doc.pdf');

  test.beforeAll(async () => {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    fileA = await createMultiPageSample('Sample_Doc_A', 2);
    fileB = await createMultiPageSample('Sample_Doc_B', 2);
    corruptedFile = path.resolve('tests/fixtures/corrupted.pdf');
  });

  for (const profile of PROFILES) {
    test.describe(`Profile: ${profile.name}`, () => {
      test(`Capture full screenshot suite for ${profile.name}`, async ({ page }) => {
        // Set viewport and mobile attributes
        await page.setViewportSize(profile.viewport);

        // 1. HOME SCREENSHOT
        await page.goto('/');
        await page.waitForLoadState('networkidle');
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `${profile.name}_home.png`),
          fullPage: false,
        });

        // 2. SPOTLIGHT SCREENSHOT (Opened and searching)
        const searchInput = page.getByTestId('spotlight-search-input');
        await expect(searchInput).toBeVisible();
        await searchInput.click();
        await searchInput.fill('merge');
        await page.waitForTimeout(400); // allow panel to open and results to settle
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `${profile.name}_spotlight.png`),
          fullPage: false,
        });

        // 3. MERGE SCREENSHOT (with multiple files and reorder touch controls)
        await page.goto('/merge-pdf');
        const mergeInput = page.locator('input[type="file"]').first();
        await mergeInput.setInputFiles([fileA, fileB]);
        await expect(page.getByText('Sample_Doc_A.pdf')).toBeVisible({ timeout: 10000 });
        await expect(page.getByText('Sample_Doc_B.pdf')).toBeVisible({ timeout: 10000 });
        // Ensure reorder controls are visible
        await expect(page.getByLabel(/Move Sample_Doc_B.pdf up/)).toBeVisible();
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `${profile.name}_merge.png`),
          fullPage: false,
        });

        // 4. COMPRESS RESULT SCREENSHOT (with savings, share, download, adjust quality)
        await page.goto('/compress-pdf');
        const compressInput = page.locator('input[type="file"]').first();
        await compressInput.setInputFiles(highresFile);
        await expect(page.getByText('Original:')).toBeVisible({ timeout: 15000 });

        // Enable target size Under 500 KB preset
        const targetToggle = page.getByTestId('target-size-toggle');
        await expect(targetToggle).toBeVisible();
        await targetToggle.click();
        await page.getByRole('button', { name: 'Under 500 KB' }).click();

        // Run compression
        await page.getByRole('button', { name: 'Compress PDF' }).click();
        await expect(page.getByTestId('compress-download-button')).toBeVisible({ timeout: 25000 });
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `${profile.name}_compress.png`),
          fullPage: false,
        });

        // 5. ERROR STATE SCREENSHOT (friendly error card with diagnostic details)
        await page.goto('/split-pdf');
        const splitInput = page.locator('input[type="file"]').first();
        await splitInput.setInputFiles(corruptedFile);
        await expect(page.getByRole('button', { name: 'Copy details' })).toBeVisible({ timeout: 10000 });
        await page.screenshot({
          path: path.join(OUTPUT_DIR, `${profile.name}_error.png`),
          fullPage: false,
        });
      });
    });
  }
});
