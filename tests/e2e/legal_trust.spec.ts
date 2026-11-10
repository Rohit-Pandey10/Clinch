import { test, expect } from '@playwright/test';

test.describe('Legal and Trust Pages', () => {
  test('footer displays app version, legal routes, and developer links', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await expect(footer).toBeVisible();
    await expect(footer).toContainText('PaperForge Studio');
    await expect(footer).toContainText('v1.0.0');

    // Check footer links
    await expect(footer.locator('a[href="/privacy"]')).toBeVisible();
    await expect(footer.locator('a[href="/terms"]')).toBeVisible();
    await expect(footer.locator('a[href="/licenses"]')).toBeVisible();
    await expect(footer.locator('a[href*="github.com"][href*="issues"]')).toBeVisible();
  });

  test('terms page displays 100% in-browser processing and file ownership terms', async ({ page }) => {
    await page.goto('/terms');
    await expect(page.locator('h1')).toContainText('Terms of Service');
    await expect(page.locator('body')).toContainText('100% In-Browser Execution');
    await expect(page.locator('body')).toContainText('You retain full and exclusive ownership');
    await expect(page.locator('body')).toContainText('MIT License');
  });

  test('licenses page lists audited open-source dependencies with filtering', async ({ page }) => {
    await page.goto('/licenses');
    await expect(page.locator('h1')).toContainText('Open Source Licences');

    // Confirm key libraries are present
    await expect(page.locator('body')).toContainText('pdf-lib');
    await expect(page.locator('body')).toContainText('pdfjs-dist');
    await expect(page.locator('body')).toContainText('tesseract.js');

    // Test filter input
    const searchInput = page.getByPlaceholder(/Filter dependencies/i);
    await searchInput.fill('pdf-lib');
    await expect(page.locator('a[href*="Hopding/pdf-lib"]')).toBeVisible();
  });

  test('privacy policy clarifies zero cloud uploads and default-disabled analytics', async ({ page }) => {
    await page.goto('/privacy');
    await expect(page.locator('h1')).toContainText('Privacy & Local Architecture');
    await expect(page.locator('body')).toContainText('Zero Cloud Uploads');
    await expect(page.locator('body')).toContainText('No Analytics, Trackers, or Cookies');
    await expect(page.locator('body')).toContainText('strictly disabled by default');
  });
});
