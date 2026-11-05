import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';
import path from 'path';

async function inspectFixtures() {
  const fixtures = [
    '01_simple_text.pdf',
    '02_two_column_paper.pdf',
    '03_report_with_tables.pdf',
    '05_scan.pdf',
    '10_images.pdf'
  ];

  for (const fix of fixtures) {
    const filePath = path.join('tests/fixtures/pdf-to-word', fix);
    const data = new Uint8Array(fs.readFileSync(filePath));
    const doc = await pdfjsLib.getDocument({ data }).promise;

    console.log(`\n=== Fixture: ${fix} (pages: ${doc.numPages}) ===`);
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 1.0 });
    console.log(`Viewport: ${viewport.width} x ${viewport.height}`);

    const textContent = await page.getTextContent();
    console.log(`Text items count: ${textContent.items.length}`);
    if (textContent.items.length > 0) {
      console.log('First 5 text items:');
      textContent.items.slice(0, 5).forEach((it, idx) => {
        if ('str' in it) {
          const fontSize = Math.hypot(it.transform[0], it.transform[1]);
          console.log(`  [${idx}] "${it.str}" @ (${Math.round(it.transform[4])}, ${Math.round(it.transform[5])}) sz=${Math.round(fontSize)} font=${it.fontName}`);
        }
      });
    }

    const opList = await page.getOperatorList();
    console.log(`Operator count: ${opList.fnArray.length}`);
    // Check for images
    const imgOps = opList.fnArray.filter(fn => fn === pdfjsLib.OPS.paintImageXObject || fn === pdfjsLib.OPS.paintInlineImageXObject);
    console.log(`Image ops count: ${imgOps.length}`);
  }
}

inspectFixtures().catch(console.error);

