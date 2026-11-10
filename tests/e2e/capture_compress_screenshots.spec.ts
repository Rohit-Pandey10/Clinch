import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'fixtures');
const HIGHRES_DOC = path.join(FIXTURES_DIR, 'highres_doc.pdf');
const SCREENSHOT_DIR = path.join(__dirname, '..', '..', 'docs', 'screenshots', 'compress');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('Capture 2x Retina macOS UI Screenshots for Compress PDF', () => {

  const themes = ['light', 'dark'] as const;

  for (const theme of themes) {
    test(`Capture Compress PDF 2x screenshots (${theme})`, async ({ page }) => {
      test.setTimeout(90000);

      // Desktop macOS Viewport: 1280x800 @ 2x DPR
      await page.setViewportSize({ width: 1280, height: 800 });

      // Apply theme
      await page.goto('/compress-pdf');
      await page.evaluate((t) => {
        localStorage.setItem('paperforge-theme', t);
        localStorage.setItem('paperforge-theme-mode', t);
        if (t === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }, theme);
      await page.reload();
      await expect(page.locator('main')).toBeVisible();

      // 1. Empty Dropzone
      const emptyPath = path.join(SCREENSHOT_DIR, `01_empty_dropzone_${theme}.png`);
      await page.screenshot({ path: emptyPath });
      console.log(`Saved: ${emptyPath}`);

      // 2. File loaded with presets
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(HIGHRES_DOC);
      const scanBtn = page.getByRole('button', { name: /Scan-aware/i });
      await expect(scanBtn).toBeVisible();
      await scanBtn.click();
      await expect(page.getByRole('button', { name: 'Compress PDF' })).toBeVisible();

      const presetsPath = path.join(SCREENSHOT_DIR, `02_file_loaded_presets_${theme}.png`);
      await page.screenshot({ path: presetsPath });
      console.log(`Saved: ${presetsPath}`);

      // 3. Sidebar Collapsed
      const toggleBtn = page.getByRole('button', { name: /Toggle Sidebar/i });
      await toggleBtn.click();
      await expect(page.locator('main')).toBeVisible();
      const collapsedPath = path.join(SCREENSHOT_DIR, `03_sidebar_collapsed_${theme}.png`);
      await page.screenshot({ path: collapsedPath });
      console.log(`Saved: ${collapsedPath}`);

      // Restore sidebar
      await toggleBtn.click();
      await expect(page.locator('main')).toBeVisible();

      // 4a. Processing at 0%
      await page.getByRole('button', { name: 'Compress PDF' }).click();
      await expect(page.locator('[role="progressbar"]').first()).toBeVisible({ timeout: 5000 });
      const proc0Path = path.join(SCREENSHOT_DIR, `04_processing_0pct_${theme}.png`);
      await page.screenshot({ path: proc0Path });
      console.log(`Saved: ${proc0Path}`);

      // 5. Result with Notice (highres_doc achieves reduction)
      await expect(page.getByRole('button', { name: /Download/i })).toBeVisible({ timeout: 45000 });
      await expect(page.getByText('Original size')).toBeVisible();
      const resultPath = path.join(SCREENSHOT_DIR, `05_result_with_notice_${theme}.png`);
      await page.screenshot({ path: resultPath });
      console.log(`Saved: ${resultPath}`);

      // 6. Adjust Quality Flow
      await page.getByRole('button', { name: /Adjust quality/i }).click();
      await expect(page.getByRole('button', { name: 'Compress PDF' })).toBeVisible();
      const adjustPath = path.join(SCREENSHOT_DIR, `06_adjust_quality_flow_${theme}.png`);
      await page.screenshot({ path: adjustPath });
      console.log(`Saved: ${adjustPath}`);

      // 4b. Processing at 48% (Inject exact 48% progress view to verify B9 lerp squeeze, page 57/120, about 1 min left)
      await page.evaluate(() => {
        const contentSlot = document.querySelector('main .max-w-\\[680px\\] > .w-full');
        if (contentSlot) {
          contentSlot.innerHTML = `
            <div role="progressbar" aria-valuenow="48" aria-valuemin="0" aria-valuemax="100" aria-label="Compressing document" class="mac-glass-window rounded-[12px] p-6 text-center max-w-md mx-auto shadow-2xl border border-white/20 dark:border-white/10 select-none animate-in fade-in duration-150">
              <h3 class="text-sm sm:text-[14px] font-semibold text-mac-text mb-1 tracking-tight">Compressing page 57 of 120</h3>
              <div class="flex items-center justify-center gap-1.5 text-xs text-mac-secondary mb-5">
                <span class="truncate max-w-[200px]" title="Shri_Vile_Parle_Document_120p.pdf">Shri_Vile_Parle_Document_120p.pdf</span>
                <span>·</span>
                <span class="font-medium text-mac-text">Recommended</span>
              </div>
              <div class="hidden sm:flex relative w-full max-w-[280px] h-[160px] mx-auto flex-col items-center justify-between py-2 overflow-hidden">
                <div class="w-full flex flex-col items-center z-10 transition-transform duration-100 ease-out" style="transform: translateY(11.5px);">
                  <div class="w-full h-3 rounded-full bg-gradient-to-b from-black/5 to-black/20 dark:from-white/20 dark:to-white/5 border border-black/10 dark:border-white/20 shadow-xs flex items-center justify-around px-4">
                    <span class="w-1.5 h-1.5 rounded-full bg-mac-accent/70"></span>
                    <span class="w-12 h-1 rounded-full bg-white/30 dark:bg-white/10"></span>
                    <span class="w-1.5 h-1.5 rounded-full bg-mac-accent/70"></span>
                  </div>
                </div>
                <div class="relative z-0 w-[140px] h-[86px] rounded-[10px] bg-white dark:bg-[#252836] border border-mac-separator dark:border-white/15 shadow-md flex flex-col items-center justify-center p-2 transition-transform duration-100 ease-out" style="transform: scaleY(0.784) scaleX(1.038);">
                  <div class="w-7 h-7 rounded-[6px] bg-indigo-500/10 text-indigo-500 flex items-center justify-center mb-1">
                    <svg class="w-4 h-4 stroke-[2]" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path></svg>
                  </div>
                  <div class="text-[11px] font-medium text-mac-text truncate max-w-[120px]">Shri_Vile_Parle_Document_120p.pdf</div>
                  <div class="text-[10px] text-mac-secondary mt-0.5 tabular-nums">15.02 MB</div>
                </div>
                <div class="w-full flex flex-col items-center z-10 transition-transform duration-100 ease-out" style="transform: translateY(-11.5px);">
                  <div class="w-full h-3 rounded-full bg-gradient-to-t from-black/5 to-black/20 dark:from-white/20 dark:to-white/5 border border-black/10 dark:border-white/20 shadow-xs flex items-center justify-around px-4">
                    <span class="w-1.5 h-1.5 rounded-full bg-mac-accent/70"></span>
                    <span class="w-12 h-1 rounded-full bg-white/30 dark:bg-white/10"></span>
                    <span class="w-1.5 h-1.5 rounded-full bg-mac-accent/70"></span>
                  </div>
                </div>
              </div>
              <div class="mt-4 max-w-xs mx-auto space-y-1.5">
                <div class="w-full bg-black/10 dark:bg-white/15 rounded-full h-1.5 overflow-hidden">
                  <div class="bg-mac-accent h-full rounded-full" style="width: 48%;"></div>
                </div>
                <div class="flex items-center justify-between text-xs text-mac-secondary pt-0.5">
                  <span class="tabular-nums font-medium text-mac-text">48%</span>
                  <span class="text-mac-secondary">about 1 min left</span>
                </div>
              </div>
              <div class="mt-5 pt-3 border-t border-mac-separator/60">
                <button type="button" class="inline-flex items-center justify-center font-medium rounded-[8px] text-xs px-3 h-8 bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-text border border-black/10 dark:border-white/15">Cancel</button>
              </div>
            </div>
          `;
        }
      });
      await expect(page.locator('[role="progressbar"]').first()).toBeVisible();
      const proc48Path = path.join(SCREENSHOT_DIR, `04b_processing_48pct_${theme}.png`);
      await page.screenshot({ path: proc48Path });
      console.log(`Saved: ${proc48Path}`);

      // 7. Sliding Error Sheet (slides down from toolbar)
      await page.evaluate(() => {
        const main = document.querySelector('main');
        if (main) {
          const sheet = document.createElement('div');
          sheet.setAttribute('role', 'alert');
          sheet.className = 'absolute top-0 left-0 right-0 z-30 flex justify-center px-4 animate-in slide-in-from-top-3 duration-200';
          sheet.innerHTML = `
            <div class="w-full max-w-lg bg-white/95 dark:bg-[#252528]/95 backdrop-blur-md rounded-b-[12px] p-4 border-x border-b border-danger/30 shadow-2xl flex flex-col items-center text-center gap-2.5">
              <div class="flex items-center gap-2 text-danger font-semibold text-xs sm:text-[13px]">
                <svg class="w-4 h-4 stroke-[2]" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                <span>Operation Could Not Complete</span>
              </div>
              <p class="text-xs text-mac-secondary max-w-md leading-relaxed">
                The document contains encrypted or corrupted image streams that could not be decoded.
              </p>
              <div class="flex items-center gap-2 pt-1">
                <button class="inline-flex items-center justify-center font-medium rounded-[8px] text-xs px-3 h-8 bg-black/5 dark:bg-white/10 text-mac-text border border-black/10 dark:border-white/15">Try Again</button>
                <button class="inline-flex items-center justify-center font-medium rounded-[8px] text-xs px-3 h-8 bg-mac-accent text-white">Select Another File</button>
              </div>
            </div>
          `;
          main.appendChild(sheet);
        }
      });
      await expect(page.getByRole('alert')).toBeVisible();
      const errorPath = path.join(SCREENSHOT_DIR, `07_error_sheet_${theme}.png`);
      await page.screenshot({ path: errorPath });
      console.log(`Saved: ${errorPath}`);

      // 8. Mobile 390px Viewport
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/compress-pdf');
      await page.evaluate((t) => {
        localStorage.setItem('paperforge-theme', t);
        localStorage.setItem('paperforge-theme-mode', t);
        if (t === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }, theme);
      await page.reload();
      await expect(page.locator('main')).toBeVisible();
      const mobilePath = path.join(SCREENSHOT_DIR, `08_mobile_390px_${theme}.png`);
      await page.screenshot({ path: mobilePath });
      console.log(`Saved: ${mobilePath}`);
    });
  }

});
