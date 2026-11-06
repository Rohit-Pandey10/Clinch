import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'tests', 'fixtures');

async function generateFixtures() {
  console.log('Launching browser to generate realistic ~15MB 120-page scan fixture...');
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // High-res scan canvas: 1200 x 1700 (~200 dpi scan of A4)
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <body style="margin:0; background:#fff;">
        <canvas id="c" width="1200" height="1700"></canvas>
      </body>
    </html>
  `);

  const scanDoc = await PDFDocument.create();

  // We generate 120 distinct page buffers to replicate a real 15MB 120-page scanned document
  console.log('Rendering 120 high-res scanned pages (~125KB per page)...');

  for (let i = 1; i <= 120; i++) {
    if (i % 20 === 0 || i === 1 || i === 10) {
      console.log(`Rendered scan page ${i} of 120...`);
    }

    const dataUrl = await page.evaluate((n) => {
      const canvas = document.getElementById('c');
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;

      // 1. Scanner paper noise (luminance ~220-234, subtle paper texture)
      const imgData = ctx.createImageData(w, h);
      const data = imgData.data;
      for (let idx = 0; idx < data.length; idx += 4) {
        const noise = 222 + ((idx * 31 + n * 17) % 13);
        data[idx] = noise;
        data[idx + 1] = noise;
        data[idx + 2] = noise - 2;
        data[idx + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);

      // 2. Draw text
      ctx.fillStyle = '#1c1d22';

      // Header on every page
      ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.fillText(`Annual Archival & Examination Record — Page ${n}`, 80, 90);

      // College header on page 10 as specified by user!
      if (n === 10) {
        ctx.fillStyle = '#111216';
        ctx.font = 'bold 30px "Times New Roman", Georgia, serif';
        ctx.fillText("Shri Vile Parle Kelavani Mandal's", 80, 160);

        ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
        ctx.fillText("MITHIBAI COLLEGE OF ARTS, CHAUHAN INSTITUTE OF SCIENCE", 80, 205);
        ctx.fillText("& AMRUTBEN JIVANLAL COLLEGE OF COMMERCE AND ECONOMICS", 80, 235);

        ctx.font = 'normal 17px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
        ctx.fillText("NAAC Reaccredited 'A' Grade, CGPA: 3.57 (February 2016)", 80, 270);
        ctx.fillText("Vile Parle (West), Mumbai 400 056 · Autonomous College Affiliated to University of Mumbai", 80, 298);

        ctx.beginPath();
        ctx.moveTo(80, 318);
        ctx.lineTo(1120, 318);
        ctx.strokeStyle = '#222328';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      const startY = n === 10 ? 360 : 150;
      ctx.font = 'normal 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#222328';

      // 35 lines of body & ledger text
      for (let l = 0; l < 35; l++) {
        const y = startY + l * 34;
        if (y > h - 60) break;

        if (l % 7 === 0) {
          ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
          ctx.fillText(`Ledger Section ${Math.floor(l / 7) + 1}. Examination Verification Statistics for Candidate Batch 2026`, 80, y);
          ctx.font = 'normal 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
        } else {
          ctx.fillText(
            `Line ${l + 1}: Roll No. 2026-${(n * 100 + l).toString().padStart(5, '0')} | Seat No: MUM-${n}-${l} | Paper Code: CS-${100 + l} | Marks: ${55 + (l * 7) % 45}/100 | Result: PASS`,
            80,
            y
          );
        }
      }

      // Scanner edge border
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);

      return canvas.toDataURL('image/jpeg', 0.82);
    }, i);

    const imgBytes = Buffer.from(dataUrl.split(',')[1], 'base64');
    const embeddedImg = await scanDoc.embedJpg(imgBytes);

    const pdfPage = scanDoc.addPage([595.28, 841.89]);
    pdfPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: 595.28,
      height: 841.89,
    });
  }

  const scanBytes = await scanDoc.save({ useObjectStreams: true });
  const scanPath = path.join(FIXTURES_DIR, 'noisy_scan_120p.pdf');
  fs.writeFileSync(scanPath, scanBytes);
  console.log(`\nSuccessfully generated realistic 120-page scan fixture: ${scanPath} (${(scanBytes.length / (1024 * 1024)).toFixed(2)} MB)`);

  await browser.close();
}

generateFixtures().catch((err) => {
  console.error(err);
  process.exit(1);
});
