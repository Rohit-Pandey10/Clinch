import { chromium } from '@playwright/test';
import fs from 'fs';

async function testDomPaginator() {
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

    const container = document.getElementById('c');
    await window.docx.renderAsync(toBytes(b64), container, null, {
      breakPages: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
    });

    const originalSections = Array.from(container.querySelectorAll('section.docx'));
    const finalPages = [];

    for (const section of originalSections) {
      const cs = window.getComputedStyle(section);
      const targetHeight = parseFloat(section.style.minHeight) || 1122.53;
      const padTop = parseFloat(cs.paddingTop) || 96;
      const padBottom = parseFloat(cs.paddingBottom) || 96;
      const usableHeight = targetHeight - padTop - padBottom;

      const article = section.querySelector('article');
      if (!article || article.scrollHeight <= usableHeight) {
        finalPages.push(section);
        continue;
      }

      // Need to paginate continuous children
      const children = Array.from(article.children);
      let currentPage = section.cloneNode(false);
      currentPage.style.height = `${targetHeight}px`;
      let currentArticle = article.cloneNode(false);
      currentPage.appendChild(currentArticle);
      finalPages.push(currentPage);

      let currentHeight = 0;

      for (const child of children) {
        const childH = child.getBoundingClientRect().height;
        if (currentHeight + childH > usableHeight && currentArticle.children.length > 0) {
          // Start next page
          currentPage = section.cloneNode(false);
          currentPage.style.height = `${targetHeight}px`;
          currentArticle = article.cloneNode(false);
          currentPage.appendChild(currentArticle);
          finalPages.push(currentPage);
          currentHeight = 0;
        }

        currentArticle.appendChild(child.cloneNode(true));
        currentHeight += childH;
      }
    }

    // Replace container contents with paginated pages for measurement
    container.innerHTML = '';
    for (const p of finalPages) {
      container.appendChild(p);
    }

    return {
      pagesCount: finalPages.length,
      pageHeights: finalPages.map(p => p.getBoundingClientRect().height),
      paragraphsCount: finalPages.map(p => p.querySelectorAll('article > p').length),
    };
  }, b);

  console.log('DOM Paginator Result:', JSON.stringify(res, null, 2));

  await browser.close();
}

testDomPaginator().catch(console.error);

