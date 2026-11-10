import { test, expect } from '@playwright/test';
import { TOOLS } from '../../src/data/tools';

const VIEWPORTS = [
  { width: 1440, height: 900, name: '1440x900' },
  { width: 1280, height: 720, name: '1280x720' },
];

const THEMES = ['light', 'dark'] as const;

for (const vp of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`Desktop App Shell (${vp.name}, ${theme})`, () => {
      test.use({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: theme,
      });

      test.beforeEach(async ({ page }) => {
        await page.addInitScript((t) => {
          localStorage.setItem('paperforge-theme-mode', t);
          localStorage.setItem('paperforge-theme', t);
        }, theme);
      });

      test('desktop document height <= viewport height (no body scroll) and window conforms to shell', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        // Document height must not exceed viewport height (body does not scroll on desktop)
        const docScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
        const windowInnerHeight = await page.evaluate(() => window.innerHeight);
        expect(docScrollHeight).toBeLessThanOrEqual(windowInnerHeight + 1);

        // macOS Window container exists and is visible
        const windowFrame = page.locator('.mac-glass-window');
        await expect(windowFrame).toBeVisible();

        const windowBox = await windowFrame.boundingBox();
        expect(windowBox).not.toBeNull();
        if (windowBox) {
          // Width <= min(1320px, calc(100vw - 32px))
          const expectedMaxWidth = Math.min(1320, vp.width - 32);
          expect(windowBox.width).toBeLessThanOrEqual(expectedMaxWidth + 2);
          // Height close to calc(100dvh - 52px)
          expect(windowBox.height).toBeCloseTo(vp.height - 52, 2);
        }
      });

      test('main area scrolls 800px while sidebar remains fixed and visible (never scrolls away)', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        const sidebar = page.locator('aside[aria-label="PDF Tools Navigation"]');
        await expect(sidebar).toBeVisible();
        const initialSidebarBox = await sidebar.boundingBox();
        expect(initialSidebarBox).not.toBeNull();

        const firstItem = sidebar.locator('a').first();
        await expect(firstItem).toBeVisible();

        // Main workspace pane scrolls independently
        const mainPane = page.locator('#main-scroll-pane');
        await expect(mainPane).toBeVisible();

        // Scroll main pane by 800px
        await mainPane.evaluate((el) => {
          el.scrollTop = 800;
        });
        await page.waitForTimeout(200);

        const currentScrollTop = await mainPane.evaluate((el) => el.scrollTop);
        expect(currentScrollTop).toBeGreaterThanOrEqual(400);

        // Sidebar top bounding box coordinate must be unchanged
        const scrolledSidebarBox = await sidebar.boundingBox();
        expect(scrolledSidebarBox?.y).toBeCloseTo(initialSidebarBox!.y, 1);

        // Sidebar and its first item must still be visible on screen
        await expect(sidebar).toBeVisible();
        await expect(firstItem).toBeVisible();
      });

      test('every tool id appears exactly ONCE in the main grid on All Tools tab', async ({ page }) => {
        await page.goto('/#all');
        await page.waitForLoadState('networkidle');

        const toolsGrid = page.locator('[data-testid="tools-grid"]');
        await expect(toolsGrid).toBeVisible();

        // Count of cards in main grid must be exactly 21
        const toolCards = toolsGrid.locator('[data-testid="tool-card"]');
        await expect(toolCards).toHaveCount(21);

        // Verify every tool definition id exists exactly once in the grid
        for (const tool of TOOLS) {
          const card = toolsGrid.locator(`[data-tool-id="${tool.id}"]`);
          await expect(card).toHaveCount(1);
        }
      });

      test('category tabs filter the grid count and update the URL hash', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        const toolsGrid = page.locator('[data-testid="tools-grid"]');

        // 1. Organize: 7 tools
        const organizeTab = page.getByRole('tab', { name: 'Organize' });
        await organizeTab.click();
        await expect(toolsGrid.locator('[data-testid="tool-card"]')).toHaveCount(7);
        expect(page.url()).toContain('#organize');

        // 2. Convert: 6 tools
        const convertTab = page.getByRole('tab', { name: 'Convert' });
        await convertTab.click();
        await expect(toolsGrid.locator('[data-testid="tool-card"]')).toHaveCount(6);
        expect(page.url()).toContain('#convert');

        // 3. Edit: 4 tools
        const editTab = page.getByRole('tab', { name: 'Edit' });
        await editTab.click();
        await expect(toolsGrid.locator('[data-testid="tool-card"]')).toHaveCount(4);
        expect(page.url()).toContain('#edit');

        // 4. Optimize & Secure: 4 tools
        const optSecTab = page.getByRole('tab', { name: /Optimize & Secure/i });
        await optSecTab.click();
        await expect(toolsGrid.locator('[data-testid="tool-card"]')).toHaveCount(4);
        expect(page.url()).toContain('#optimize-secure');

        // 5. All Tools: 21 tools
        const allTab = page.getByRole('tab', { name: 'All Tools' });
        await allTab.click();
        await expect(toolsGrid.locator('[data-testid="tool-card"]')).toHaveCount(21);
      });

      test('no empty sidebar half: sidebar content plus bottom links fill the column', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        const sidebar = page.locator('aside[aria-label="PDF Tools Navigation"]');
        await expect(sidebar).toBeVisible();

        const sidebarBox = await sidebar.boundingBox();
        expect(sidebarBox).not.toBeNull();

        // Footer is pinned at the bottom of the sidebar
        const sidebarFooter = sidebar.locator('footer');
        await expect(sidebarFooter).toBeVisible();
        const footerBox = await sidebarFooter.boundingBox();
        expect(footerBox).not.toBeNull();

        // Verify bottom of footer aligns near bottom of sidebar (no empty half)
        const sidebarBottom = sidebarBox!.y + sidebarBox!.height;
        const footerBottom = footerBox!.y + footerBox!.height;
        expect(Math.abs(sidebarBottom - footerBottom)).toBeLessThanOrEqual(4);

        // Confirm footer links are visible and functional
        await expect(sidebarFooter.locator('a[href="/privacy"]')).toBeVisible();
        await expect(sidebarFooter.locator('a[href="/terms"]')).toBeVisible();
        await expect(sidebarFooter.locator('a[href="/licenses"]')).toBeVisible();
      });

      test('sidebar preserves scroll position across routes via persistent layout route', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('networkidle');

        const sidebar = page.locator('aside[aria-label="PDF Tools Navigation"]');
        const categoriesList = sidebar.locator('> div').first();

        // Check scrollability and set scroll if overflow exists
        const maxScroll = await categoriesList.evaluate((el) => el.scrollHeight - el.clientHeight);
        let expectedScroll = 0;
        if (maxScroll > 0) {
          expectedScroll = Math.min(20, maxScroll);
          await categoriesList.evaluate((el, s) => { el.scrollTop = s; }, expectedScroll);
        }

        // Navigate to /merge-pdf via sidebar link
        const mergeLink = sidebar.locator('a[href="/merge-pdf"]');
        await mergeLink.click();
        await page.waitForURL('**/merge-pdf');

        // Verify sidebar is still mounted and scroll position is preserved
        await expect(sidebar).toBeVisible();
        const newScrollTop = await categoriesList.evaluate((el) => el.scrollTop);
        expect(newScrollTop).toBeCloseTo(expectedScroll, 1);
      });
    });
  }
}
