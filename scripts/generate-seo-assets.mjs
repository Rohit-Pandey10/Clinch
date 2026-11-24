import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function getClinchSvg(size) {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none">
      <rect width="32" height="32" rx="8" fill="#0B0B0E"/>
      <path d="M23.5 12.25A8.5 8.5 0 1 0 23.5 19.75H19.4A4.75 4.75 0 1 1 19.4 12.25H23.5Z" fill="#F2F2F5"/>
    </svg>
  `;
}

async function generateAssets() {
  console.log('Launching headless browser to generate SEO & PWA image assets...');
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // --------------------------------------------------------------------------
  // 1. OG-IMAGE.PNG (1200 x 630)
  // --------------------------------------------------------------------------
  console.log('Generating public/og-image.png (1200x630)...');
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 1200px;
            height: 630px;
            background: #050507;
            font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #F2F2F5;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            position: relative;
          }

          /* macOS Window Card */
          .mac-window {
            width: 1080px;
            height: 530px;
            background: #0B0B0E;
            border: 1px solid #25252D;
            border-radius: 12px;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-shadow: 0 24px 64px rgba(0, 0, 0, 0.7);
          }

          /* Window Titlebar */
          .titlebar {
            height: 44px;
            background: #0F0F13;
            border-bottom: 1px solid #25252D;
            display: flex;
            align-items: center;
            padding: 0 16px;
            position: relative;
          }
          .traffic-lights {
            display: flex;
            gap: 8px;
          }
          .tl {
            width: 12px;
            height: 12px;
            border-radius: 50%;
          }
          .tl-close { background: #FF5F56; }
          .tl-min { background: #FFBD2E; }
          .tl-max { background: #27C93F; }
          .titlebar-center {
            position: absolute;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            font-weight: 500;
            color: #A8A8B3;
          }

          /* Window Body: Two Columns (Pitch & Stageshow Hero Demo) */
          .window-body {
            flex: 1;
            padding: 36px 44px;
            display: grid;
            grid-template-columns: 1.15fr 0.85fr;
            gap: 36px;
            align-items: center;
          }

          .brand-row {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 20px;
          }
          .brand-name {
            font-size: 26px;
            font-weight: 700;
            letter-spacing: -0.4px;
            color: #F2F2F5;
          }
          .security-badge {
            margin-left: auto;
            display: flex;
            align-items: center;
            gap: 6px;
            background: #10261C;
            border: 1px solid #3DD68C;
            color: #3DD68C;
            font-size: 12px;
            font-weight: 600;
            padding: 4px 12px;
            border-radius: 999px;
          }

          .headline {
            font-size: 38px;
            font-weight: 700;
            letter-spacing: -0.8px;
            line-height: 1.15;
            color: #F2F2F5;
            margin-bottom: 12px;
          }
          .subheadline {
            font-size: 16px;
            font-weight: 400;
            color: #A8A8B3;
            line-height: 1.5;
            margin-bottom: 24px;
          }

          .features-row {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
          }
          .feature-chip {
            background: #14141A;
            border: 1px solid #25252D;
            padding: 6px 14px;
            border-radius: 8px;
            font-size: 13px;
            font-weight: 500;
            color: #A8A8B3;
            display: flex;
            align-items: center;
            gap: 6px;
          }

          /* Stageshow Hero Demo Card */
          .hero-card {
            background: #14141A;
            border: 1px solid #25252D;
            border-radius: 10px;
            padding: 24px;
            display: flex;
            flex-direction: column;
            gap: 16px;
          }
          .hero-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .hero-tool-badge {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            font-weight: 600;
            color: #F2F2F5;
          }
          .hero-category-icon {
            width: 28px;
            height: 28px;
            border-radius: 6px;
            background: #2C273E;
            color: #A78BFA;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
          }
          .hero-payoff-badge {
            font-size: 12px;
            font-weight: 600;
            color: #3DD68C;
            background: #10261C;
            padding: 3px 8px;
            border-radius: 999px;
          }
          .hero-dropzone {
            border: 1.5px dashed #666672;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            background: #1A1A21;
          }
          .hero-doc-name {
            font-size: 14px;
            font-weight: 600;
            color: #F2F2F5;
            margin-bottom: 4px;
          }
          .hero-compression-numbers {
            font-size: 15px;
            font-weight: 600;
            color: #7AA5FF;
            font-family: ui-monospace, Menlo, Consolas, monospace;
          }
          .hero-btn {
            background: #2A63F0;
            color: #FFFFFF;
            font-size: 14px;
            font-weight: 600;
            padding: 10px 16px;
            border-radius: 8px;
            border: none;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
          }
        </style>
      </head>
      <body>
        <div class="mac-window">
          <div class="titlebar">
            <div class="traffic-lights">
              <div class="tl tl-close"></div>
              <div class="tl tl-min"></div>
              <div class="tl tl-max"></div>
            </div>
            <div class="titlebar-center">
              <span>Clinch</span>
              <span style="opacity:0.4;">·</span>
              <span style="opacity:0.7;">Private macOS PDF Engine</span>
            </div>
          </div>

          <div class="window-body">
            <div>
              <div class="brand-row">
                ${getClinchSvg(36)}
                <span class="brand-name">Clinch</span>
                <div class="security-badge">
                  <span>Zero Uploads · On-Device</span>
                </div>
              </div>

              <h1 class="headline">Private On-Device PDF Suite</h1>
              <p class="subheadline">Merge, split, compress, convert, and protect documents entirely in local memory. Never sent to any server.</p>

              <div class="features-row">
                <div class="feature-chip"><span style="color:#2A63F0;">⚡</span> WebAssembly RAM</div>
                <div class="feature-chip"><span style="color:#3DD68C;">🛡️</span> 100% Private</div>
                <div class="feature-chip"><span style="color:#F5A524;">♾️</span> Offline Ready</div>
                <div class="feature-chip"><span style="color:#A78BFA;">🔒</span> AES-256 Engine</div>
              </div>
            </div>

            <div class="hero-card">
              <div class="hero-header">
                <div class="hero-tool-badge">
                  <div class="hero-category-icon">⚡</div>
                  <span>Compress PDF</span>
                </div>
                <span class="hero-payoff-badge">-43% Smaller</span>
              </div>

              <div class="hero-dropzone">
                <div class="hero-doc-name">Quarterly_Report_2026.pdf</div>
                <div class="hero-compression-numbers">15.02 MB → 8.56 MB</div>
              </div>

              <div class="hero-btn">
                <span>Download Compressed PDF</span>
              </div>
            </div>
          </div>
        </div>
      </body>
    </html>
  `);

  const ogPath = path.join(PUBLIC_DIR, 'og-image.png');
  await page.screenshot({ path: ogPath, type: 'png' });
  console.log(`Saved: ${ogPath} (${fs.statSync(ogPath).size} bytes)`);

  // --------------------------------------------------------------------------
  // 2. APPLE TOUCH ICON (180 x 180)
  // --------------------------------------------------------------------------
  console.log('Generating public/apple-touch-icon.png (180x180)...');
  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 180px;
            height: 180px;
            background: #050507;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getClinchSvg(160)}
      </body>
    </html>
  `);
  const applePath = path.join(PUBLIC_DIR, 'apple-touch-icon.png');
  await page.screenshot({ path: applePath, type: 'png' });
  console.log(`Saved: ${applePath} (${fs.statSync(applePath).size} bytes)`);

  // --------------------------------------------------------------------------
  // 3. PWA ICONS: 192x192 & 512x512
  // --------------------------------------------------------------------------
  console.log('Generating public/icon-192.png (192x192)...');
  await page.setViewportSize({ width: 192, height: 192 });
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 192px;
            height: 192px;
            background: #050507;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getClinchSvg(172)}
      </body>
    </html>
  `);
  const icon192Path = path.join(PUBLIC_DIR, 'icon-192.png');
  await page.screenshot({ path: icon192Path, type: 'png' });
  console.log(`Saved: ${icon192Path} (${fs.statSync(icon192Path).size} bytes)`);

  console.log('Generating public/icon-512.png (512x512)...');
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 512px;
            height: 512px;
            background: #050507;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getClinchSvg(460)}
      </body>
    </html>
  `);
  const icon512Path = path.join(PUBLIC_DIR, 'icon-512.png');
  await page.screenshot({ path: icon512Path, type: 'png' });
  console.log(`Saved: ${icon512Path} (${fs.statSync(icon512Path).size} bytes)`);

  // --------------------------------------------------------------------------
  // 3b. MASKABLE PWA ICON (512 x 512, with safe-zone margin)
  // --------------------------------------------------------------------------
  console.log('Generating public/icon-maskable.png (512x512)...');
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 512px;
            height: 512px;
            background: #050507;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getClinchSvg(380)}
      </body>
    </html>
  `);
  const iconMaskablePath = path.join(PUBLIC_DIR, 'icon-maskable.png');
  await page.screenshot({ path: iconMaskablePath, type: 'png' });
  console.log(`Saved: ${iconMaskablePath} (${fs.statSync(iconMaskablePath).size} bytes)`);

  // --------------------------------------------------------------------------
  // 3c. FAVICON 32x32 PNG
  // --------------------------------------------------------------------------
  console.log('Generating public/favicon-32x32.png (32x32)...');
  await page.setViewportSize({ width: 32, height: 32 });
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 32px;
            height: 32px;
            background: transparent;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getClinchSvg(32)}
      </body>
    </html>
  `);
  const favicon32Path = path.join(PUBLIC_DIR, 'favicon-32x32.png');
  await page.screenshot({ path: favicon32Path, type: 'png', omitBackground: true });
  console.log(`Saved: ${favicon32Path} (${fs.statSync(favicon32Path).size} bytes)`);

  // --------------------------------------------------------------------------
  // 3d. FAVICON 16x16 PNG
  // --------------------------------------------------------------------------
  console.log('Generating public/favicon-16x16.png (16x16)...');
  await page.setViewportSize({ width: 16, height: 16 });
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 16px;
            height: 16px;
            background: transparent;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getClinchSvg(16)}
      </body>
    </html>
  `);
  const favicon16Path = path.join(PUBLIC_DIR, 'favicon-16x16.png');
  await page.screenshot({ path: favicon16Path, type: 'png', omitBackground: true });
  console.log(`Saved: ${favicon16Path} (${fs.statSync(favicon16Path).size} bytes)`);

  await browser.close();

  // --------------------------------------------------------------------------
  // 4. Update favicon.svg with authentic Clinch icon
  // --------------------------------------------------------------------------
  const faviconSvg = getClinchSvg(32).trim() + '\n';
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), faviconSvg, 'utf8');
  console.log('Saved: public/favicon.svg');

  // --------------------------------------------------------------------------
  // 5. Generate favicon.ico (Standard ICO container wrapping 32x32 PNG)
  // --------------------------------------------------------------------------
  const png32Buffer = fs.readFileSync(favicon32Path);
  const icoHeader = Buffer.alloc(22);
  icoHeader.writeUInt16LE(0, 0); // reserved
  icoHeader.writeUInt16LE(1, 2); // ICO type (1)
  icoHeader.writeUInt16LE(1, 4); // 1 image
  icoHeader.writeUInt8(32, 6);   // width 32
  icoHeader.writeUInt8(32, 7);   // height 32
  icoHeader.writeUInt8(0, 8);    // color count
  icoHeader.writeUInt8(0, 9);    // reserved
  icoHeader.writeUInt16LE(1, 10); // color planes
  icoHeader.writeUInt16LE(32, 12); // bpp
  icoHeader.writeUInt32LE(png32Buffer.length, 14); // data size
  icoHeader.writeUInt32LE(22, 18); // offset
  const icoBuffer = Buffer.concat([icoHeader, png32Buffer]);
  const icoPath = path.join(PUBLIC_DIR, 'favicon.ico');
  fs.writeFileSync(icoPath, icoBuffer);
  console.log(`Saved: ${icoPath} (${icoBuffer.length} bytes)`);

  console.log('All SEO & PWA image assets generated successfully!');
}

generateAssets().catch(err => {
  console.error(err);
  process.exit(1);
});

