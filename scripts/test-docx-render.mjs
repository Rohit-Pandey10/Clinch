import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function testRender() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Load a simple HTML page
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Docx Preview Test</title>
      </head>
      <body>
        <div id="container"></div>
      </body>
    </html>
  `);

  // Inject jszip and docx-preview
  const jszipCode = fs.readFileSync('node_modules/jszip/dist/jszip.min.js', 'utf8');
  await page.addScriptTag({ content: jszipCode });

  const docxPreviewCode = fs.readFileSync('node_modules/docx-preview/dist/docx-preview.js', 'utf8');
  await page.addScriptTag({ content: docxPreviewCode });

  const docxBytes = fs.readFileSync('scripts/test_sample.docx');
  const base64Data = docxBytes.toString('base64');

  const result = await page.evaluate(async (b64) => {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const container = document.getElementById('container');
    await window.docx.renderAsync(bytes, container, null, {
      breakPages: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderChanges: true,
      renderAltChunks: true,
    });

    const sections = Array.from(document.querySelectorAll('section.docx'));
    return {
      sectionCount: sections.length,
      sections: sections.map((s, idx) => {
        const rect = s.getBoundingClientRect();
        const cs = window.getComputedStyle(s);
        return {
          idx,
          tagName: s.tagName,
          width: rect.width,
          height: rect.height,
          paddingTop: cs.paddingTop,
          paddingBottom: cs.paddingBottom,
          paddingLeft: cs.paddingLeft,
          paddingRight: cs.paddingRight,
          childTags: Array.from(s.children).map(c => c.tagName),
          text: s.textContent?.trim(),
        };
      }),
    };
  }, base64Data);

  console.log('Docx Preview Result:', JSON.stringify(result, null, 2));

  await browser.close();
}

testRender().catch(console.error);
