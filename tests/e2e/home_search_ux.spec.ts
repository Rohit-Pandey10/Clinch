import { test, expect } from '@playwright/test';

test.describe('Home Search & Category Navigation UX', () => {
  test('typing a search query hides universal dropzone and popular shortcuts, showing matching tool cards immediately', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Initially, universal dropzone and popular shortcuts are visible
    const dropzone = page.locator('text=Drop a PDF or image here');
    await expect(dropzone).toBeVisible();

    const popularStrip = page.locator('[data-testid="popular-strip"]');
    await expect(popularStrip).toBeVisible();

    // Type "compress" into search input
    const searchInput = page.getByPlaceholder(/Search tools, actions, shortcuts/i);
    await searchInput.fill('compress');

    // Universal dropzone and popular shortcuts must be hidden
    await expect(dropzone).toBeHidden();
    await expect(popularStrip).toBeHidden();

    // Matching tool card "Compress PDF" is directly visible
    const compressCard = page.locator('[data-testid="tool-card"][data-tool-id="compress-pdf"]');
    await expect(compressCard).toBeVisible();

    // Clear search using the X button
    const clearButton = page.getByRole('button', { name: 'Clear search' });
    await clearButton.click();

    // Dropzone and popular shortcuts reappear
    await expect(dropzone).toBeVisible();
    await expect(popularStrip).toBeVisible();
  });

  test('switching category tab clears search query and displays category tools without empty state', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByPlaceholder(/Search tools, actions, shortcuts/i);
    await searchInput.fill('compress');

    // Click "Edit" category tab
    const editTab = page.getByRole('tab', { name: 'Edit' });
    await editTab.click();

    // Search input should be cleared
    await expect(searchInput).toHaveValue('');

    // All 4 Edit tools should be displayed (not "No matching tools")
    const toolsGrid = page.locator('[data-testid="tools-grid"]');
    await expect(toolsGrid.locator('[data-testid="tool-card"]')).toHaveCount(4);
    await expect(page.locator('text=No matching tools')).toBeHidden();

    // Dropzone is visible when search query is cleared
    const dropzone = page.locator('text=Drop a PDF or image here');
    await expect(dropzone).toBeVisible();
  });

  test('typing in search when a specific category tab is active resets to All Tools and searches globally', async ({ page }) => {
    await page.goto('/#edit');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByPlaceholder(/Search tools, actions, shortcuts/i);
    await searchInput.fill('compress');

    // "All tools" tab should become active
    const allTab = page.getByRole('tab', { name: 'All Tools' });
    await expect(allTab).toHaveAttribute('aria-selected', 'true');

    // Matching "Compress PDF" tool appears
    const compressCard = page.locator('[data-testid="tool-card"][data-tool-id="compress-pdf"]');
    await expect(compressCard).toBeVisible();
  });

  test('reset search filters button resets both query and category to all', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const searchInput = page.getByPlaceholder(/Search tools, actions, shortcuts/i);
    await searchInput.fill('nonexistent-query-xyz');

    await expect(page.locator('text=No matching tools')).toBeVisible();

    const resetBtn = page.getByRole('button', { name: 'Reset search filters' });
    await resetBtn.click();

    await expect(searchInput).toHaveValue('');
    const allTab = page.getByRole('tab', { name: 'All Tools' });
    await expect(allTab).toHaveAttribute('aria-selected', 'true');

    const toolsGrid = page.locator('[data-testid="tools-grid"]');
    await expect(toolsGrid.locator('[data-testid="tool-card"]')).toHaveCount(21);
  });

  test('captures screenshots of active search, category browsing, and sidebar scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const theme of ['light', 'dark'] as const) {
      await page.addInitScript((t) => {
        localStorage.setItem('clinch-theme-mode', t);
        localStorage.setItem('clinch-theme', t);
      }, theme);

      // 1. Active search for "compress" (dropzone hidden, compress card surfaced)
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const searchInput = page.getByPlaceholder(/Search tools, actions, shortcuts/i);
      await searchInput.fill('compress');
      await page.waitForTimeout(300);
      await page.screenshot({ path: `test-results/01_home_search_active_${theme}.png` });

      // 2. Click "Edit" tab (query cleared, edit tools visible without empty state)
      const editTab = page.getByRole('tab', { name: 'Edit' });
      await editTab.click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `test-results/02_home_category_edit_${theme}.png` });

      // 3. All tools, sidebar scrolled down to show "Optimize & protect" with pb-12
      const allTab = page.getByRole('tab', { name: 'All Tools' });
      await allTab.click();
      const sidebar = page.locator('aside[aria-label="PDF Tools Navigation"] > div').first();
      await sidebar.evaluate((el) => { el.scrollTop = el.scrollHeight; });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `test-results/03_sidebar_scrolled_bottom_${theme}.png` });
    }
  });
});
