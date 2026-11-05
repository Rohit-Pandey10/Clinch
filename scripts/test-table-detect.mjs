import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';

async function testTableDetection() {
  const data = new Uint8Array(fs.readFileSync('tests/fixtures/pdf-to-word/03_report_with_tables.pdf'));
  const doc = await pdfjsLib.getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const tc = await page.getTextContent();
  const viewport = page.getViewport({ scale: 1.0 });

  // Map text items to fragments
  const fragments = [];
  for (const it of tc.items) {
    if (!('str' in it) || !it.str.trim()) continue;
    const x = it.transform[4];
    const y = it.transform[5];
    const top = viewport.height - y;
    const fontSize = Math.hypot(it.transform[0], it.transform[1]);
    fragments.push({
      str: it.str,
      x: Math.round(x),
      y: Math.round(y),
      top: Math.round(top),
      fontSize: Math.round(fontSize),
      width: Math.round(it.width)
    });
  }

  // Sort by top
  fragments.sort((a, b) => a.top - b.top || a.x - b.x);

  console.log('Total non-empty fragments:', fragments.length);
  // Group into lines by similar top (+/- 3pt)
  const lines = [];
  let curLine = [];
  let curTop = null;

  for (const frag of fragments) {
    if (curTop === null || Math.abs(frag.top - curTop) > 4) {
      if (curLine.length > 0) {
        lines.push(curLine);
      }
      curLine = [frag];
      curTop = frag.top;
    } else {
      curLine.push(frag);
    }
  }
  if (curLine.length > 0) lines.push(curLine);

  console.log('Lines found:');
  lines.forEach((l, idx) => {
    console.log(`Line ${idx} (top=${l[0].top}, count=${l.length}):`, l.map(f => `"${f.str}"@x=${f.x}`).join('  |  '));
  });
}

testTableDetection().catch(console.error);

