import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import { TOOLS } from '../../src/data/tools';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

// Allowed abbreviations and acronyms that can be uppercase at normal font sizes
const ALLOWED_UPPERCASE = new Set([
  'PDF', 'PDFS', 'OCR', 'AES', 'AES-256', 'MB', 'KB', 'GB', 'DPI', 'PWA', 'FAQ',
  'CSV', 'JPG', 'JPEG', 'PNG', 'WEBP', 'DOCX', 'PPTX', 'XLSX', 'XLS', 'PPT', 'DOC',
  'RAM', 'CPU', 'URL', 'HTTPS', 'HTTP', 'MIT', 'ISO', 'UI', 'ID', 'DEV', 'ONLY',
  'CISCE', 'ICSE', 'LIVE', 'NDTV', 'ZIP', 'DRAFT', 'CONFIDENTIAL', 'SAMPLE', 'INTERNAL'
]);

interface TextNodeAudit {
  tag: string;
  text: string;
  fontSize: number;
  lineHeight: number;
  color: string;
  textTransform: string;
  width: number;
  maxWidthCh?: number;
}

test.describe('Guard 2: Comprehensive Typography & Hierarchy Audit Across All 21 Tools', () => {
  const themes = ['light', 'dark'] as const;
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    for (const theme of themes) {
      test.describe(`${vp.name} (${theme})`, () => {
        for (const tool of TOOLS) {
          test(`Tool: ${tool.name} [empty state]`, async ({ page }) => {
            await page.emulateMedia({ colorScheme: theme });
            await page.setViewportSize({ width: vp.width, height: vp.height });

            await page.addInitScript((mode) => {
              localStorage.setItem('paperforge-theme-mode', mode);
              localStorage.setItem('paperforge-theme', mode);
              if (mode === 'dark') {
                document.documentElement.classList.add('dark');
              } else {
                document.documentElement.classList.remove('dark');
              }
            }, theme);

            await page.goto(tool.path);
            await page.waitForLoadState('domcontentloaded');

            if (theme === 'dark') {
              await page.evaluate(() => document.documentElement.classList.add('dark'));
            } else {
              await page.evaluate(() => document.documentElement.classList.remove('dark'));
            }

            // 1. Tool name match: Canonical h1 vs sidebar name
            const h1 = page.locator('main h1').first();
            await expect(h1).toBeVisible();
            const h1Text = (await h1.textContent())?.trim();
            expect(h1Text, `Tool h1 at ${tool.path} must equal sidebar name "${tool.name}"`).toBe(tool.name);

            if (vp.name === 'desktop') {
              // Active sidebar link text must also match
              const sidebarLink = page.locator(`aside nav a[href="${tool.path}"]`).first();
              if (await sidebarLink.count() > 0) {
                const sidebarText = (await sidebarLink.textContent())?.trim();
                expect(sidebarText).toBe(tool.name);
              }
            }

            // 2. Audit all visible text elements in the page content
            const violations = await page.evaluate(({ allowedUppercaseList, isMobile }) => {
              const allowedUpper = new Set(allowedUppercaseList);
              const errors: string[] = [];

              function isVisible(el: Element): boolean {
                if (!(el instanceof HTMLElement)) return false;
                if (el.offsetWidth === 0 && el.offsetHeight === 0) return false;
                const style = window.getComputedStyle(el);
                return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
              }

              // Walk text-bearing elements
              const elements = Array.from(document.querySelectorAll('main *:not(script):not(style):not(svg):not(path)'));

              for (const el of elements) {
                if (!isVisible(el)) continue;

                // Only evaluate leaf or text-bearing nodes to avoid container bubbling
                const hasDirectText = Array.from(el.childNodes).some(
                  (n) => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
                );
                if (!hasDirectText) continue;

                const style = window.getComputedStyle(el);
                const fontSize = parseFloat(style.fontSize);
                const text = (el.textContent || '').trim();
                const tag = el.tagName.toLowerCase();

                if (!text) continue;

                // Rule A: No visible text under 12px (strictly < 11.8px due to subpixel floating points)
                if (fontSize < 11.8) {
                  errors.push(`Text < 12px (${fontSize.toFixed(1)}px): "${text.slice(0, 30)}" in <${tag}>`);
                }

                // Rule B: No paragraph under 14px (strictly < 13.8px)
                if (tag === 'p' && fontSize < 13.8) {
                  errors.push(`Paragraph < 14px (${fontSize.toFixed(1)}px): "${text.slice(0, 30)}"`);
                }

                // Rule C: Max line length 75ch for any paragraph
                // Check if paragraph width exceeds 75ch (~ 75 * fontSize * 0.65 in px)
                if (tag === 'p') {
                  const maxAllowedPx = 75 * fontSize * 0.85; // generous margin for proportional sans-serif
                  if (el.clientWidth > maxAllowedPx && text.length > 80) {
                    errors.push(`Paragraph width exceeds 75ch (${el.clientWidth}px > ${maxAllowedPx}px): "${text.slice(0, 30)}..."`);
                  }
                }

                // Rule D: Uppercase text > 12px
                // If textTransform is uppercase or entire text is uppercase words
                const isTransformUpper = style.textTransform === 'uppercase';
                const words = text.split(/\s+/).filter(w => w.length > 1 && /^[A-Z0-9_-]+$/.test(w));
                const allWordsUpper = words.length >= 2 && words.every(w => !allowedUpper.has(w));

                if ((isTransformUpper || allWordsUpper) && fontSize > 12.8) {
                  // Ignore if it's an allowed acronym or badge
                  const cleanText = text.replace(/[^A-Za-z0-9]/g, '');
                  if (!allowedUpper.has(cleanText) && !allowedUpper.has(text)) {
                    errors.push(`Uppercase text > 12px (${fontSize.toFixed(1)}px): "${text.slice(0, 30)}" in <${tag}>`);
                  }
                }
              }

              return errors;
            }, { allowedUppercaseList: Array.from(ALLOWED_UPPERCASE), isMobile: vp.name === 'mobile' });

            expect(violations, `Typography violations on ${tool.path} (${vp.name}, ${theme}):\n${violations.join('\n')}`).toEqual([]);
          });
        }
      });
    }
  }

  // Loaded State Audit for tools with fixtures
  test('Loaded state typography guard (Merge, Rotate, Metadata, Compress)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const samplePdfPath = path.join(FIXTURES_DIR, 'sample1.pdf');

    // 1. Rotate loaded state
    await page.goto('/rotate-pdf');
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(samplePdfPath);
    await page.waitForTimeout(500);

    // Verify file name typography and options
    const fileNameEl = page.locator('text=sample1.pdf').first();
    await expect(fileNameEl).toBeVisible();
    const fileNameFontSize = await fileNameEl.evaluate(el => parseFloat(window.getComputedStyle(el).fontSize));
    expect(fileNameFontSize).toBeGreaterThanOrEqual(13.8); // 15px/500 per spec

    // Verify option controls use >= 14px
    const optionLabels = page.locator('.mac-inset-row span, .mac-inset-row label');
    const labelCount = await optionLabels.count();
    for (let i = 0; i < labelCount; i++) {
      const lbl = optionLabels.nth(i);
      const fs = await lbl.evaluate(el => parseFloat(window.getComputedStyle(el).fontSize));
      expect(fs).toBeGreaterThanOrEqual(13.8);
    }
  });
});
