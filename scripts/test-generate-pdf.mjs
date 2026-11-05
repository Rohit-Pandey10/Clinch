import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function testPdfGen() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Load preview page where pdf-lib, fontkit, and fonts are accessible
  await page.goto('http://127.0.0.1:4173/');

  const jszipCode = fs.readFileSync('node_modules/jszip/dist/jszip.min.js', 'utf8');
  await page.addScriptTag({ content: jszipCode });
  const docxPreviewCode = fs.readFileSync('node_modules/docx-preview/dist/docx-preview.js', 'utf8');
  await page.addScriptTag({ content: docxPreviewCode });

  const docxBytes = fs.readFileSync('tests/fixtures/word-to-pdf/01_resume.docx').toString('base64');

  const pdfBase64 = await page.evaluate(async (b64) => {
    function toBytes(b64) {
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    }

    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.width = '1200px';
    document.body.appendChild(container);

    try {
      await window.docx.renderAsync(toBytes(b64), container, null, {
        breakPages: true,
        renderHeaders: true,
        renderFooters: true,
        renderFootnotes: true,
      });

      // Lazy import pdf-lib and fontkit
      const { PDFDocument, rgb } = await import('pdf-lib');
      const fontkit = (await import('@pdf-lib/fontkit')).default;

      const pdfDoc = await PDFDocument.create();
      pdfDoc.registerFontkit(fontkit);

      // Load fonts
      const fontCache = {};
      async function getFont(url) {
        if (!fontCache[url]) {
          const res = await fetch(url);
          const buf = await res.arrayBuffer();
          fontCache[url] = await pdfDoc.embedFont(buf);
        }
        return fontCache[url];
      }

      function mapFont(family, weight, style) {
        const isBold = parseInt(String(weight), 10) >= 600 || String(weight).includes('bold');
        const isItalic = String(style).includes('italic');
        const f = String(family).toLowerCase();

        if (f.includes('cambria') || f.includes('times') || f.includes('serif')) {
          if (isBold && isItalic) return '/fonts/LiberationSerif-BoldItalic.ttf';
          if (isBold) return '/fonts/LiberationSerif-Bold.ttf';
          if (isItalic) return '/fonts/LiberationSerif-Italic.ttf';
          return '/fonts/LiberationSerif-Regular.ttf';
        }
        if (f.includes('courier') || f.includes('consolas') || f.includes('mono')) {
          if (isBold && isItalic) return '/fonts/LiberationMono-BoldItalic.ttf';
          if (isBold) return '/fonts/LiberationMono-Bold.ttf';
          if (isItalic) return '/fonts/LiberationMono-Italic.ttf';
          return '/fonts/LiberationMono-Regular.ttf';
        }
        if (isBold && isItalic) return '/fonts/LiberationSans-BoldItalic.ttf';
        if (isBold) return '/fonts/LiberationSans-Bold.ttf';
        if (isItalic) return '/fonts/LiberationSans-Italic.ttf';
        return '/fonts/LiberationSans-Regular.ttf';
      }

      function parseRgb(colorStr) {
        if (!colorStr || colorStr === 'transparent' || colorStr.includes('rgba(0, 0, 0, 0)')) return null;
        const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (m) {
          return rgb(parseInt(m[1], 10) / 255, parseInt(m[2], 10) / 255, parseInt(m[3], 10) / 255);
        }
        return rgb(0.1, 0.1, 0.1);
      }

      const sections = Array.from(container.querySelectorAll('section.docx'));

      for (const section of sections) {
        const sRect = section.getBoundingClientRect();
        // 96 CSS px = 72 pt (1 px = 0.75 pt)
        const scale = 0.75;
        const pageWidth = sRect.width * scale;
        const pageHeight = sRect.height * scale;

        const page = pdfDoc.addPage([pageWidth, pageHeight]);

        // 1. Draw table cell backgrounds and borders
        const cells = Array.from(section.querySelectorAll('td, th'));
        for (const cell of cells) {
          const r = cell.getBoundingClientRect();
          const cs = window.getComputedStyle(cell);
          const x = (r.left - sRect.left) * scale;
          const y = (r.top - sRect.top) * scale;
          const w = r.width * scale;
          const h = r.height * scale;

          const bg = parseRgb(cs.backgroundColor);
          if (bg) {
            page.drawRectangle({
              x,
              y: pageHeight - y - h,
              width: w,
              height: h,
              color: bg,
            });
          }

          // Borders
          const borderBottom = parseRgb(cs.borderBottomColor);
          if (borderBottom && parseFloat(cs.borderBottomWidth) > 0) {
            page.drawLine({
              start: { x, y: pageHeight - y - h },
              end: { x: x + w, y: pageHeight - y - h },
              thickness: Math.max(0.5, parseFloat(cs.borderBottomWidth) * scale),
              color: borderBottom,
            });
          }
          const borderTop = parseRgb(cs.borderTopColor);
          if (borderTop && parseFloat(cs.borderTopWidth) > 0) {
            page.drawLine({
              start: { x, y: pageHeight - y },
              end: { x: x + w, y: pageHeight - y },
              thickness: Math.max(0.5, parseFloat(cs.borderTopWidth) * scale),
              color: borderTop,
            });
          }
        }

        // 2. Draw text runs
        const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT, null);
        let textNode;

        while (textNode = walker.nextNode()) {
          const parent = textNode.parentElement;
          if (!parent || parent.tagName === 'STYLE' || parent.tagName === 'SCRIPT') continue;

          const cs = window.getComputedStyle(parent);
          const text = textNode.textContent || '';
          if (!text.trim()) continue;

          const fontUrl = mapFont(cs.fontFamily, cs.fontWeight, cs.fontStyle);
          const font = await getFont(fontUrl);
          const textColor = parseRgb(cs.color) || rgb(0.1, 0.1, 0.1);
          const fontSize = parseFloat(cs.fontSize) * scale;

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
                const x = (r.left - sRect.left) * scale;
                const y = (r.top - sRect.top) * scale;
                const h = r.height * scale;
                // Baseline offset: approx 20% from bottom of line rect
                const baselineY = y + h - fontSize * 0.22;

                try {
                  page.drawText(tok, {
                    x,
                    y: pageHeight - baselineY,
                    size: fontSize,
                    font,
                    color: textColor,
                  });
                } catch (drawErr) {
                  // Fallback for non-latin characters
                  console.warn('drawText warning:', drawErr.message);
                }
              }
            }
            charIdx += len;
          }
        }
      }

      const pdfBytes = await pdfDoc.save();
      // Return base64
      let binary = '';
      const len = pdfBytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(pdfBytes[i]);
      }
      return btoa(binary);
    } finally {
      container.remove();
    }
  }, docxBytes);

  const outBuf = Buffer.from(pdfBase64, 'base64');
  fs.writeFileSync('scripts/output_resume.pdf', outBuf);
  console.log('Saved scripts/output_resume.pdf, size:', outBuf.length);

  await browser.close();
}

testPdfGen().catch(console.error);

