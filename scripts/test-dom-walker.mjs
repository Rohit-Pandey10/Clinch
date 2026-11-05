import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function testWalker() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.setContent(`<!DOCTYPE html><html><body><div id="container"></div></body></html>`);

  const jszipCode = fs.readFileSync('node_modules/jszip/dist/jszip.min.js', 'utf8');
  await page.addScriptTag({ content: jszipCode });
  const docxPreviewCode = fs.readFileSync('node_modules/docx-preview/dist/docx-preview.js', 'utf8');
  await page.addScriptTag({ content: docxPreviewCode });

  const docxBytes = fs.readFileSync('scripts/test_sample.docx').toString('base64');

  const result = await page.evaluate(async (b64) => {
    function toBytes(b64) {
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    }

    const container = document.getElementById('container');
    await window.docx.renderAsync(toBytes(b64), container, null, {
      breakPages: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
    });

    const section = container.querySelector('section.docx');
    const sRect = section.getBoundingClientRect();

    // Collect all words and their bounding rects
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT, null);
    let textNode;
    const words = [];

    while (textNode = walker.nextNode()) {
      const parent = textNode.parentElement;
      if (!parent || parent.tagName === 'STYLE' || parent.tagName === 'SCRIPT') continue;

      const cs = window.getComputedStyle(parent);
      const text = textNode.textContent || '';
      let charIdx = 0;
      const tokens = text.match(/\S+|\s+/g) || [];

      for (const tok of tokens) {
        const len = tok.length;
        if (tok.trim().length > 0) {
          const range = document.createRange();
          range.setStart(textNode, charIdx);
          range.setEnd(textNode, charIdx + len);
          const rects = range.getClientRects();
          if (rects.length > 0) {
            const r = rects[0];
            words.push({
              text: tok,
              x: Math.round((r.left - sRect.left) * 100) / 100,
              y: Math.round((r.top - sRect.top) * 100) / 100,
              width: Math.round(r.width * 100) / 100,
              height: Math.round(r.height * 100) / 100,
              fontSize: parseFloat(cs.fontSize),
              fontWeight: cs.fontWeight,
              fontStyle: cs.fontStyle,
              fontFamily: cs.fontFamily,
              color: cs.color,
            });
          }
        }
        charIdx += len;
      }
    }

    // Collect all table cell rectangles / background fills / borders
    const cells = Array.from(section.querySelectorAll('td, th')).map(cell => {
      const r = cell.getBoundingClientRect();
      const cs = window.getComputedStyle(cell);
      return {
        x: r.left - sRect.left,
        y: r.top - sRect.top,
        width: r.width,
        height: r.height,
        backgroundColor: cs.backgroundColor,
        borderTop: cs.borderTop,
        borderBottom: cs.borderBottom,
        borderLeft: cs.borderLeft,
        borderRight: cs.borderRight,
      };
    });

    return {
      sectionWidth: sRect.width,
      sectionHeight: sRect.height,
      wordsCount: words.length,
      sampleWords: words.slice(0, 15),
      cellsCount: cells.length,
      cells,
    };
  }, docxBytes);

  console.log('Walker Test Result:', JSON.stringify(result, null, 2));

  await browser.close();
}

testWalker().catch(console.error);

