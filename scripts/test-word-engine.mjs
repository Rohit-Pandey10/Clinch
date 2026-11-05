import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const FIXTURES = [
  '01_resume.docx',
  '02_report_toc.docx',
  '03_table_heavy.docx',
  '04_image_heavy.docx',
  '05_two_columns.docx',
  '06_rtl_text.docx',
  '07_headers_footers.docx',
  '08_50_pages.docx',
  '09_tracked_changes.docx',
  '10_custom_fonts.docx',
  '11_bullets_numbering.docx',
  '12_college_assignment.docx',
];

async function runEngineTest() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Load preview or blank page with PDF.js and pdf-lib
  await page.goto('http://127.0.0.1:4173/');

  console.log('Connected to local app server. Testing docx rendering in browser...');

  const results = [];

  for (const fix of FIXTURES) {
    const filePath = path.join('tests/fixtures/word-to-pdf', fix);
    const fileBytes = fs.readFileSync(filePath);
    const b64 = fileBytes.toString('base64');

    const res = await page.evaluate(async ({ b64, fix }) => {
      function toBytes(b64) {
        const bin = atob(b64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return arr;
      }

      const bytes = toBytes(b64);

      // Lazy import docx-preview and jszip
      const jszipMod = await import('jszip');
      const JSZip = jszipMod.default || jszipMod;
      window.JSZip = JSZip;

      const docxPreview = await import('docx-preview');

      // Create hidden test container
      const container = document.createElement('div');
      container.style.position = 'fixed';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '1200px';
      document.body.appendChild(container);

      try {
        await docxPreview.renderAsync(bytes, container, null, {
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderChanges: true,
          renderAltChunks: true,
        });

        const sections = Array.from(container.querySelectorAll('section.docx'));
        const totalText = container.textContent || '';
        const wordCount = totalText.trim().split(/\s+/).filter(Boolean).length;

        return {
          fixture: fix,
          success: true,
          sectionsCount: sections.length,
          wordCount,
          sampleText: totalText.slice(0, 100).replace(/\s+/g, ' '),
        };
      } catch (err) {
        return {
          fixture: fix,
          success: false,
          error: err.message,
        };
      } finally {
        container.remove();
      }
    }, { b64, fix });

    results.push(res);
    console.log(`[${res.success ? 'PASS' : 'FAIL'}] ${fix}: ${res.sectionsCount || 0} sections, ${res.wordCount || 0} words`);
  }

  console.log('\n--- Summary ---');
  console.log(JSON.stringify(results, null, 2));

  await browser.close();
}

runEngineTest().catch(console.error);
