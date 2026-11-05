import { chromium } from '@playwright/test';
import fs from 'fs';

async function testPaginator() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.setContent(`<!DOCTYPE html><html><body><div id="c"></div></body></html>`);

  const jszipCode = fs.readFileSync('node_modules/jszip/dist/jszip.min.js', 'utf8');
  await page.addScriptTag({ content: jszipCode });
  const docxPreviewCode = fs.readFileSync('node_modules/docx-preview/dist/docx-preview.js', 'utf8');
  await page.addScriptTag({ content: docxPreviewCode });

  const b = fs.readFileSync('scripts/doc_continuous.docx').toString('base64');

  const res = await page.evaluate(async (b64) => {
    function toBytes(b64) {
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    }

    const c = document.getElementById('c');
    await window.docx.renderAsync(toBytes(b64), c, null, {
      breakPages: true,
      ignoreLastRenderedPageBreak: false,
    });

    const originalSection = c.querySelector('section.docx');
    const article = originalSection.querySelector('article');
    const computed = window.getComputedStyle(originalSection);

    const pageWidth = parseFloat(originalSection.style.width) || parseFloat(computed.width) || 793.72;
    const pageHeight = parseFloat(originalSection.style.minHeight) || 1122.53;
    const padTop = parseFloat(computed.paddingTop) || 96;
    const padBottom = parseFloat(computed.paddingBottom) || 96;
    const padLeft = parseFloat(computed.paddingLeft) || 96;
    const padRight = parseFloat(computed.paddingRight) || 96;
    const usableHeight = pageHeight - padTop - padBottom;

    // Check DOM children heights and pagination
    const children = Array.from(article.children);
    let currentPageChildren = [];
    let currentHeight = 0;
    const pages = [currentPageChildren];

    for (const child of children) {
      const rect = child.getBoundingClientRect();
      const style = window.getComputedStyle(child);
      const marginTop = parseFloat(style.marginTop) || 0;
      const marginBottom = parseFloat(style.marginBottom) || 0;
      const totalH = rect.height + marginTop + marginBottom;

      if (currentHeight + totalH > usableHeight && currentPageChildren.length > 0) {
        currentPageChildren = [child];
        pages.push(currentPageChildren);
        currentHeight = totalH;
      } else {
        currentPageChildren.push(child);
        currentHeight += totalH;
      }
    }

    return {
      pageWidth,
      pageHeight,
      usableHeight,
      totalParagraphs: children.length,
      computedPagesCount: pages.length,
      paragraphsPerPage: pages.map(p => p.length),
    };
  }, b);

  console.log('Paginator Test Result:', JSON.stringify(res, null, 2));

  await browser.close();
}

testPaginator().catch(console.error);
