import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

test.describe('Results Safety and Unsaved Download Protection', () => {
  test('keeps result in memory, shows Download Again after first save, and prevents accidental loss', async ({ page }) => {
    await page.goto('/rotate-pdf');

    // Create a 1-page PDF
    const pdfDoc = await PDFDocument.create();
    pdfDoc.addPage([400, 400]);
    const pdfBytes = await pdfDoc.save();

    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'unsaved-doc.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(pdfBytes),
    });

    // Rotate and process
    const rotateBtn = page.getByRole('button', { name: /All \+90/i });
    await rotateBtn.click();

    const saveBtn = page.getByRole('button', { name: /Save Rotated PDF/i });
    await saveBtn.click();

    // Verify Success screen appears
    const downloadBtn = page.locator('[data-testid="primary-download-button"]');
    await expect(downloadBtn).toBeVisible();
    await expect(downloadBtn).toContainText('Download');

    // Set up download listener and click download
    const downloadPromise = page.waitForEvent('download');
    await downloadBtn.click();
    await downloadPromise;

    // After downloading, button updates to "Download Again" and status confirms saved in memory
    await expect(downloadBtn).toContainText(/Download [aA]gain/);
    const savedBadge = page.locator('[data-testid="downloaded-status-badge"]');
    await expect(savedBadge).toBeVisible();
    await expect(savedBadge).toContainText('Saved to your device');
  });
});
