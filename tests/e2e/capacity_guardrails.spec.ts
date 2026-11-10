import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

test.describe('Capacity Guardrails on Weak and Mobile Devices', () => {
  test('displays device optimization notice and selects lighter preset on throttled mobile viewport', async ({ page }) => {
    // 1. Emulate low-memory mobile device profile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 1 });
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 });
    });

    await page.goto('/compress-pdf');

    // 2. Generate multi-page PDF fixture
    const pdfDoc = await PDFDocument.create();
    for (let i = 0; i < 20; i++) {
      const p = pdfDoc.addPage([595, 842]);
      p.drawText(`Page ${i + 1} of 20 with content`, { x: 50, y: 750, size: 14 });
    }
    const pdfBytes = await pdfDoc.save();

    // 3. Upload to dropzone via setInputFiles
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'large-multipage-doc.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(pdfBytes),
    });

    // 4. Assert that Capacity Guardrail notice appears
    const guardrailNotice = page.locator('[data-testid="capacity-guardrail-notice"]');
    await expect(guardrailNotice).toBeVisible();
    await expect(guardrailNotice).toContainText('Using a lighter setting so your device can handle this file');
  });
});
