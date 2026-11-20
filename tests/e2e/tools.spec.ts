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

  // Ensure large test fixtures exist locally if not present (gitignored to comply with GitHub file size limits)
  const fiftyMbPath = path.join(FIXTURES_DIR, 'fifty_mb.pdf');
  if (!fs.existsSync(fiftyMbPath)) {
    const base = fs.readFileSync(path.join(FIXTURES_DIR, 'sample1.pdf'));
    const padding = Buffer.alloc(50 * 1024 * 1024 + 1024, '% PADDING \n');
    fs.writeFileSync(fiftyMbPath, Buffer.concat([base, padding]));
  }

  const hundredMbPath = path.join(FIXTURES_DIR, 'hundred_mb.pdf');
  if (!fs.existsSync(hundredMbPath)) {
    const base = fs.readFileSync(path.join(FIXTURES_DIR, 'sample1.pdf'));
    const padding = Buffer.alloc(105 * 1024 * 1024, '% PADDING \n');
    fs.writeFileSync(hundredMbPath, Buffer.concat([base, padding]));
  }
});

test.afterAll(() => {
  if (fs.existsSync(TMP_DIR)) {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  }
});

test.describe('Clinch PDF Tools E2E Suite', () => {

  test('Rotate PDF: changes page rotation on chosen pages only', async ({ page }) => {
    await page.goto('/rotate-pdf');
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Wait for Title and Author to load
    const titleInput = page.locator('input[placeholder*="Title of document"]');
    await expect(titleInput).toHaveValue('Six Page Test Document', { timeout: 10000 });

    // Modify Title and Author
    await titleInput.fill('Updated Title via Clinch');
    const authorInput = page.locator('input[placeholder*="Author"]');
    await authorInput.fill('Clinch Test Suite');

    // Click Save Metadata to PDF
    await page.getByRole('button', { name: 'Save Metadata to PDF' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Updated PDF/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Download Updated PDF/i }).click();

    const download = await downloadPromise;
    const downloadPath = path.join(TMP_DIR, 'metadata_out.pdf');
    await download.saveAs(downloadPath);

    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getTitle()).toBe('Updated Title via Clinch');
    expect(pdfDoc.getAuthor()).toBe('Clinch Test Suite');
  });

  test('OCR: extracts text from a scanned-image PDF document', async ({ page }) => {
    test.setTimeout(60000); // OCR may take up to 20-30s to download weights & process
    await page.goto('/ocr-pdf');
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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

  test('Protect PDF: UI controls, strength hint, show/hide toggle, permissions, and password requirement', async ({ page }) => {
    await page.goto('/protect-pdf');
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    // Check password field & strength indicator
    const passwordInput = page.locator('input[placeholder="Enter password..."]');
    await passwordInput.fill('short');
    await expect(page.getByText('Weak', { exact: true })).toBeVisible();

    await passwordInput.fill('SecureP@ssw0rd2026!');
    await expect(page.getByText('Strong', { exact: true })).toBeVisible();

    // Check show/hide toggle for password
    const togglePasswordBtn = page.getByRole('button', { name: 'Show password' });
    await expect(togglePasswordBtn).toBeVisible();
    await togglePasswordBtn.click();
    expect(await passwordInput.getAttribute('type')).toBe('text');
    const hidePasswordBtn = page.getByRole('button', { name: 'Hide password' });
    await hidePasswordBtn.click();
    expect(await passwordInput.getAttribute('type')).toBe('password');

    // Confirm password
    const confirmInput = page.locator('input[placeholder="Re-enter password to confirm..."]');
    await confirmInput.fill('SecureP@ssw0rd2026!');
    await expect(page.getByText('Passwords match')).toBeVisible();

    // Test permission checkboxes
    const blockPrintingCheckbox = page.getByLabel('Block Printing');
    await blockPrintingCheckbox.check();
    expect(await blockPrintingCheckbox.isChecked()).toBe(true);

    const blockCopyingCheckbox = page.getByLabel('Block Copying');
    await blockCopyingCheckbox.check();
    expect(await blockCopyingCheckbox.isChecked()).toBe(true);

    // Click Protect PDF
    await page.getByRole('button', { name: 'Protect PDF' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Protected PDF/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download Protected PDF/i }).click();

    const download = await downloadPromise;
    // Verify filename format: <original>-protected.pdf
    expect(download.suggestedFilename()).toBe('six_pages-protected.pdf');

    const downloadPath = path.join(TMP_DIR, 'six_pages-protected.pdf');
    await download.saveAs(downloadPath);

    // Verify it requires a password (throws PasswordException without password)
    const requiresPw = await isPasswordProtected(downloadPath);
    expect(requiresPw).toBe(true);

    // Verify opening with correct password returns all 6 pages
    const pageCount = await openWithPassword(downloadPath, 'SecureP@ssw0rd2026!');
    expect(pageCount).toBe(6);
  });

  test('Protect PDF & Unlock PDF: round-trip verification preserving 6 pages and selectable text', async ({ page }) => {
    // Step 1: Protect six_pages.pdf with a known password
    await page.goto('/protect-pdf');
    const protectInput = page.locator('input[type="file"]');
    await protectInput.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    const passwordInput = page.locator('input[placeholder="Enter password..."]');
    await passwordInput.fill('RoundTripPass123!');
    const confirmInput = page.locator('input[placeholder="Re-enter password to confirm..."]');
    await confirmInput.fill('RoundTripPass123!');

    await page.getByRole('button', { name: 'Protect PDF' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Protected PDF/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download Protected PDF/i }).click();

    const download = await downloadPromise;
    const protectedPath = path.join(TMP_DIR, 'roundtrip-protected.pdf');
    await download.saveAs(protectedPath);

    // Verify protected path requires password
    expect(await isPasswordProtected(protectedPath)).toBe(true);

    // Step 2: Unlock with Unlock PDF tool
    await page.goto('/unlock-pdf');
    const unlockInput = page.locator('input[type="file"]');
    await unlockInput.setInputFiles(protectedPath);

    const unlockPassInput = page.locator('input[type="password"]');
    await unlockPassInput.fill('RoundTripPass123!');
    await page.getByRole('button', { name: 'Decrypt & Remove Password' }).click();

    const unlockDownloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Decrypted PDF/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download Decrypted PDF/i }).click();

    const unlockDownload = await unlockDownloadPromise;
    const decryptedPath = path.join(TMP_DIR, 'roundtrip-decrypted.pdf');
    await unlockDownload.saveAs(decryptedPath);

    // Verify decrypted output no longer requires password
    expect(await isPasswordProtected(decryptedPath)).toBe(false);

    // Verify all 6 pages are intact with original vector text
    const texts = await getPdfTexts(decryptedPath);
    expect(texts.length).toBe(6);
    expect(texts[0]).toContain('Page 1 Unique Content');
    expect(texts[5]).toContain('Page 6 Unique Content');
  });

  test('Protect PDF: already-encrypted input displays a clear error', async ({ page }) => {
    await page.goto('/protect-pdf');
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'encrypted.pdf'));

    // Should immediately display clear error message without attempting to re-encrypt
    await expect(
      page.getByText(/password-protected|encrypted with a password/i).first()
    ).toBeVisible({ timeout: 10000 });
  });

  test('Protect PDF: zero network requests contain document data', async ({ page }) => {
    const interceptedRequests: { url: string; postData: string | null }[] = [];

    page.on('request', (req) => {
      // Capture any POST/PUT data
      interceptedRequests.push({
        url: req.url(),
        postData: req.postData(),
      });
    });

    await page.goto('/protect-pdf');
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'six_pages.pdf'));

    const passwordInput = page.locator('input[placeholder="Enter password..."]');
    await passwordInput.fill('PrivacyFirstPass123!');
    const confirmInput = page.locator('input[placeholder="Re-enter password to confirm..."]');
    await confirmInput.fill('PrivacyFirstPass123!');

    await page.getByRole('button', { name: 'Protect PDF' }).click();
    await expect(page.getByRole('button', { name: /Download Protected PDF/i })).toBeVisible({ timeout: 15000 });

    // Assert that absolutely zero network requests carried PDF data or sensitive passwords
    expect(interceptedRequests.length).toBeGreaterThan(0);
    for (const req of interceptedRequests) {
      if (req.postData) {
        expect(req.postData).not.toContain('%PDF-');
        expect(req.postData).not.toContain('PrivacyFirstPass123!');
      }
    }
  });

  test('Unlock PDF: decrypts document and keeps selectable text without rasterization', async ({ page }) => {
    await page.goto('/unlock-pdf');
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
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
    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'highres_doc.pdf'));

    // Select Maximum Compression mode
    const rasterBtn = page.getByRole('button', { name: /Scan-aware/i });
    if (await rasterBtn.isVisible()) {
      await rasterBtn.click();
    }
    await page.getByRole('button', { name: /Maximum 96 DPI/i }).click();

    // Click Compress PDF
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Success screen
    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download/i })).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: /Download/i }).click();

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

  test('Excel to PDF: converts CSV spreadsheet into paginated PDF table with verified text and page count', async ({ page }) => {
    await page.goto('/excel-to-pdf');

    // Verify Experimental Notice
    await expect(page.getByText('Experimental Tool Notice')).toBeVisible();

    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'sample.csv'));

    // Verify sheet selector loaded the single CSV sheet
    await expect(page.getByText('sample.csv')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/1 sheet\(s\)/i)).toBeVisible();

    // Click Convert to PDF
    await page.getByRole('button', { name: /Convert to PDF/i }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Generated PDF/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download Generated PDF/i }).click();

    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('sample.pdf');

    const downloadPath = path.join(TMP_DIR, 'sample.pdf');
    await download.saveAs(downloadPath);

    // Verify PDF reopens and text matches cell values
    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(1);

    const texts = await getPdfTexts(downloadPath);
    const combinedText = texts.join(' ');
    expect(combinedText).toContain('Alice Smith');
    expect(combinedText).toContain('Engineering');
    expect(combinedText).toContain('$95000');
    expect(combinedText).toContain('Dmitri Ivanov');
    expect(combinedText).toContain('Привет');
  });

  test('Excel to PDF: converts multi-sheet workbook, handles wide columns, Unicode, and empty sheets', async ({ page }) => {
    await page.goto('/excel-to-pdf');

    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'multi_sheet.xlsx'));

    // Wait for sheet parsing
    await expect(page.getByText('multi_sheet.xlsx')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Employees')).toBeVisible();
    await expect(page.getByText('Wide_Sheet')).toBeVisible();
    await expect(page.getByText('Empty_Sheet')).toBeVisible();
    await expect(page.getByText('Empty', { exact: true })).toBeVisible();

    // Select all sheets including empty sheet
    const selectAllBtn = page.getByRole('button', { name: /Select All/i });
    if (await selectAllBtn.isVisible()) {
      await selectAllBtn.click();
    }

    // Convert to PDF
    await page.getByRole('button', { name: /Convert to PDF/i }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Generated PDF/i })).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: /Download Generated PDF/i }).click();

    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('multi_sheet.pdf');

    const downloadPath = path.join(TMP_DIR, 'multi_sheet.pdf');
    await download.saveAs(downloadPath);

    // Verify PDF structure and pages
    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(3);

    const texts = await getPdfTexts(downloadPath);
    const combinedText = texts.join(' ');

    // Sheet 1 content: Unicode, formatted currency, dates
    expect(combinedText).toContain('Alice Martin');
    expect(combinedText).toContain('$125,000.00');
    expect(combinedText).toContain('Björn Lindqvist');
    expect(combinedText).toContain('Elena Rostova');
    expect(combinedText).toContain('Привет');
    expect(combinedText).toContain('Καλημέρα');
    expect(combinedText).toContain('Carlos Muñoz');

    // Sheet 2 content: Wide sheet columns
    expect(combinedText).toContain('Metric_1');
    expect(combinedText).toContain('Metric_14');
    expect(combinedText).toContain('Value_1');

    // Sheet 3 content: Empty sheet handled without crashing
    expect(combinedText).toContain('Empty_Sheet');
    expect(combinedText).toContain('contains no data');
  });

  test('Excel to PDF: warns on high row count and supports cancellation', async ({ page }) => {
    await page.goto('/excel-to-pdf');

    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'large_sheet.xlsx'));

    // High row count warning banner should appear
    await expect(page.getByText('Large Spreadsheet Detected (1,101 Rows)')).toBeVisible({ timeout: 10000 });

    // Click Convert to PDF
    await page.getByRole('button', { name: /Convert to PDF/i }).click();

    // Verify cancellation button appears during processing
    const cancelBtn = page.getByRole('button', { name: 'Cancel Conversion' });
    await expect(cancelBtn).toBeVisible({ timeout: 5000 });
    await cancelBtn.click();

    // Verify view returns to idle configuration without errors
    await expect(page.getByRole('button', { name: /Convert to PDF/i })).toBeVisible({ timeout: 5000 });
  });

  test('PowerPoint to PDF: converts 4-slide presentation into PDF, matching slide count, text per page, and shapes', async ({ page }) => {
    await page.goto('/powerpoint-to-pdf');

    // Verify Experimental Notice
    await expect(page.getByText('Experimental Tool Notice: Approximate Layout Rendering')).toBeVisible();

    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'sample_deck.pptx'));

    // Wait for file card to appear
    await expect(page.getByText('sample_deck.pptx')).toBeVisible({ timeout: 10000 });

    // Click Convert to PDF
    await page.getByRole('button', { name: 'Convert to PDF' }).click();

    const downloadPromise = page.waitForEvent('download');
    await expect(page.getByRole('button', { name: /Download Generated Slide Deck/i })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Download Generated Slide Deck/i }).click();

    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('sample_deck.pdf');

    const downloadPath = path.join(TMP_DIR, 'sample_deck.pdf');
    await download.saveAs(downloadPath);

    // Verify PDF page count equals slide count (4)
    const pdfDoc = await loadPdf(downloadPath);
    expect(pdfDoc.getPageCount()).toBe(4);

    // Verify text on each slide
    const texts = await getPdfTexts(downloadPath);
    expect(texts.length).toBe(4);

    // Slide 1 text
    expect(texts[0]).toContain('Clinch Presentation Engine');
    expect(texts[0]).toContain('Client-Side In-Browser PPTX to PDF Typesetting');

    // Slide 2 text (Bullets + Unicode)
    expect(texts[1]).toContain('Core Engineering Capabilities');
    expect(texts[1]).toContain('High-Precision Local Typesetting');
    expect(texts[1]).toContain('Multilingual Unicode support');
    expect(texts[1]).toContain('Привет');
    expect(texts[1]).toContain('Καλημέρα');

    // Slide 3 text (Image slide)
    expect(texts[2]).toContain('Visual Media & Graphic Placement');

    // Slide 4 text (Shapes)
    expect(texts[3]).toContain('Shapes & Geometric Primitives');
    expect(texts[3]).toContain('Vector Rectangle');
    expect(texts[3]).toContain('Vector Ellipse');

    // Verify skipped element summary displays chart skipped
    await expect(page.getByText(/1 chart\(s\) skipped/i)).toBeVisible();
  });

  test('PowerPoint to PDF: explicitly rejects legacy .ppt files with clear guidance message', async ({ page }) => {
    await page.goto('/powerpoint-to-pdf');

    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'legacy.ppt'));

    // Calm amber notice banner should appear immediately
    await expect(
      page.getByText('This is an older PowerPoint file (.ppt). Clinch can convert .pptx files. Open it in PowerPoint, Keynote or Google Slides, save/export as .pptx, then add it here.')
    ).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Choose another file' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Try Again/i })).not.toBeVisible();
  });

  test('PowerPoint to PDF: handles corrupted pptx files gracefully without crashing', async ({ page }) => {
    await page.goto('/powerpoint-to-pdf');

    const input = page.locator('input[type="file"][multiple]').or(page.locator('input[type="file"]').last());
    await input.setInputFiles(path.join(FIXTURES_DIR, 'corrupted.pptx'));

    // Verify friendly error message is shown immediately with retry/reset available
    await expect(page.locator('div[role="alert"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Try Again/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Choose another file|Select Another File/i })).toBeVisible();
  });

  test('Deployment: deep links survive page refresh cleanly', async ({ page }) => {
    // 1. Direct deep link to /merge-pdf
    await page.goto('/merge-pdf');
    await expect(page.getByRole('heading', { name: 'Merge PDF' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Merge PDF' })).toBeVisible();

    // 2. Direct deep link to /excel-to-pdf
    await page.goto('/excel-to-pdf');
    await expect(page.getByRole('heading', { name: 'Excel to PDF' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Excel to PDF' })).toBeVisible();

    // 3. Direct deep link to /powerpoint-to-pdf
    await page.goto('/powerpoint-to-pdf');
    await expect(page.getByRole('heading', { name: 'PowerPoint to PDF' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'PowerPoint to PDF' })).toBeVisible();

    // 4. Verify footer mentions engine and privacy
    await expect(page.getByText('Clinch', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Origin-Isolated WebAssembly Engine')).toBeVisible();
    await expect(page.getByText('100% In-Memory RAM · Zero Cloud Uploads')).toBeVisible();
  });

  test('Network Audit: tools process documents with zero external requests and zero telemetry', async ({ page }) => {
    const foreignRequests: string[] = [];
    const leakedDocumentData: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      let hostname = '';
      try {
        hostname = new URL(url).hostname;
      } catch {
        return;
      }

      const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
      if (!isLocal && !url.startsWith('blob:') && !url.startsWith('data:')) {
        foreignRequests.push(url);
      }

      const postData = req.postData();
      if (postData && (postData.includes('%PDF-') || postData.includes('PK') || postData.length > 5000)) {
        leakedDocumentData.push(`${req.method()} ${url}`);
      }
    });

    // Run OCR locally
    await page.goto('/ocr-pdf');
    const inputOcr = page.locator('input[type="file"]');
    await inputOcr.setInputFiles(path.join(FIXTURES_DIR, 'scanned_doc.pdf'));
    await page.getByRole('button', { name: 'Start OCR Extraction' }).click();
    await expect(page.getByText('OCR Extraction Successful')).toBeVisible({ timeout: 40000 });

    // Run Protect PDF locally
    await page.goto('/protect-pdf');
    const inputProt = page.locator('input[type="file"]');
    await inputProt.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));
    await page.locator('input[placeholder="Enter password..."]').fill('localSecure!123');
    await page.locator('input[placeholder="Re-enter password to confirm..."]').fill('localSecure!123');
    await page.getByRole('button', { name: 'Protect PDF' }).click();
    await expect(page.getByRole('button', { name: /Download Protected PDF/i })).toBeVisible({ timeout: 15000 });

    // Assert strictly zero foreign requests and zero leaked payload bytes
    expect(foreignRequests).toEqual([]);
    expect(leakedDocumentData).toEqual([]);
  });

  test('Homepage Behavior: smart tool chooser and type-based auto-routing', async ({ page }) => {
    await page.goto('/');

    // 1. Single PDF dropped -> shows tool chooser
    const dropzoneInput = page.locator('input[type="file"]');
    await dropzoneInput.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));

    await expect(page.getByText('sample1.pdf')).toBeVisible();
    await expect(page.getByText('Choose an action for this document:')).toBeVisible();
    const actionChooser = page.locator('[data-testid="smart-tool-chooser"]').or(page.getByRole('dialog')).first();
    await expect(actionChooser.getByRole('button', { name: 'Compress PDF', exact: true })).toBeVisible();
    await expect(actionChooser.getByRole('button', { name: 'Split PDF', exact: true })).toBeVisible();

    // Click Compress PDF -> navigates to /compress-pdf with file carried through
    await actionChooser.getByRole('button', { name: 'Compress PDF', exact: true }).click();
    await expect(page).toHaveURL('/compress-pdf');
    await expect(page.getByText('sample1.pdf')).toBeVisible();
    await expect(page.getByText(/Original:\s+/i)).toBeVisible();

    // 2. Non-PDF dropped -> routes directly to converter
    await page.goto('/');
    const dropzoneImage = page.locator('input[type="file"]');
    await dropzoneImage.setInputFiles(path.join(FIXTURES_DIR, 'sample_image.jpg'));
    await expect(page).toHaveURL('/jpg-to-pdf');
    await expect(page.getByAltText('sample_image.jpg')).toBeVisible();

    // 3. Spreadsheet dropped -> routes to /excel-to-pdf
    await page.goto('/');
    const dropzoneExcel = page.locator('input[type="file"]');
    await dropzoneExcel.setInputFiles(path.join(FIXTURES_DIR, 'multi_sheet.xlsx'));
    await expect(page).toHaveURL('/excel-to-pdf');
    await expect(page.getByText('multi_sheet.xlsx')).toBeVisible();

    // 4. Presentation dropped -> routes to /powerpoint-to-pdf
    await page.goto('/');
    const dropzonePptx = page.locator('input[type="file"]');
    await dropzonePptx.setInputFiles(path.join(FIXTURES_DIR, 'sample_deck.pptx'));
    await expect(page).toHaveURL('/powerpoint-to-pdf');
    await expect(page.getByText('sample_deck.pptx')).toBeVisible();
  });

  test('Routing & 404: custom 404 page and dynamic route metadata', async ({ page }) => {
    // 1. Unknown route displays custom 404 page
    await page.goto('/unknown-page-route-404');
    await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
    await expect(page.getByText('404 Error')).toBeVisible();

    // Return to home button
    await page.getByRole('button', { name: /Return to Home/i }).click();
    await expect(page).toHaveURL('/');

    // 2. Dynamic route title and meta description
    await page.goto('/merge-pdf');
    await expect(page).toHaveTitle('Merge PDF Files Online Free & Private — Clinch');
    const metaDesc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(metaDesc).toContain('PDF');

    await page.goto('/protect-pdf');
    await expect(page).toHaveTitle(/Password Protect PDF with AES-256|Protect PDF.*Clinch/i);
  });

  test('File Size: warns on files >100MB and handles 50MB files without freezing', async ({ page }) => {
    // 1. Check >100MB warning in Merge PDF
    await page.goto('/merge-pdf');
    const mergeInput = page.locator('input[type="file"]');
    await mergeInput.setInputFiles(path.join(FIXTURES_DIR, 'hundred_mb.pdf'));

    await expect(page.getByText('Large File Notice')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Large file detected (>100MB)')).toBeVisible();

    // 2. Check >100MB warning in Compress PDF
    await page.goto('/compress-pdf');
    const compressInput = page.locator('input[type="file"]');
    await compressInput.setInputFiles(path.join(FIXTURES_DIR, 'hundred_mb.pdf'));

    await expect(page.getByText('Large File Notice')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Large file detected (>100MB)')).toBeVisible();

    // 3. Process 50MB PDF without freezing
    await page.goto('/compress-pdf');
    const compress50Input = page.locator('input[type="file"]');
    await compress50Input.setInputFiles(path.join(FIXTURES_DIR, 'fifty_mb.pdf'));

    await expect(page.getByText('fifty_mb.pdf')).toBeVisible({ timeout: 10000 });
    // In "Keep text selectable" mode, run compression on 50MB file
    await page.getByRole('button', { name: 'Compress PDF' }).click();
    await expect(page.getByRole('button', { name: /Download Compressed PDF/i })).toBeVisible({ timeout: 40000 });
  });

  test('PWA & Offline: valid manifest, icons, and registered service worker', async ({ page }) => {
    // 1. Manifest is accessible and valid JSON
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.name).toContain('Clinch');
    expect(manifestJson.start_url).toBe('/');
    expect(manifestJson.display).toBe('standalone');

    // 2. Favicon SVG is accessible
    const faviconRes = await page.request.get('/favicon.svg');
    expect(faviconRes.status()).toBe(200);
    const svgText = await faviconRes.text();
    expect(svgText).toContain('<svg');

    // 3. Service worker script is accessible and does not cache user data
    const swRes = await page.request.get('/sw.js');
    expect(swRes.status()).toBe(200);
    const swCode = await swRes.text();
    expect(swCode).toContain('clinch-app-');
    expect(swCode).toContain('Never intercept');
  });

  test('UI/UX Spec: Light & Dark theme toggle and semantic CSS tokens', async ({ page }) => {
    await page.goto('/');

    const toggleBtn = page.getByRole('button', { name: /switch to (dark|light) theme/i });
    await expect(toggleBtn).toBeVisible();

    // Check initial CSS variables in light mode
    const lightBg = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return s.getPropertyValue('--bg-canvas').trim() || s.getPropertyValue('--bg').trim();
    });
    const lightPrimary = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return s.getPropertyValue('--accent').trim() || s.getPropertyValue('--primary').trim();
    });
    expect(['#FFFFFF', '#FAF9F5', 'VAR(--BG-CANVAS)']).toContain(lightBg.toUpperCase());
    expect(['#2563EB', '#007AFF', 'VAR(--ACCENT)']).toContain(lightPrimary.toUpperCase());

    // Click toggle to switch to dark mode
    await toggleBtn.click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    const darkBg = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return s.getPropertyValue('--bg-canvas').trim() || s.getPropertyValue('--bg').trim();
    });
    const darkPrimary = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return s.getPropertyValue('--accent').trim() || s.getPropertyValue('--primary').trim();
    });
    expect(['#09090B', '#0C0E12', 'VAR(--BG-CANVAS)']).toContain(darkBg.toUpperCase());
    expect(['#3B82F6', '#0A84FF', 'VAR(--ACCENT)']).toContain(darkPrimary.toUpperCase());

    // Check localStorage persistence
    const savedTheme = await page.evaluate(() => localStorage.getItem('clinch-theme') || localStorage.getItem('clinch-theme-mode'));
    expect(savedTheme).toBe('dark');

    // Toggle back to light
    await toggleBtn.click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    const savedLight = await page.evaluate(() => localStorage.getItem('clinch-theme'));
    expect(savedLight).toBe('light');
  });

  test('UI/UX Spec: Homepage intro, search, categories, and card structure', async ({ page }) => {
    await page.goto('/');

    // 1. Spotlight Search & Filtering
    const searchInput = page.getByPlaceholder(/Search (tools|for a PDF tool)/i);
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Protect');
    await expect(page.getByText('Protect PDF').first()).toBeVisible();

    // Clear search button
    const clearBtn = page.getByRole('button', { name: 'Clear search' });
    await clearBtn.click();
    await expect(page.getByText('Merge PDF').first()).toBeVisible();

    // Empty search state
    await searchInput.fill('NonExistentToolXYZ');
    await expect(page.getByText('No matching tools')).toBeVisible();
    await page.getByRole('button', { name: 'Reset search filters' }).click();
    await expect(page.getByText('Merge PDF').first()).toBeVisible();

    // 2. Category Tabs
    await page.getByRole('tab', { name: 'Optimize' }).click();
    await expect(page.getByText('Compress PDF').first()).toBeVisible();

    await page.getByRole('tab', { name: 'All Tools' }).click();
    await expect(page.getByText('Merge PDF').first()).toBeVisible();
  });

  test('UI/UX Spec: Zero authentication UI and shared tool workspace consistency', async ({ page }) => {
    await page.goto('/');

    // 1. Verify NO authentication UI
    await expect(page.getByText(/sign in/i)).toHaveCount(0);
    await expect(page.getByText(/sign up/i)).toHaveCount(0);
    await expect(page.getByText(/log in/i)).toHaveCount(0);
    await expect(page.getByText(/log out/i)).toHaveCount(0);
    await expect(page.locator('button[aria-label*="account" i]')).toHaveCount(0);
    await expect(page.locator('button[aria-label*="profile" i]')).toHaveCount(0);

    // 2. Verify shared workspace back navigation
    await page.goto('/merge-pdf');
    const backLink = page.getByRole('link', { name: 'Back to all tools' });
    await expect(backLink).toBeVisible();
    await backLink.click();
    await expect(page).toHaveURL('/');

    // 3. Responsive check at mobile width
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const innerWidth = await page.evaluate(() => window.innerWidth);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });
});
