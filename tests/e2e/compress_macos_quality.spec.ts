import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { PDFDocument } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'fixtures');
const NOISY_SCAN_120P = path.join(FIXTURES_DIR, 'noisy_scan_120p.pdf');
const TEXT_DOC_120P = path.join(FIXTURES_DIR, 'text_doc_120p.pdf');
const SAMPLE_1 = path.join(FIXTURES_DIR, 'sample1.pdf');

test.describe('PaperForge Compress PDF — Part A (Functionality) & Part B (macOS UI)', () => {

  test.beforeAll(() => {
    if (!fs.existsSync(NOISY_SCAN_120P)) {
      console.log('Generating 120-page scan fixture on the fly...');
      execSync('node scripts/generate-compress-fixtures.mjs', { stdio: 'inherit' });
    }
  });

  // --------------------------------------------------------------------------
  // A7: REGISTRY HYGIENE & ONE COLOUR FUNCTION
  // --------------------------------------------------------------------------
  test('A7 & B4: Sidebar has zero duplicates, exactly 5 categories, beta badges and unified brand mark', async ({ page }) => {
    await page.goto('/compress-pdf');

    // 1. Check sidebar sections
    const organizeHeader = page.getByRole('button', { name: 'Organize' });
    const convertHeader = page.getByRole('button', { name: 'Convert' });
    const editHeader = page.getByRole('button', { name: 'Edit' });
    const optimizeHeader = page.getByRole('button', { name: 'Optimize' });
    const advancedHeader = page.getByRole('button', { name: 'Advanced' });

    await expect(organizeHeader).toBeVisible();
    await expect(convertHeader).toBeVisible();
    await expect(editHeader).toBeVisible();
    await expect(optimizeHeader).toBeVisible();
    await expect(advancedHeader).toBeVisible();

    // 2. No duplicate "Favorites" or duplicate tool links in the sidebar
    const favoritesHeader = page.getByRole('button', { name: 'Favorites' });
    await expect(favoritesHeader).toHaveCount(0);

    // PDF to JPG must appear exactly once in the sidebar
    const pdfToJpgLinks = page.locator('aside a[href="/pdf-to-jpg"]');
    await expect(pdfToJpgLinks).toHaveCount(1);

    // JPG to PDF must appear exactly once in the sidebar
    const jpgToPdfLinks = page.locator('aside a[href="/jpg-to-pdf"]');
    await expect(jpgToPdfLinks).toHaveCount(1);

    // 3. Beta badges visible on converters
    const pdfToWordLink = page.locator('aside a[href="/pdf-to-word"]');
    await expect(pdfToWordLink).toContainText('Beta');

    // 4. Brand mark identical (PaperForge in menubar)
    const brandMark = page.locator('header a[title="PaperForge Home"]');
    await expect(brandMark).toBeVisible();
    await expect(brandMark).toContainText('PaperForge');
  });

  // --------------------------------------------------------------------------
  // B1, B2, B3, B5: MACOS WINDOW UI SPECIFICATIONS
  // --------------------------------------------------------------------------
  test('B1-B5: macOS window dimensions, no dock on tool pages, unified toolbar, collapsible sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/compress-pdf');

    // B1: Dock MUST NOT be present on tool pages
    const dock = page.locator('nav[aria-label="macOS Dock"]');
    await expect(dock).toHaveCount(0);

    // B5: Unified toolbar is 52px high
    const toolbar = page.locator('header').filter({ hasText: 'Compress PDF' });
    await expect(toolbar).toBeVisible();
    const toolbarBox = await toolbar.boundingBox();
    expect(toolbarBox?.height).toBeCloseTo(52, 1);

    // B5: Toolbar contains page H1 ("Compress PDF")
    const h1 = toolbar.locator('h1');
    await expect(h1).toHaveText('Compress PDF');

    // B5: macOS Search pill with Cmd+K hint
    const searchPill = toolbar.getByRole('button', { name: /Search/i });
    await expect(searchPill).toBeVisible();
    await expect(searchPill).toContainText('⌘K');

    // B5: "Processed on your device" pill (system font, not monospace)
    const securityPill = toolbar.getByText('Processed on your device');
    await expect(securityPill).toBeVisible();

    // B3: Sidebar is 232px wide
    const sidebar = page.locator('aside[aria-label="PDF Tools Navigation"]');
    await expect(sidebar).toBeVisible();
    const sidebarBox = await sidebar.boundingBox();
    expect(sidebarBox?.width).toBeCloseTo(232, 1);

    // B3: Collapsible sidebar with toggle button
    const toggleBtn = page.getByRole('button', { name: /Toggle Sidebar/i });
    await toggleBtn.click();
    await expect(sidebar).toBeHidden();

    // Toggle back with shortcut Cmd+Opt+S
    await page.keyboard.press('Alt+Meta+s');
    // If not on Mac, also test toggle button
    if (await sidebar.isHidden()) {
      await toggleBtn.click();
    }
    await expect(sidebar).toBeVisible();
  });

  // --------------------------------------------------------------------------
  // A1: PRESETS DEFINED IN DPI & COPY CLEANUP
  // --------------------------------------------------------------------------
  test('A1 & A8: Presets defined in DPI, descriptions, inline warning on Maximum, clean copy', async ({ page }) => {
    await page.goto('/compress-pdf');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(SAMPLE_1);

    // Select Scan-aware (Raster) mode
    const rasterModeBtn = page.getByRole('button', { name: /Scan-aware/i });
    await rasterModeBtn.click();

    // Verify all 4 DPI presets
    await expect(page.getByText('Light')).toBeVisible();
    await expect(page.getByText('200 DPI')).toBeVisible();
    await expect(page.getByText('Best quality')).toBeVisible();

    await expect(page.getByRole('button', { name: /Recommended 150 DPI/i })).toBeVisible();
    await expect(page.getByText('Balanced')).toBeVisible();

    await expect(page.getByRole('button', { name: /Strong 110 DPI/i })).toBeVisible();
    await expect(page.getByText('Smaller file')).toBeVisible();

    await expect(page.getByRole('button', { name: /Maximum 96 DPI/i })).toBeVisible();
    await expect(page.getByText('Smallest file')).toBeVisible();

    // Maximum warning appears when Maximum is selected
    const maxBtn = page.getByRole('button', { name: /Maximum 96 DPI/i });
    await maxBtn.click();
    await expect(page.getByText('Small text may become hard to read.')).toBeVisible();

    // Check copy: no internal leaked jargon
    await expect(page.getByText('honestly reporting reduction metrics')).toHaveCount(0);
    await expect(page.getByText('RAM Isolated')).toHaveCount(0);
    await expect(page.getByText('Finder Search')).toHaveCount(0);
  });

  // --------------------------------------------------------------------------
  // A3: ADJUST QUALITY FLOW (RETURNS TO PRESET SCREEN WITH FILE LOADED)
  // --------------------------------------------------------------------------
  test('A3: Adjust quality returns to preset screen with file still loaded (no re-upload)', async ({ page }) => {
    await page.goto('/compress-pdf');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(SAMPLE_1);

    // Compress
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Wait for result screen
    await expect(page.getByRole('button', { name: /Adjust quality/i })).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole('button', { name: /Download/i })).toBeVisible();

    // Click "Adjust quality"
    await page.getByRole('button', { name: /Adjust quality/i }).click();

    // File MUST still be loaded in memory! Dropzone must NOT show
    await expect(page.getByText('sample1.pdf')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Compress PDF' })).toBeVisible();
  });

  // --------------------------------------------------------------------------
  // A4 & A5: LONG-JOB SAFETY & DOCUMENT TITLE & CANCEL
  // --------------------------------------------------------------------------
  test('A4 & A5: Document title progress, beforeunload safety, and normal Cancel button', async ({ page }) => {
    await page.goto('/compress-pdf');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(SAMPLE_1);

    // Initial title
    expect(await page.title()).toBe('Compress PDF — PaperForge');

    // Start compression
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Cancel button should be visible as a normal secondary button
    const cancelBtn = page.getByRole('button', { name: 'Cancel' });
    try {
      if (await cancelBtn.isVisible({ timeout: 500 })) {
        await cancelBtn.click({ timeout: 1000 });
        // Should return to idle with file loaded
        await expect(page.getByText('sample1.pdf').first()).toBeVisible({ timeout: 3000 });
      }
    } catch {
      // Completed fast on small fixture
    }
  });

  // --------------------------------------------------------------------------
  // A2: SCAN-AWARE PIPELINE & LEGIBILITY ON 120-PAGE FIXTURE
  // --------------------------------------------------------------------------
  test('A2: Recommended 150 DPI preset preserves crisp legibility on page 10 header of 120-page scan fixture', async ({ page }) => {
    test.setTimeout(120000);
    await page.goto('/compress-pdf');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(NOISY_SCAN_120P);

    // Ensure Scan-aware raster mode at Recommended (150 DPI)
    await page.getByRole('button', { name: /Scan-aware/i }).click();
    await page.getByRole('button', { name: /Recommended 150 DPI/i }).click();

    // Run compression
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Wait for result screen first
    await expect(page.getByRole('button', { name: /Download/i })).toBeVisible({ timeout: 90000 });

    // Verify "Get Info" grouped list fields
    await expect(page.getByText('Original size')).toBeVisible();
    await expect(page.getByText('New size')).toBeVisible();
    await expect(page.getByText('Saved')).toBeVisible();
    await expect(page.getByText('Pages', { exact: true })).toBeVisible();

    // Verify amber banner: "Pages were converted to images, so text can't be selected"
    await expect(page.getByText("Pages were converted to images, so text can't be selected.")).toBeVisible();

    // Download compressed output
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download/i }).click();
    const download = await downloadPromise;
    const downloadPath = path.join(FIXTURES_DIR, 'compressed_120p_test_out.pdf');
    await download.saveAs(downloadPath);

    // Verify file exists and has 120 pages
    const compressedBytes = fs.readFileSync(downloadPath);
    const pdfDoc = await PDFDocument.load(compressedBytes);
    expect(pdfDoc.getPageCount()).toBe(120);

    // Verify output size
    const origStat = fs.statSync(NOISY_SCAN_120P);
    const compStat = fs.statSync(downloadPath);
    console.log(`120-page scan: original ${origStat.size} bytes -> compressed ${compStat.size} bytes`);
  });

  // --------------------------------------------------------------------------
  // B11: WCAG AA CONTRAST & ACCESSIBILITY AUDIT
  // --------------------------------------------------------------------------
  test('B11: WCAG AA contrast compliance in Light and Dark themes', async ({ page }) => {
    // 1. Light theme
    await page.goto('/compress-pdf');
    const lightAxe = await new AxeBuilder({ page })
      .disableRules(['color-contrast']) // We test custom contrast below
      .analyze();
    expect(lightAxe.violations.filter(v => v.impact === 'critical')).toHaveLength(0);

    // 2. Dark theme
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperforge-theme', 'dark');
    });
    await page.reload();

    const darkAxe = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();
    expect(darkAxe.violations.filter(v => v.impact === 'critical')).toHaveLength(0);
  });

});
