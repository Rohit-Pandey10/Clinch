import { test, expect } from '@playwright/test';

const ROUTES_TO_TEST = [
  '/',
  '/merge-pdf',
  '/compress-pdf',
  '/split-pdf',
  '/organize-pdf',
  '/watermark',
  '/ocr-pdf',
  '/protect-pdf',
  '/privacy',
  '/terms',
  '/licenses',
];

const MOBILE_VIEWPORTS = [
  { name: 'Narrow Mobile 360px', width: 360, height: 800 },
  { name: 'iPhone 13 390px', width: 390, height: 844 },
  { name: 'Pixel 7 412px', width: 412, height: 915 },
  { name: 'Max Mobile 700px', width: 700, height: 900 },
];

test.describe('Mobile Horizontal Overflow Audit (scrollWidth <= innerWidth)', () => {
  for (const vp of MOBILE_VIEWPORTS) {
    test.describe(`${vp.name} (${vp.width}x${vp.height})`, () => {
      for (const route of ROUTES_TO_TEST) {
        test(`Route ${route} has no horizontal overflow`, async ({ page }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(route);
          await page.waitForLoadState('networkidle');

          const overflow = await page.evaluate(() => {
            const docEl = document.documentElement;
            const body = document.body;
            const docScroll = docEl.scrollWidth;
            const bodyScroll = body.scrollWidth;
            const winWidth = window.innerWidth;

            // Find any offending element wider than window
            let offendingSelector = '';
            if (docScroll > winWidth || bodyScroll > winWidth) {
              const allElements = document.querySelectorAll('*');
              for (const el of allElements) {
                const rect = el.getBoundingClientRect();
                if (rect.right > winWidth + 1 || rect.width > winWidth + 1) {
                  offendingSelector = `${el.tagName.toLowerCase()}.${Array.from(el.classList).join('.')}`;
                  break;
                }
              }
            }

            return {
              docScroll,
              bodyScroll,
              winWidth,
              hasOverflow: docScroll > winWidth || bodyScroll > winWidth,
              offendingSelector,
            };
          });

          expect(
            overflow.hasOverflow,
            `Route ${route} overflows horizontally on ${vp.width}px viewport! docScroll=${overflow.docScroll}, bodyScroll=${overflow.bodyScroll}, winWidth=${overflow.winWidth}. Offender: ${overflow.offendingSelector}`
          ).toBe(false);
        });
      }
    });
  }
});

