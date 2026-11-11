import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function getPaperForgeSvg(size) {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none">
      <defs>
        <linearGradient id="pf-bg-${size}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1E2330" />
          <stop offset="100%" stop-color="#0E1017" />
        </linearGradient>
        <linearGradient id="pf-back-${size}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38BDF8" />
          <stop offset="100%" stop-color="#2563EB" />
        </linearGradient>
        <linearGradient id="pf-front-${size}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" />
          <stop offset="100%" stop-color="#E2E8F0" />
        </linearGradient>
        <linearGradient id="pf-accent-${size}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0071E3" />
          <stop offset="100%" stop-color="#004FB8" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="7" fill="url(#pf-bg-${size})" stroke="rgba(255,255,255,0.18)" stroke-width="1"/>
      <path d="M12 6.5H19.5L24 11V21C24 21.8284 23.3284 22.5 22.5 22.5H12C11.1716 22.5 10.5 21.8284 10.5 21V8C10.5 7.17157 11.1716 6.5 12 6.5Z" fill="url(#pf-back-${size})" opacity="0.95"/>
      <path d="M19.5 6.5V11H24L19.5 6.5Z" fill="#93C5FD"/>
      <path d="M8 9.5H15.5L20 14V24C20 24.8284 19.3284 25.5 18.5 25.5H8C7.17157 25.5 6.5 24.8284 6.5 24V11C6.5 10.1716 7.17157 9.5 8 9.5Z" fill="url(#pf-front-${size})"/>
      <path d="M15.5 9.5V14H20L15.5 9.5Z" fill="#CBD5E1"/>
      <path d="M9.5 14H14.2C15.3 14 16.2 14.9 16.2 16C16.2 17.1 15.3 18 14.2 18H11.5V22H9.5V14ZM11.5 16.3H13.8C14.1 16.3 14.3 16.1 14.3 15.9C14.3 15.7 14.1 15.5 13.8 15.5H11.5V16.3Z" fill="url(#pf-accent-${size})"/>
      <circle cx="17.5" cy="20.5" r="1.3" fill="#38BDF8"/>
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
            background: radial-gradient(circle at 20% 20%, #1E2238 0%, #0D0E15 70%);
            font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #FFFFFF;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            position: relative;
          }
          /* Background ambient lighting */
          .glow-1 {
            position: absolute;
            width: 600px;
            height: 600px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(0, 122, 255, 0.22) 0%, transparent 70%);
            top: -150px;
            right: -100px;
            filter: blur(40px);
          }
          .glow-2 {
            position: absolute;
            width: 500px;
            height: 500px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(110, 69, 224, 0.18) 0%, transparent 70%);
            bottom: -150px;
            left: -100px;
            filter: blur(40px);
          }

          /* macOS Window Card */
          .mac-window {
            width: 1040px;
            height: 510px;
            background: rgba(28, 28, 34, 0.75);
            backdrop-filter: blur(40px) saturate(180%);
            border: 1px solid rgba(255, 255, 255, 0.16);
            border-radius: 18px;
            box-shadow: 0 35px 80px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            z-index: 10;
          }

          /* Window Titlebar */
          .titlebar {
            height: 48px;
            background: rgba(255, 255, 255, 0.03);
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            display: flex;
            align-items: center;
            padding: 0 18px;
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
          .tl-close { background: #FF5F56; border: 0.5px solid rgba(0,0,0,0.2); }
          .tl-min { background: #FFBD2E; border: 0.5px solid rgba(0,0,0,0.2); }
          .tl-max { background: #27C93F; border: 0.5px solid rgba(0,0,0,0.2); }
          .titlebar-center {
            position: absolute;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            font-weight: 500;
            color: rgba(255, 255, 255, 0.7);
          }

          /* Window Body */
          .window-body {
            flex: 1;
            padding: 44px 56px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }

          .brand-row {
            display: flex;
            align-items: center;
            gap: 16px;
          }
          .brand-logo {
            width: 52px;
            height: 52px;
            background: linear-gradient(135deg, #0A84FF 0%, #0056B3 100%);
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 8px 24px rgba(10, 132, 255, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          }
          .brand-name {
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -0.5px;
          }
          .security-badge {
            margin-left: auto;
            display: flex;
            align-items: center;
            gap: 6px;
            background: rgba(52, 199, 89, 0.15);
            border: 1px solid rgba(52, 199, 89, 0.3);
            color: #34C759;
            font-size: 13px;
            font-weight: 600;
            padding: 6px 14px;
            border-radius: 20px;
          }

          .headline {
            font-size: 46px;
            font-weight: 800;
            letter-spacing: -1.2px;
            line-height: 1.15;
            background: linear-gradient(180deg, #FFFFFF 20%, rgba(255, 255, 255, 0.75) 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            max-width: 800px;
          }
          .subheadline {
            font-size: 20px;
            font-weight: 400;
            color: rgba(255, 255, 255, 0.65);
            margin-top: -6px;
            letter-spacing: -0.2px;
          }

          .features-row {
            display: flex;
            gap: 12px;
            margin-top: 10px;
          }
          .feature-chip {
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.12);
            padding: 10px 18px;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 500;
            color: rgba(255, 255, 255, 0.85);
            display: flex;
            align-items: center;
            gap: 8px;
          }

          .tool-tags {
            display: flex;
            gap: 8px;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
            padding-top: 18px;
            margin-top: 6px;
          }
          .tool-pill {
            font-size: 12px;
            font-weight: 500;
            padding: 4px 12px;
            border-radius: 6px;
            background: rgba(255, 255, 255, 0.04);
            border: 1px solid rgba(255, 255, 255, 0.08);
            color: rgba(255, 255, 255, 0.55);
          }
          .pill-accent {
            color: #0A84FF;
            border-color: rgba(10, 132, 255, 0.25);
            background: rgba(10, 132, 255, 0.08);
          }
        </style>
      </head>
      <body>
        <div class="glow-1"></div>
        <div class="glow-2"></div>

        <div class="mac-window">
          <div class="titlebar">
            <div class="traffic-lights">
              <div class="tl tl-close"></div>
              <div class="tl tl-min"></div>
              <div class="tl tl-max"></div>
            </div>
            <div class="titlebar-center">
              <span>PaperForge</span>
              <span style="opacity:0.4;">·</span>
              <span style="opacity:0.7;">macOS PDF Engine</span>
            </div>
          </div>

          <div class="window-body">
            <div class="brand-row">
              <div class="brand-logo" style="background:transparent;box-shadow:none;">
                ${getPaperForgeSvg(38)}
              </div>
              <span class="brand-name">PaperForge</span>

              <div class="security-badge">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <span>Zero Server Uploads · 100% Client-Side</span>
              </div>
            </div>

            <div>
              <h1 class="headline">Complete In-Browser PDF Toolkit</h1>
              <p class="subheadline">Merge · Split · Compress · PDF to Word · Protect · OCR</p>
            </div>

            <div class="features-row">
              <div class="feature-chip">
                <span style="color:#0A84FF;">⚡</span> Origin-Isolated WebAssembly
              </div>
              <div class="feature-chip">
                <span style="color:#34C759;">🛡️</span> 100% Private Device RAM
              </div>
              <div class="feature-chip">
                <span style="color:#FF9F0A;">♾️</span> No Artificial Size Limits
              </div>
              <div class="feature-chip">
                <span style="color:#BF5AF2;">✨</span> 100% Free Forever
              </div>
            </div>

            <div class="tool-tags">
              <span class="tool-pill pill-accent">Compress PDF</span>
              <span class="tool-pill pill-accent">Merge PDF</span>
              <span class="tool-pill pill-accent">PDF to Word</span>
              <span class="tool-pill">Split PDF</span>
              <span class="tool-pill">Organize Pages</span>
              <span class="tool-pill">Rotate</span>
              <span class="tool-pill">Protect AES-256</span>
              <span class="tool-pill">OCR Scanned PDF</span>
              <span class="tool-pill">Excel to PDF</span>
              <span class="tool-pill">PowerPoint to PDF</span>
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
            background: #0E0F14;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getPaperForgeSvg(160)}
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
            background: #0E0F14;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getPaperForgeSvg(172)}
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
            background: #0E0F14;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getPaperForgeSvg(460)}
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
            background: #0E0F14;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        </style>
      </head>
      <body>
        ${getPaperForgeSvg(380)}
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
        ${getPaperForgeSvg(32)}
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
        ${getPaperForgeSvg(16)}
      </body>
    </html>
  `);
  const favicon16Path = path.join(PUBLIC_DIR, 'favicon-16x16.png');
  await page.screenshot({ path: favicon16Path, type: 'png', omitBackground: true });
  console.log(`Saved: ${favicon16Path} (${fs.statSync(favicon16Path).size} bytes)`);

  await browser.close();

  // --------------------------------------------------------------------------
  // 4. Update favicon.svg with authentic PaperForge icon
  // --------------------------------------------------------------------------
  const faviconSvg = getPaperForgeSvg(32).trim() + '\n';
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

