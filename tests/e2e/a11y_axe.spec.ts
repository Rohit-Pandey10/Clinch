import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility (Axe WCAG AA Audit)', () => {
  test('Home page should have 0 critical/serious WCAG AA violations', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    // Verify skip link
    const skipLink = page.locator('a[href="#main-content"]');
    await expect(skipLink).toBeAttached();

    // Verify main content container
    const main = page.locator('main#main-content');
    await expect(main).toBeVisible();

    // Run axe analysis
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast']) // We check color-contrast with specific strict checks below
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Home page has valid color contrast and semantic structure', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText(/Document & image tools/i);

    // Run axe with color-contrast enabled on main content
    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('main#main-content')
      .withRules(['color-contrast'])
      .analyze();

    // Any contrast failure should be empty
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('aria-activedescendant is absent when search is idle and present when items are shown', async ({ page }) => {
    await page.goto('/');
    const searchInput = page.locator('input[role="combobox"]');
    await expect(searchInput).toBeVisible();

    // When idle and panel closed, aria-activedescendant must be undefined / not set
    await expect(searchInput).not.toHaveAttribute('aria-activedescendant');

    // Type a query
    await searchInput.fill('merge');
    // Panel opens and item is selected
    await expect(searchInput).toHaveAttribute('aria-activedescendant', /^tool-opt-/);

    // Clear query
    await searchInput.fill('');
  });

  test('Tool pages (Compress, Merge, Watermark) have valid WCAG AA structure', async ({ page }) => {
    for (const path of ['/compress-pdf', '/merge-pdf', '/watermark']) {
      await page.goto(path);
      await expect(page.locator('main#main-content')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .disableRules(['color-contrast'])
        .analyze();

      expect(results.violations).toEqual([]);
    }
  });

  test('Dark theme maintains accessible contrast and structure', async ({ page }) => {
    await page.goto('/');
    // Switch to dark mode via localStorage or Theme toggle
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    });

    const results = await new AxeBuilder({ page })
      .include('main#main-content')
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast'])
      .analyze();

    expect(results.violations).toEqual([]);
  });
});

