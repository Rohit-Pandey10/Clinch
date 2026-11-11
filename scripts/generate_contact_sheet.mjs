import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.resolve(ROOT_DIR, 'review-output/typography-pass');

async function createContactSheet(theme) {
  const dirName = theme === 'dark' ? 'tools_empty_dark' : 'tools_empty_light';
  const srcDir = path.join(OUTPUT_DIR, dirName);
  const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.png')).sort();

  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Create an HTML page containing a grid of the 21 screenshots
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            margin: 0;
            padding: 24px;
            background: ${theme === 'dark' ? '#18181b' : '#f4f4f5'};
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: ${theme === 'dark' ? '#f4f4f5' : '#18181b'};
          }
          h1 {
            font-size: 24px;
            font-weight: 700;
            margin-bottom: 20px;
            text-align: center;
          }
          .grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
          }
          .card {
            background: ${theme === 'dark' ? '#27272a' : '#ffffff'};
            border-radius: 12px;
            overflow: hidden;
            border: 1px solid ${theme === 'dark' ? '#3f3f46' : '#e4e4e7'};
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          }
          .card img {
            width: 100%;
            height: auto;
            display: block;
          }
          .caption {
            padding: 8px 12px;
            font-size: 13px;
            font-weight: 600;
          }
        </style>
      </head>
      <body>
        <h1>PaperForge — All 21 Tool Empty States (${theme.toUpperCase()})</h1>
        <div class="grid">
          ${files.map(f => {
            const base64 = fs.readFileSync(path.join(srcDir, f)).toString('base64');
            const toolName = f.replace(/^[0-9]+_/, '').replace(/_[a-z]+\.png$/, '').replace(/-/g, ' ');
            return `
              <div class="card">
                <img src="data:image/png;base64,${base64}" alt="${toolName}" />
                <div class="caption">${toolName}</div>
              </div>
            `;
          }).join('')}
        </div>
      </body>
    </html>
  `;

  await page.setContent(html);
  await page.waitForLoadState('load');

  const outPath = path.join(OUTPUT_DIR, `contact_sheet_21_tools_${theme}.png`);
  await page.screenshot({ path: outPath, fullPage: true });
  console.log(`Generated contact sheet: ${outPath}`);

  await browser.close();
}

async function main() {
  await createContactSheet('light');
  await createContactSheet('dark');
}

main().catch(console.error);
