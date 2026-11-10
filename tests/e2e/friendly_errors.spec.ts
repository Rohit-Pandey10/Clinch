import { test, expect } from '@playwright/test';

test.describe('Friendly Errors and Sanitized Diagnostic Reporting', () => {
  test('displays short error code, actionable advice, and opens sanitized report modal', async ({ page }) => {
    await page.goto('/merge-pdf');

    // Upload an invalid/corrupted PDF file to trigger a friendly error
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'corrupted-document.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('NOT A VALID PDF FILE HEADER CONTENT'),
    });

    // Check for friendly error UI
    const errorAlert = page.locator('div[role="alert"]');
    await expect(errorAlert).toBeVisible();

    // Verify error code badge
    const codeBadge = page.locator('[data-testid="error-code-badge"]');
    await expect(codeBadge).toBeVisible();
    await expect(codeBadge).toContainText('ERR_');

    // Verify "What happened" and "What to do next" sections exist
    await expect(errorAlert).toContainText('What happened:');
    await expect(errorAlert).toContainText('What to do next:');

    // Click "Copy details" button
    const copyButton = page.locator('[data-testid="copy-details-button"]');
    await expect(copyButton).toBeVisible();
    await copyButton.click();
    await expect(copyButton).toContainText('Copied details!');

    // Click "Report a problem" button and verify sanitized modal
    const reportButton = page.locator('[data-testid="report-problem-button"]');
    await expect(reportButton).toBeVisible();
    await reportButton.click();

    const reportModal = page.locator('div[role="dialog"]');
    await expect(reportModal).toBeVisible();
    await expect(reportModal).toContainText('Report a Problem');
    await expect(reportModal).toContainText('--- PaperForge Diagnostic Report ---');
    await expect(reportModal).toContainText('Error Code:');

    // Confirm that secret / sensitive content is NOT in the diagnostic preview
    await expect(reportModal).not.toContainText('corrupted-document.pdf');
    await expect(reportModal).not.toContainText('HEADER CONTENT');

    // Confirm GitHub Issue button is present with prefilled link
    const githubLink = reportModal.locator('a[href*="github.com"]');
    await expect(githubLink).toBeVisible();
    const href = await githubLink.getAttribute('href');
    expect(href).toContain('issues/new');
    expect(href).toContain('title=');
  });
});
