import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import path from 'path';
import fs from 'fs';

// Helper to create valid fixture PDF
async function createSamplePDF(pageCount: number = 3): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 1; i <= pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`Sample Document Page ${i}`, { x: 50, y: 550, size: 18 });
  }
  return await doc.save();
}

// 1x1 mock PNG
const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

test.describe('Mobile Phone First-Class Experience', () => {
  const fixturePdfPath = path.resolve('/tmp/mobile_test_doc.pdf');
  const fixtureImgPath = path.resolve('/tmp/mobile_test_img.png');

  test.beforeAll(async () => {
    const pdfBytes = await createSamplePDF(3);
    fs.writeFileSync(fixturePdfPath, Buffer.from(pdfBytes));
    fs.writeFileSync(fixtureImgPath, TINY_PNG_BUFFER);
  });

  test.afterAll(() => {
    try {
      if (fs.existsSync(fixturePdfPath)) fs.unlinkSync(fixturePdfPath);
      if (fs.existsSync(fixtureImgPath)) fs.unlinkSync(fixtureImgPath);
    } catch {}
  });

  test('Layout at <= 700px hides traffic lights and provides compact top bar with search button', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/merge-pdf');
    await page.waitForLoadState('networkidle');

    // Traffic lights are hidden on mobile
    const trafficLights = page.locator('header a[aria-label="Close window"]');
    await expect(trafficLights).toBeHidden();

    // Visible mobile search button exists and has >= 44px touch target
    const searchBtn = page.getByTestId('mobile-search-button');
    await expect(searchBtn).toBeVisible();
    const box = await searchBtn.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);

    // Clicking mobile search button opens Spotlight full-screen
    await searchBtn.click();
    const spotlightInput = page.getByPlaceholder('Search tools, actions, file types...');
    await expect(spotlightInput).toBeVisible();

    // Done button closes spotlight
    const closeBtn = page.getByTestId('spotlight-mobile-close');
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await expect(spotlightInput).toBeHidden();
  });

  test('Bottom-sheet tool picker opens and offers min 44px touch targets', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/compress-pdf');

    const pickerBtn = page.getByLabel('Choose another PDF tool');
    await expect(pickerBtn).toBeVisible();
    await pickerBtn.click();

    await expect(page.getByText('Switch PDF Tool')).toBeVisible();
    const doneBtn = page.getByRole('button', { name: 'Done' });
    await expect(doneBtn).toBeVisible();
    const doneBox = await doneBtn.boundingBox();
    expect(doneBox?.height).toBeGreaterThanOrEqual(44);

    // Switch tool to Merge PDF
    await page.getByRole('link', { name: 'Merge PDF' }).first().click();
    await expect(page).toHaveURL(/.*merge-pdf/);
  });

  test('Reordering has explicit Move Up/Down buttons and drag handle in FileList and Organize', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 915 });
    await page.goto('/merge-pdf');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles([fixturePdfPath, fixturePdfPath]);

    // Check explicit Move Up / Move Down buttons exist
    const moveUpButtons = page.getByLabel(/Move .* up/);
    const moveDownButtons = page.getByLabel(/Move .* down/);
    await expect(moveUpButtons.first()).toBeVisible();
    await expect(moveDownButtons.first()).toBeVisible();

    // Check touch target >= 44px
    const upBox = await moveUpButtons.first().boundingBox();
    expect(upBox?.height).toBeGreaterThanOrEqual(44);
    expect(upBox?.width).toBeGreaterThanOrEqual(44);

    // Check drag handle exists
    const dragHandles = page.getByLabel('Drag to reorder');
    await expect(dragHandles.first()).toBeVisible();
  });

  test('JPG to PDF supports camera capture input, rotate, and crop-to-edges', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/jpg-to-pdf');

    // Camera input has capture="environment"
    const cameraInput = page.locator('input[capture="environment"]');
    await expect(cameraInput).toHaveAttribute('accept', 'image/*');

    // "Scan with camera" button visible
    const scanBtn = page.getByTestId('scan-with-camera-button');
    await expect(scanBtn).toBeVisible();

    // Upload an image fixture
    const dropzoneInput = page.locator('input[type="file"]').first();
    await dropzoneInput.setInputFiles([fixtureImgPath]);

    // Check per-image actions: Rotate, Crop, Move, and Add more
    await expect(page.getByLabel(/Rotate image 1/)).toBeVisible();
    await expect(page.getByLabel(/Auto crop edges on image 1/)).toBeVisible();
    await expect(page.getByTestId('camera-add-more-button')).toBeVisible();

    // Check sticky action bar generate button has >= 44px height
    const generateBtn = page.getByTestId('generate-pdf-button');
    await expect(generateBtn).toBeVisible();
    const genBox = await generateBtn.boundingBox();
    expect(genBox?.height).toBeGreaterThanOrEqual(44);
  });

  test('Compress PDF supports target size presets and reachable estimation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/compress-pdf');

    const highResFixture = path.resolve('tests/fixtures/highres_doc.pdf');
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(highResFixture);

    // Wait for file analysis to complete and settings panel to appear
    await expect(page.getByText('Original:')).toBeVisible({ timeout: 15000 });

    // Toggle Compress to target size
    const targetToggle = page.getByTestId('target-size-toggle');
    await expect(targetToggle).toBeVisible();
    await targetToggle.click();

    // Verify presets are displayed: Under 200 KB, Under 500 KB, Under 1 MB, Under 2 MB, Custom
    await expect(page.getByRole('button', { name: 'Under 200 KB' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Under 500 KB' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Under 1 MB' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Under 2 MB' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Custom' })).toBeVisible();

    // Click Under 200 KB preset
    await page.getByRole('button', { name: 'Under 200 KB' }).click();

    // Compress
    await page.getByRole('button', { name: 'Compress PDF' }).click();

    // Results screen appears with download & share buttons
    await expect(page.getByTestId('compress-download-button')).toBeVisible({ timeout: 25000 });
  });

  test('Web Share Target page displays local offline notice and iOS compatibility', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/share-target');

    await expect(page.getByText('Received Shared Files')).toBeVisible();
    await expect(page.getByText(/iOS Safari does not support the PWA Share Target standard/)).toBeVisible();
  });

  test('Offline indicator and Airplane mode hint are present', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await expect(page.getByTestId('offline-ready-indicator')).toBeVisible();

    await page.goto('/privacy');
    await expect(page.getByTestId('airplane-mode-proof-card')).toBeVisible();
    await expect(page.getByText(/Try Airplane Mode/)).toBeVisible();
  });

  test('Data-light loading size indicators are present on engine tools', async ({ page }) => {
    await page.goto('/ocr-pdf');
    await expect(page.getByTestId('ocr-engine-notice')).toBeVisible();
    await expect(page.getByText('~15 MB')).toBeVisible();

    await page.goto('/word-to-pdf');
    await expect(page.getByTestId('office-engine-notice')).toBeVisible();
    await expect(page.getByText('~1.5 MB')).toBeVisible();

    await page.goto('/protect-pdf');
    await expect(page.getByTestId('qpdf-engine-notice')).toBeVisible();
    await expect(page.getByText('~1.8 MB WASM')).toBeVisible();
  });
});
