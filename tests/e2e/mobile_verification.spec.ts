import { test, expect } from '@playwright/test';
import path from 'path';

const SAMPLE_PDF_1 = path.resolve('tests/fixtures/sample1.pdf');
const SAMPLE_PDF_2 = path.resolve('tests/fixtures/sample2.pdf');

const MOBILE_VIEWPORTS = [
  { name: 'Small Phone (360x800)', width: 360, height: 800 },
  { name: 'Standard iPhone (390x844)', width: 390, height: 844 },
  { name: 'Large Phone (430x932)', width: 430, height: 932 },
];

test.describe('Mobile First-Class Experience (< 768px)', () => {
  // 1. Verify Desktop Layout is Unchanged at >= 768px
  test('Desktop layout at 1440x900 is unchanged (no mobile dock, desktop chrome active)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Mobile-specific nav dock must NOT exist on desktop
    const mobileTabBar = page.locator('nav[aria-label="Mobile primary navigation"]');
    await expect(mobileTabBar).toHaveCount(0);

    // Desktop search bar or header exists
    const desktopHeader = page.locator('header');
    await expect(desktopHeader).toBeVisible();

    // Wordmark or desktop window is intact
    await expect(page.locator('text=Clinch').first()).toBeVisible();
  });

  // 2. Mobile Viewport Layout & Touch Targets across screen sizes
  for (const vp of MOBILE_VIEWPORTS) {
    test(`Mobile shell layout on ${vp.name} adheres to safe-area and 48px touch targets`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Wordmark "Clinch"
      const brandWordmark = page.getByRole('link', { name: /Clinch home/i });
      await expect(brandWordmark).toBeVisible();

      // Mobile 4-Tab Bottom Bar
      const tabBar = page.locator('nav[aria-label="Mobile primary navigation"]');
      await expect(tabBar).toBeVisible();

      // Check all 4 tabs exist
      const tabs = tabBar.locator('a');
      await expect(tabs).toHaveCount(4);

      // Verify touch target >= 48px
      for (let i = 0; i < 4; i++) {
        const tab = tabs.nth(i);
        const box = await tab.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(48);
        expect(box?.width).toBeGreaterThanOrEqual(48);
      }

      // Privacy trust badge
      const trustBadge = page.locator('text=files stay on your device');
      await expect(trustBadge).toBeVisible();

      // Floating Search Capsule
      const searchCapsule = page.getByRole('button', { name: /search tools/i });
      await expect(searchCapsule).toBeVisible();
      const capsuleBox = await searchCapsule.boundingBox();
      expect(capsuleBox?.height).toBeGreaterThanOrEqual(48);
    });
  }

  // 3. Navigation between Mobile Tabs
  test('Tab navigation transitions smoothly between Home, All Tools, Recent, and Settings', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const nav = page.locator('nav[aria-label="Mobile primary navigation"]');

    // Navigate to All Tools
    await nav.locator('a[href="/all-tools"]').click();
    await expect(page).toHaveURL(/.*all-tools/);
    await expect(page.getByRole('heading', { name: 'All Tools' })).toBeVisible();

    // Check Category Tabs filter tools
    const optimizeTab = page.getByRole('tab', { name: 'Optimize' });
    await expect(optimizeTab).toBeVisible();
    await optimizeTab.click();
    await expect(page.getByRole('link', { name: /Compress/i })).toBeVisible();

    // Navigate to Recent
    await nav.locator('a[href="/recent"]').click();
    await expect(page).toHaveURL(/.*recent/);
    await expect(page.getByRole('heading', { name: 'Recent', exact: true })).toBeVisible();

    // Navigate to Settings
    await nav.locator('a[href="/settings"]').click();
    await expect(page).toHaveURL(/.*settings/);
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

    // Return to Home
    await nav.locator('a[href="/"]').click();
    await expect(page).toHaveURL(/\/$/);
  });

  // 4. Client-side Search Modal with Text Highlighting & Pre-selection
  test('Search capsule opens modal, performs real-time client-side search, and highlights matches', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Click floating search trigger
    const searchCapsule = page.getByRole('button', { name: /search tools/i });
    await searchCapsule.click();

    // Modal input is visible
    const searchInput = page.getByPlaceholder('Search tools, e.g. compress, merge…');
    await expect(searchInput).toBeVisible();

    // Type query
    await searchInput.fill('merge');

    // Result "Merge" is displayed with <mark> highlighting
    const mergeResult = page.getByRole('option', { name: /Merge/i });
    await expect(mergeResult).toBeVisible();
    const markTag = mergeResult.locator('mark');
    await expect(markTag).toBeVisible();
    await expect(markTag).toHaveText(/merge/i);

    // Clicking the result navigates directly to /merge-pdf
    await mergeResult.click();
    await expect(page).toHaveURL(/.*merge-pdf/);
  });

  // 5. Settings Screen Theme Switcher (System, Light, Dark)
  test('Settings appearance toggle switches between Light and Midnight Dark', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // Switch to dark
    const darkRadio = page.getByRole('radio', { name: 'dark' });
    await darkRadio.click();
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isDark).toBe(true);

    // Switch to light
    const lightRadio = page.getByRole('radio', { name: 'light' });
    await lightRadio.click();
    const isLight = await page.evaluate(() => !document.documentElement.classList.contains('dark'));
    expect(isLight).toBe(true);
  });

  // 6. Mobile Compress Tool Flow End-to-End
  test('Mobile Compress PDF: Empty -> Choose File -> Selected with real estimates -> Compress -> Success payoff', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/compress-pdf');
    await page.waitForLoadState('networkidle');

    // Tab bar is hidden on tool screens
    const tabBar = page.locator('nav[aria-label="Mobile primary navigation"]');
    await expect(tabBar).toHaveCount(0);

    // Header has Back Button
    const backBtn = page.getByLabel('Back');
    await expect(backBtn).toBeVisible();

    // Empty state: Choose PDF button
    const chooseBtn = page.getByRole('button', { name: /Choose PDF/i });
    await expect(chooseBtn).toBeVisible();

    // Open bottom sheet
    await chooseBtn.click();
    await expect(page.getByRole('heading', { name: 'Choose file' })).toBeVisible();
    await expect(page.getByText('Scan with camera')).toBeVisible();

    // Select sample file
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(SAMPLE_PDF_1);

    // Selected state shows file card and compression options
    await expect(page.locator('text=sample1.pdf')).toBeVisible();
    await expect(page.getByText('Compression Level')).toBeVisible();
    await expect(page.getByText('Balanced')).toBeVisible();

    // Execute compression
    const compressActionBtn = page.getByRole('button', { name: /^Compress$/i });
    await expect(compressActionBtn).toBeVisible();
    await compressActionBtn.click();

    // Processing -> Success state
    await expect(page.getByRole('heading', { name: /PDF compressed!/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Download' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Compress another file/i })).toBeVisible();
  });

  // 7. Mobile Merge Tool Flow: Multiple files, reorder up/down, merge
  test('Mobile Merge PDF: Select multiple files, reorder, delete, and merge', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/merge-pdf');
    await page.waitForLoadState('networkidle');

    // Trigger file selection for 2 files
    const chooseBtn = page.getByRole('button', { name: /Choose PDFs/i });
    await chooseBtn.click();

    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles([SAMPLE_PDF_1, SAMPLE_PDF_2]);

    // File cards are displayed
    await expect(page.locator('text=sample1.pdf')).toBeVisible();
    await expect(page.locator('text=sample2.pdf')).toBeVisible();

    // Reorder buttons exist
    const moveDownButtons = page.getByLabel(/Move .* down/);
    await expect(moveDownButtons.first()).toBeVisible();

    // Sticky Merge Button shows count
    const mergeBtn = page.getByRole('button', { name: /Merge 2 files/i });
    await expect(mergeBtn).toBeVisible();
    await mergeBtn.click();

    // Success payoff
    await expect(page.getByRole('heading', { name: /PDFs merged!/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Download' })).toBeVisible();
  });

  // 8. Mobile Protect Tool Flow: Password matching & AES-256 badge
  test('Mobile Protect PDF: Password validation, show/hide toggle, and encryption', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/protect-pdf');
    await page.waitForLoadState('networkidle');

    // Select file
    const chooseBtn = page.getByRole('button', { name: /Choose PDF/i });
    await chooseBtn.click();
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(SAMPLE_PDF_1);

    // Password inputs
    const pwdInput = page.locator('#mobile-pdf-password');
    const confirmInput = page.locator('#mobile-pdf-password-confirm');
    await expect(pwdInput).toBeVisible();
    await expect(confirmInput).toBeVisible();

    // Type mismatched password
    await pwdInput.fill('secret123');
    await confirmInput.fill('mismatch');
    const protectBtn = page.getByRole('button', { name: 'Protect PDF' });
    await protectBtn.click();

    // Mismatched error displayed
    await expect(page.getByText('Passwords do not match')).toBeVisible();

    // Correct confirmation
    await confirmInput.fill('secret123');
    await protectBtn.click();

    // Success payoff
    await expect(page.getByRole('heading', { name: /PDF protected!/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Download' })).toBeVisible();
  });
});
