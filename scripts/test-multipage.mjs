import { chromium } from '@playwright/test';
import fs from 'fs';

async function testMultipage() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.setContent(`<!DOCTYPE html><html><body><div id="c1"></div><div id="c2"></div></body></html>`);

  const jszipCode = fs.readFileSync('node_modules/jszip/dist/jszip.min.js', 'utf8');
  await page.addScriptTag({ content: jszipCode });

  const docxPreviewCode = fs.readFileSync('node_modules/docx-preview/dist/docx-preview.js', 'utf8');
  await page.addScriptTag({ content: docxPreviewCode });

  const b1 = fs.readFileSync('scripts/doc_breaks.docx').toString('base64');
  const b2 = fs.readFileSync('scripts/doc_continuous.docx').toString('base64');

  const res = await page.evaluate(async ({ b1, b2 }) => {
    function toBytes(b64) {
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    }

    const c1 = document.getElementById('c1');
    await window.docx.renderAsync(toBytes(b1), c1, null, { breakPages: true });

    const c2 = document.getElementById('c2');
    await window.docx.renderAsync(toBytes(b2), c2, null, { breakPages: true });

    const s1 = Array.from(c1.querySelectorAll('section.docx'));
    const s2 = Array.from(c2.querySelectorAll('section.docx'));

    return {
      docBreaksCount: s1.length,
      docBreaksHeights: s1.map(s => s.getBoundingClientRect().height),
      docContinuousCount: s2.length,
      docContinuousHeights: s2.map(s => s.getBoundingClientRect().height),
    };
  }, { b1, b2 });

  console.log('Result:', JSON.stringify(res, null, 2));

  await browser.close();
}

testMultipage().catch(console.error);

