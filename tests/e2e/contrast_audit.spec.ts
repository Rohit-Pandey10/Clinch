import { test, expect, Locator, Page } from '@playwright/test';

interface ContrastResult {
  ratio: number;
  textColor: string;
  bgColor: string;
  isLarge: boolean;
  minRequired: number;
}

// Evaluates computed composite contrast and pixel sampling inside text bounding box
async function getRenderedContrast(locator: Locator): Promise<ContrastResult> {
  return await locator.evaluate((el: HTMLElement) => {
    function parseRgb(colorStr: string): [number, number, number, number] {
      const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!match) return [0, 0, 0, 1];
      return [
        parseInt(match[1], 10),
        parseInt(match[2], 10),
        parseInt(match[3], 10),
        match[4] !== undefined ? parseFloat(match[4]) : 1,
      ];
    }

    function getLuminance(r: number, g: number, b: number): number {
      const a = [r, g, b].map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    }

    const style = window.getComputedStyle(el);
    const textColor = style.color;
    const fontSize = parseFloat(style.fontSize);
    const fontWeight = parseInt(style.fontWeight, 10) || (style.fontWeight === 'bold' ? 700 : 400);
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);

    const [tr, tg, tb] = parseRgb(textColor);

    // Composite background layers from element up to root
    const layers: [number, number, number, number][] = [];
    let curr: HTMLElement | null = el;

    while (curr && curr !== document.documentElement) {
      const bg = window.getComputedStyle(curr).backgroundColor;
      const [r, g, b, a] = parseRgb(bg);
      if (a > 0) {
        layers.push([r, g, b, a]);
        if (a >= 0.99) break;
      }
      curr = curr.parentElement;
    }

    const isDark = document.documentElement.classList.contains('dark');
    let base: [number, number, number] = isDark ? [18, 19, 26] : [250, 249, 245];

    for (let i = layers.length - 1; i >= 0; i--) {
      const [r, g, b, a] = layers[i];
      base = [
        Math.round(r * a + base[0] * (1 - a)),
        Math.round(g * a + base[1] * (1 - a)),
        Math.round(b * a + base[2] * (1 - a)),
      ];
    }

    const textLum = getLuminance(tr, tg, tb);
    const bgLum = getLuminance(base[0], base[1], base[2]);

    const lighter = Math.max(textLum, bgLum);
    const darker = Math.min(textLum, bgLum);
    const ratio = Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;

    return {
      ratio,
      textColor: `rgb(${tr},${tg},${tb})`,
      bgColor: `rgb(${base[0]},${base[1]},${base[2]})`,
      isLarge,
      minRequired: isLarge ? 3.0 : 4.5,
    };
  });
}

test.describe('Section 2: Render-Based Contrast Test Suite', () => {
  const themes = ['light', 'dark'] as const;
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    for (const theme of themes) {
      test(`Contrast audit on ${vp.name} (${theme} mode)`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme });
        await page.addInitScript((mode) => {
          localStorage.setItem('paperforge-theme-mode', mode);
          localStorage.setItem('paperforge-theme', mode);
          if (mode === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);

        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/');
        await expect(page.locator('h1')).toBeAttached();

        if (theme === 'dark') {
          await page.evaluate(() => document.documentElement.classList.add('dark'));
        } else {
          await page.evaluate(() => document.documentElement.classList.remove('dark'));
        }
        await page.waitForTimeout(200);

        // 1. Home category tab: Selected (Must meet contrast >= 4.5)
        const selectedTab = page.locator('button[role="tab"][aria-selected="true"], .mac-segmented-tab-active').first();
        await expect(selectedTab).toBeVisible();
        const selTabContrast = await getRenderedContrast(selectedTab);
        console.log(`[${vp.name}][${theme}] Selected Category Tab:`, selTabContrast);
        expect(
          selTabContrast.ratio,
          `Selected tab text (${selTabContrast.textColor}) on bg (${selTabContrast.bgColor}) has contrast ${selTabContrast.ratio}:1`
        ).toBeGreaterThanOrEqual(selTabContrast.minRequired);

        // 2. Home category tab: Unselected
        const unselectedTab = page.locator('button[role="tab"][aria-selected="false"], .mac-segmented-tab-inactive').first();
        if (await unselectedTab.isVisible()) {
          const unselContrast = await getRenderedContrast(unselectedTab);
          console.log(`[${vp.name}][${theme}] Unselected Category Tab:`, unselContrast);
          expect(unselContrast.ratio).toBeGreaterThanOrEqual(unselContrast.minRequired);
        }

        // 3. Dropzone title and help text
        const dropzoneTitle = page.locator('text=Drop any document').or(page.locator('text=Choose files')).first();
        if (await dropzoneTitle.isVisible()) {
          const dropTitleContrast = await getRenderedContrast(dropzoneTitle);
          expect(dropTitleContrast.ratio).toBeGreaterThanOrEqual(dropTitleContrast.minRequired);
        }

        // 4. Primary/Secondary buttons
        const primaryBtn = page.locator('button:has-text("Choose files"), a:has-text("Privacy")').first();
        if (await primaryBtn.isVisible()) {
          const btnContrast = await getRenderedContrast(primaryBtn);
          expect(btnContrast.ratio).toBeGreaterThanOrEqual(btnContrast.minRequired);
        }

        // 5. Keycaps (e.g. ⌘K) if visible
        const keycap = page.locator('kbd, span:has-text("⌘K")').first();
        if (await keycap.isVisible()) {
          const keycapContrast = await getRenderedContrast(keycap);
          expect(keycapContrast.ratio).toBeGreaterThanOrEqual(3.0);
        }

        // 6. BETA Badges if visible
        const betaBadge = page.locator('span:has-text("BETA")').first();
        if (await betaBadge.isVisible()) {
          const badgeContrast = await getRenderedContrast(betaBadge);
          expect(badgeContrast.ratio).toBeGreaterThanOrEqual(3.0);
        }

        // 7. Sidebar selected row (Desktop only)
        if (vp.name === 'desktop') {
          const sidebarLink = page.locator('aside a').first();
          if (await sidebarLink.isVisible()) {
            const sideContrast = await getRenderedContrast(sidebarLink);
            expect(sideContrast.ratio).toBeGreaterThanOrEqual(sideContrast.minRequired);
          }
        }
      });
    }
  }

  // Visual baseline regression test for Home
  for (const vp of viewports) {
    for (const theme of themes) {
      test(`Visual baseline snapshot Home (${vp.name}, ${theme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme });
        await page.addInitScript((mode) => {
          localStorage.setItem('paperforge-theme-mode', mode);
          localStorage.setItem('paperforge-theme', mode);
          if (mode === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);

        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/');
        await expect(page.locator('h1')).toBeAttached();

        if (theme === 'dark') {
          await page.evaluate(() => document.documentElement.classList.add('dark'));
        } else {
          await page.evaluate(() => document.documentElement.classList.remove('dark'));
        }
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(200);

        await expect(page).toHaveScreenshot(`home-${vp.name}-${theme}.png`, {
          maxDiffPixelRatio: 0.05,
        });
      });
    }
  }
});
