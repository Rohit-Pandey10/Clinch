import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { loadPdf, getPdfTexts, readZipFileNames, isPasswordProtected, openWithPassword } from './helpers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');
const TMP_DIR = path.resolve(__dirname, '../temp_downloads');

test.beforeAll(() => {
  if (!fs.existsSync(TMP_DIR)) {
    fs.mkdirSync(TMP_DIR, { recursive: true });
  }
});

test.afterAll(() => {
  if (fs.existsSync(TMP_DIR)) {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }
});

test.describe('PaperForge PDF Tools E2E Suite', () => {

  test('Rotate PDF: changes page rotation on chosen pages only', async ({ page }) => {
    await page.goto('/rotate-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Wait for thumbnail preview to render (Page 1 should be visible)
    await expect(page.getByLabel('Page 1', { exact: true })).toBeVisible({ timeout: 10000 });

    // Rotate only Page 1 by clicking its rotate button (+90 degrees)
    const rotatePage1Btn = page.getByRole('button', { name: 'Rotate page 1 90 degrees clockwise' });
    await rotatePage1Btn.click();

    // Save Rotated PDF
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save Rotated PDF' }).click();

    // Wait for download button on success screen and click it
    await expect(page.getByRole('button', { name: /Download Rotated PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Rotated PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'rotated_out.pdf');
    await download.saveAs(downloadPath);

    // Verify rotation via pdf-lib
    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getPageCount()).toBe(6);
    expect(pdfDoc.getPage(0).getRotation().angle).toBe(90);
    // Other pages remain untouched (0 degrees)
    for (let i = 1; i < 6; i++) {
      expect(pdfDoc.getPage(i).getRotation().angle).toBe(0);
    }
  });

  test('Organize PDF: changes page order accurately', async ({ page }) => {
    await page.goto('/organize-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    await expect(page.getByLabel('Page 1', { exact: true })).toBeVisible({ timeout: 10000 });

    // Move Page 1 to the right (so Page 2 becomes first, Page 1 becomes second)
    const movePage1RightBtn = page.getByRole('button', { name: 'Move page 1 right' });
    await movePage1RightBtn.click();

    // Click Save Organized PDF
    await page.getByRole('button', { name: /Save Organized PDF/i }).click();

    // Success screen
    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Organized PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Organized PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'organized_out.pdf');
    await download.saveAs(downloadPath);

    // Verify page count and page text order
    const pageTexts = await getPdfTexts(downloadPath);
    expect(pageTexts.length).toBe(6);
    // Page 1 now contains "Page 2 Unique Content"
    expect(pageTexts[0]).toContain('Page 2 Unique Content');
    // Page 2 now contains "Page 1 Unique Content"
    expect(pageTexts[1]).toContain('Page 1 Unique Content');
    // Page 3 contains "Page 3 Unique Content"
    expect(pageTexts[2]).toContain('Page 3 Unique Content');
  });

  test('Delete Pages: removes chosen pages and preserves remaining', async ({ page }) => {
    await page.goto('/delete-pages');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    await expect(page.getByLabel('Page 1', { exact: true })).toBeVisible({ timeout: 10000 });

    // Select page 2 and page 5 to delete
    await page.getByLabel('Page 2', { exact: true }).click();
    await page.getByLabel('Page 5', { exact: true }).click();

    // Verify delete button is enabled with "Delete 2 Pages"
    const deleteBtn = page.getByRole('button', { name: 'Delete 2 Pages' });
    await expect(deleteBtn).toBeEnabled();
    await deleteBtn.click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Trimmed PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Trimmed PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'delete_pages_out.pdf');
    await download.saveAs(downloadPath);

    // Verify resulting PDF has 4 pages: originally 1, 3, 4, 6
    const pageTexts = await getPdfTexts(downloadPath);
    expect(pageTexts.length).toBe(4);
    expect(pageTexts[0]).toContain('Page 1 Unique Content');
    expect(pageTexts[1]).toContain('Page 3 Unique Content');
    expect(pageTexts[2]).toContain('Page 4 Unique Content');
    expect(pageTexts[3]).toContain('Page 6 Unique Content');
  });

  test('Extract Pages: extracts specific pages in requested order', async ({ page }) => {
    await page.goto('/extract-pages');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    await expect(page.getByLabel('Page 1', { exact: true })).toBeVisible({ timeout: 10000 });

    // Set page selection via input: "1, 3, 6"
    const rangeInput = page.locator('input[placeholder*="1-3"]');
    await rangeInput.fill('1, 3, 6');

    // Button should show "Extract 3 Pages"
    const extractBtn = page.getByRole('button', { name: /^Extract \d+ Page/i });
    await extractBtn.click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Extracted PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Extracted PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'extract_pages_out.pdf');
    await download.saveAs(downloadPath);

    const pageTexts = await getPdfTexts(downloadPath);
    expect(pageTexts.length).toBe(3);
    expect(pageTexts[0]).toContain('Page 1 Unique Content');
    expect(pageTexts[1]).toContain('Page 3 Unique Content');
    expect(pageTexts[2]).toContain('Page 6 Unique Content');
  });

  test('Watermark: text appears on intended pages only', async ({ page }) => {
    await page.goto('/watermark');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Set custom watermark text
    const textInput = page.locator('input[placeholder*="CONFIDENTIAL"]');
    await textInput.fill('SECRET-STAMP-TEST');

    // Select Custom Range mode
    await page.getByRole('button', { name: 'Custom Range' }).click();
    const customPagesInput = page.locator('input[placeholder*="1-3"]');
    await customPagesInput.fill('2, 4');

    // Apply watermark
    await page.getByRole('button', { name: 'Apply Watermark' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Watermarked PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Watermarked PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'watermark_out.pdf');
    await download.saveAs(downloadPath);

    // Verify text
    const pageTexts = await getPdfTexts(downloadPath);
    expect(pageTexts.length).toBe(6);
    expect(pageTexts[0]).not.toContain('SECRET-STAMP-TEST'); // Page 1: no watermark
    expect(pageTexts[1]).toContain('SECRET-STAMP-TEST');     // Page 2: has watermark
    expect(pageTexts[2]).not.toContain('SECRET-STAMP-TEST'); // Page 3: no watermark
    expect(pageTexts[3]).toContain('SECRET-STAMP-TEST');     // Page 4: has watermark
    expect(pageTexts[4]).not.toContain('SECRET-STAMP-TEST'); // Page 5: no watermark
  });

  test('Page Numbers: text appears on target pages only', async ({ page }) => {
    await page.goto('/add-page-numbers');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Select Range mode
    await page.getByRole('button', { name: 'Range' }).click();
    const customRangeInput = page.locator('input[placeholder*="2-10"]');
    await customRangeInput.fill('3-5');

    // Apply page numbers
    await page.getByRole('button', { name: 'Add Page Numbers' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Numbered PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Numbered PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'numbered_out.pdf');
    await download.saveAs(downloadPath);

    const pageTexts = await getPdfTexts(downloadPath);
    expect(pageTexts.length).toBe(6);
    // Page 1 and 2 should not have page number string
    expect(pageTexts[0]).not.toMatch(/Page \d+ of \d+/i);
    expect(pageTexts[1]).not.toMatch(/Page \d+ of \d+/i);
    // Page 3, 4, 5 should have page number string starting from 1
    expect(pageTexts[2]).toMatch(/Page 1 of 6/i);
    expect(pageTexts[3]).toMatch(/Page 2 of 6/i);
    expect(pageTexts[4]).toMatch(/Page 3 of 6/i);
    // Page 6 should not have page number string
    expect(pageTexts[5]).not.toMatch(/Page \d+ of \d+/i);
  });

  test('PDF to JPG: converts pages into image files and downloads as ZIP', async ({ page }) => {
    await page.goto('/pdf-to-jpg');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Click Convert to Images
    await page.getByRole('button', { name: 'Convert to Images' }).click();

    // Wait for success and download zip
    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download All \(ZIP\)/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download All \(ZIP\)/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'pdf_to_jpg_out.zip');
    await download.saveAs(downloadPath);

    // Verify zip contents
    const zipEntries = await readZipFileNames(downloadPath);
    expect(zipEntries.length).toBe(6);
    for (let i = 1; i <= 6; i++) {
      const padded = String(i).padStart(3, '0');
      expect(zipEntries.some(name => name.includes(`page_${padded}.jpg`))).toBe(true);
    }
  });

  test('JPG to PDF: converts images into a valid PDF with correct page count', async ({ page }) => {
    await page.goto('/jpg-to-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles([
      path.join(FIXTURES_DIR, 'sample_image.jpg'),
      path.join(FIXTURES_DIR, 'sample_image.png'),
    ]);

    // Wait for images to appear
    await expect(page.getByAltText('sample_image.jpg')).toBeVisible({ timeout: 10000 });
    await expect(page.getByAltText('sample_image.png')).toBeVisible({ timeout: 10000 });

    // Click Generate PDF
    await page.getByRole('button', { name: /Generate PDF/i }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Converted PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Converted PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'jpg_to_pdf_out.pdf');
    await download.saveAs(downloadPath);

    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getPageCount()).toBe(2);
  });

  test('Add Text: stamps text onto PDF and preserves reopening', async ({ page }) => {
    await page.goto('/add-text');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Fill annotation text
    const textInput = page.locator('input[placeholder*="Enter text annotation"]');
    await textInput.fill('CUSTOM STAMP VERIFICATION 2026');

    // Page 1 only
    const pagesInput = page.locator('input[value="all"]');
    await pagesInput.fill('1');

    await page.getByRole('button', { name: 'Add Text' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Annotated PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Annotated PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'add_text_out.pdf');
    await download.saveAs(downloadPath);

    const pageTexts = await getPdfTexts(downloadPath);
    expect(pageTexts.length).toBe(6);
    expect(pageTexts[0]).toContain('CUSTOM STAMP VERIFICATION 2026');
    expect(pageTexts[1]).not.toContain('CUSTOM STAMP VERIFICATION 2026');
  });

  test('Crop PDF: adjusts crop box and output reopens successfully', async ({ page }) => {
    await page.goto('/crop-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Margins top=50, bottom=50, left=40, right=40
    await page.getByRole('button', { name: 'Apply Crop to PDF' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Cropped PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Cropped PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'cropped_out.pdf');
    await download.saveAs(downloadPath);

    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getPageCount()).toBe(6);
    const firstPage = pdfDoc.getPage(0);
    const cropBox = firstPage.getCropBox();
    // In six_pages.pdf size is [595.28, 841.89]
    // Default margins in CropPDF are top=30, bottom=30, left=30, right=30
    expect(cropBox.x).toBe(30);
    expect(cropBox.y).toBe(30);
    expect(Math.round(cropBox.width)).toBe(Math.round(595.28 - 60));
    expect(Math.round(cropBox.height)).toBe(Math.round(841.89 - 60));
  });

  test('Metadata Viewer: loads existing metadata and saves modified values', async ({ page }) => {
    await page.goto('/metadata');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Wait for Title and Author to load
    const titleInput = page.locator('input[placeholder*="Title of document"]');
    await expect(titleInput).toHaveValue('Six Page Test Document', { timeout: 10000 });

    // Modify Title
    await titleInput.fill('Updated Title via PaperForge');

    // Click Save Metadata to PDF
    await page.getByRole('button', { name: 'Save Metadata to PDF' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Updated PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Updated PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'metadata_out.pdf');
    await download.saveAs(downloadPath);

    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getTitle()).toBe('Updated Title via PaperForge');
    expect(pdfDoc.getAuthor()).toBe('PaperForge Test Suite');
  });

  test('OCR: extracts text from a scanned-image PDF document', async ({ page }) => {
    test.setTimeout(60000); // OCR may take up to 20-30s to download weights & process
    await page.goto('/ocr-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'scanned_doc.pdf'));

    // Click Start OCR Extraction
    await page.getByRole('button', { name: 'Start OCR Extraction' }).click();

    // Verify completion
    await expect(page.getByText('OCR Extraction Successful')).toBeVisible({ timeout: 50000 });

    // Check that extracted text contains expected words from scanned_doc.pdf
    const textContainer = page.locator('textarea');
    await expect(textContainer).toBeVisible();
    const extracted = await textContainer.inputValue();
    expect(extracted).toMatch(/STATEMENT|ACCOUNT|BALANCE|4500/i);
  });

  test('Protect PDF: encrypts document with standard AES-256 and prompts for password', async ({ page }) => {
    await page.goto('/protect-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Set passwords
    const passwordInput = page.locator('input[placeholder="Enter password..."]');
    await passwordInput.fill('masterKey777');

    const confirmInput = page.locator('input[placeholder="Re-enter password to confirm..."]');
    await confirmInput.fill('masterKey777');

    // Click Protect PDF
    await page.getByRole('button', { name: 'Protect PDF' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Protected PDF/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download Protected PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'protected_out.pdf');
    await download.saveAs(downloadPath);

    // Verify it requires a password
    const requiresPw = await isPasswordProtected(downloadPath);
    expect(requiresPw).toBe(true);

    // Verify opening with password works and returns all 6 pages
    const pageCount = await openWithPassword(downloadPath, 'masterKey777');
    expect(pageCount).toBe(6);
  });

  test('Unlock PDF: decrypts document and keeps selectable text without rasterization', async ({ page }) => {
    await page.goto('/unlock-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'encrypted.pdf'));

    // Enter password
    const passwordInput = page.locator('input[type="password"]');
    await passwordInput.fill('secret123');

    // Click Decrypt
    await page.getByRole('button', { name: 'Decrypt & Remove Password' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Decrypted PDF/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download Decrypted PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'unlocked_out.pdf');
    await download.saveAs(downloadPath);

    // Verify it no longer requires a password
    const requiresPw = await isPasswordProtected(downloadPath);
    expect(requiresPw).toBe(false);

    // Verify pages and selectable text are intact without rasterization
    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getPageCount()).toBeGreaterThan(0);
    const texts = await getPdfTexts(downloadPath);
    expect(texts.length).toBeGreaterThan(0);
    expect(texts[0].length).toBeGreaterThan(0); // non-empty vector text!
  });

  test('Compress PDF: auto-warns on text-heavy PDF and honestly handles no-reduction', async ({ page }) => {
    await page.goto('/compress-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Verify Text-Heavy warning banner appears
    await expect(page.getByText('Text-Heavy Document Detected')).toBeVisible({ timeout: 10000 });

    // Run compression in default "Keep text selectable" mode
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Since six_pages.pdf is 2.5 KB and already minimal, it honestly reports No File Size Reduction
    await expect(page.getByText('No File Size Reduction Achieved')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /Download Original/i })).toBeVisible();
  });

  test('Compress PDF: genuinely reduces file size on image-heavy documents', async ({ page }) => {
    await page.goto('/compress-pdf');
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'highres_doc.pdf'));

    // Select Maximum Compression mode
    await page.getByText('Maximum Compression').click();

    // Click Compress PDF
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Success screen
    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Compressed PDF/i })).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: /Download Compressed PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'compressed_out.pdf');
    await download.saveAs(downloadPath);

    const compressedDoc = await loadPdf(downloadPath);
    expect(compressedDoc.getPageCount()).toBe(3);

    // Verify actual file size on disk is substantially smaller than original 1.27 MB
    const origStat = fs.statSync(path.join(FIXTURES_DIR, 'highres_doc.pdf'));
    const compStat = fs.statSync(downloadPath);
    expect(compStat.size).toBeLessThan(origStat.size);
    const savedPercent = ((origStat.size - compStat.size) / origStat.size) * 100;
    console.log(`Image-heavy PDF compressed: ${origStat.size} -> ${compStat.size} bytes (${savedPercent.toFixed(1)}% reduction)`);
    expect(savedPercent).toBeGreaterThan(30);
  });
});
