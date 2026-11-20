import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.join(__dirname, '../fixtures');

test.describe('Office Legacy File Handling & Upfront Validation', () => {
  test('PowerPoint to PDF: detects real .ppt fixture (OLE2 header) and renders calm amber notice', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/powerpoint-to-pdf');

    // Verify Dropzone copy and accept attribute
    const input = page.locator('input[type="file"]');
    await expect(input).toHaveAttribute('accept', '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation');
    await expect(page.getByText('Drop a .pptx file here')).toBeVisible();

    // Upload real OLE2 .ppt
    await input.setInputFiles(path.join(FIXTURES_DIR, 'real_ole2.ppt'));

    // Assert calm amber notice with role="status"
    const notice = page.locator('div[role="status"]');
    await expect(notice).toBeVisible({ timeout: 5000 });

    // Assert exact copy requested by user
    await expect(
      notice.getByText(
        'This is an older PowerPoint file (.ppt). Clinch can convert .pptx files. Open it in PowerPoint, Keynote or Google Slides, save/export as .pptx, then add it here.'
      )
    ).toBeVisible();

    // Assert filename display
    await expect(notice.getByText('real_ole2.ppt')).toBeVisible();

    // Assert primary button is "Choose another file" and NO "Try Again" button
    const chooseBtn = notice.getByRole('button', { name: 'Choose another file' });
    await expect(chooseBtn).toBeVisible();
    await expect(page.getByRole('button', { name: /Try Again/i })).not.toBeVisible();

    // Assert red error screen is NOT rendered
    await expect(page.getByText('Operation Could Not Complete')).not.toBeVisible();

    // Assert collapsible "How to convert" section
    const howToBtn = notice.getByRole('button', { name: /How to convert to \.pptx/i });
    await expect(howToBtn).toBeVisible();
    await howToBtn.click();

    // Assert 3 short steps for PowerPoint, Keynote, and Google Slides
    await expect(notice.getByText('1. Microsoft PowerPoint')).toBeVisible();
    await expect(notice.getByText('2. Apple Keynote (macOS)')).toBeVisible();
    await expect(notice.getByText('3. Google Slides (Web)')).toBeVisible();

    // Reset back to dropzone
    await chooseBtn.click();
    await expect(page.getByText('Drop a .pptx file here')).toBeVisible();

    // Assert no console errors
    expect(consoleErrors).toEqual([]);
  });

  test('PowerPoint to PDF: detects renamed .ppt (OLE2 header inside .pptx extension)', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/powerpoint-to-pdf');

    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'renamed_ole2.pptx'));

    const notice = page.locator('div[role="status"]');
    await expect(notice).toBeVisible({ timeout: 5000 });

    await expect(
      notice.getByText(
        'This is an older PowerPoint file (.ppt). Clinch can convert .pptx files. Open it in PowerPoint, Keynote or Google Slides, save/export as .pptx, then add it here.'
      )
    ).toBeVisible();

    await expect(notice.getByText('renamed_ole2.pptx')).toBeVisible();
    await expect(notice.getByRole('button', { name: 'Choose another file' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Try Again/i })).not.toBeVisible();
    await expect(page.getByText('Operation Could Not Complete')).not.toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('PowerPoint to PDF: handles corrupted .pptx with role="alert" and readable UI text', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/powerpoint-to-pdf');

    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'corrupted_zip.pptx'));

    // Assert error alert is announced to screen readers with role="alert"
    const alert = page.locator('div[role="alert"]');
    await expect(alert).toBeVisible({ timeout: 5000 });
    await expect(alert.getByText(/Invalid or Damaged Document|Operation Could Not Complete/).first()).toBeVisible();

    // Assert error text is normal UI font (not monospace)
    const errorText = alert.locator('p').first();
    await expect(errorText).toBeVisible();
    const className = await errorText.getAttribute('class');
    expect(className).not.toContain('font-mono');
    expect(className).toContain('font-sans');

    // Can reset back to dropzone
    await alert.getByRole('button', { name: /Choose another file|Select Another File/i }).click();
    await expect(page.getByText('Drop a .pptx file here')).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('PowerPoint to PDF: processes valid .pptx completely with zero console errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/powerpoint-to-pdf');

    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'sample_deck.pptx'));

    // Configuration view appears with file details
    await expect(page.getByText('sample_deck.pptx')).toBeVisible({ timeout: 10000 });
    const convertBtn = page.getByRole('button', { name: 'Convert to PDF' });
    await expect(convertBtn).toBeVisible();

    await convertBtn.click();

    // Verify successful conversion
    await expect(page.getByText(/Download Generated Slide Deck/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Conversion Summary: 4 Slide\(s\) Converted/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('PowerPoint to PDF: suggests right tool when another file type is dropped', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/powerpoint-to-pdf');

    const input = page.locator('input[type="file"]');
    await input.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));

    // Inline suggestion banner appears
    const suggestion = page.locator('div[role="status"]');
    await expect(suggestion).toBeVisible({ timeout: 5000 });
    await expect(suggestion.getByText(/You dropped a PDF document/i)).toBeVisible();
    await expect(suggestion.getByRole('link', { name: /Open PDF Tools/i })).toBeVisible();

    // Dismiss recommendation
    await suggestion.getByRole('button', { name: /Dismiss/i }).click();
    await expect(page.getByText('Drop a .pptx file here')).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('Word to PDF: detects legacy .doc (OLE2) and renamed .doc with calm amber notice', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/word-to-pdf');

    const input = page.locator('input[type="file"]');
    await expect(input).toHaveAttribute('accept', '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    await expect(page.getByText('Drop a .docx file here')).toBeVisible();

    // 1. Real OLE2 .doc
    await input.setInputFiles(path.join(FIXTURES_DIR, 'real_ole2.doc'));

    const notice = page.locator('div[role="status"]');
    await expect(notice).toBeVisible({ timeout: 5000 });
    await expect(
      notice.getByText(
        'This is an older Word file (.doc). Clinch can convert .docx files. Open it in Word, Pages or Google Docs, save/export as .docx, then add it here.'
      )
    ).toBeVisible();
    await expect(notice.getByRole('button', { name: 'Choose another file' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Try Again/i })).not.toBeVisible();

    // 2. Renamed OLE2 .docx
    await notice.getByRole('button', { name: 'Choose another file' }).click();
    await input.setInputFiles(path.join(FIXTURES_DIR, 'renamed_ole2.docx'));

    await expect(
      page.getByText(
        'This is an older Word file (.doc). Clinch can convert .docx files. Open it in Word, Pages or Google Docs, save/export as .docx, then add it here.'
      )
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('Excel to PDF: accepts modern and legacy spreadsheets and suggests right tool for PDF', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/excel-to-pdf');

    const input = page.locator('input[type="file"]');
    await expect(input).toHaveAttribute('accept', '.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv');
    await expect(page.getByText('Drop a spreadsheet (.xlsx, .xls, .csv) here')).toBeVisible();

    // Dropping PDF suggests PDF tools
    await input.setInputFiles(path.join(FIXTURES_DIR, 'sample1.pdf'));
    const suggestion = page.locator('div[role="status"]');
    await expect(suggestion).toBeVisible({ timeout: 5000 });
    await expect(suggestion.getByText(/You dropped a PDF document/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});

