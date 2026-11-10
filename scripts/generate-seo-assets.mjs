import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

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
              <div class="brand-logo">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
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
            background: linear-gradient(145deg, #1A1B23 0%, #0E0F14 100%);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .icon-box {
            width: 136px;
            height: 136px;
            background: linear-gradient(135deg, #0A84FF 0%, #0056B3 100%);
            border-radius: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 14px 30px rgba(0, 122, 255, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.35);
          }
        </style>
      </head>
      <body>
        <div class="icon-box">
          <svg width="74" height="74" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        </div>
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
          .icon-box {
            width: 148px;
            height: 148px;
            background: linear-gradient(135deg, #0A84FF 0%, #0056B3 100%);
            border-radius: 34px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 16px 36px rgba(0, 122, 255, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.35);
          }
        </style>
      </head>
      <body>
        <div class="icon-box">
          <svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        </div>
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
          .icon-box {
            width: 396px;
            height: 396px;
            background: linear-gradient(135deg, #0A84FF 0%, #0056B3 100%);
            border-radius: 90px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 40px 90px rgba(0, 122, 255, 0.45), inset 0 2px 0 rgba(255, 255, 255, 0.35);
          }
        </style>
      </head>
      <body>
        <div class="icon-box">
          <svg width="220" height="220" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        </div>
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
          /* Safe-zone: Must fit comfortably inside inner 80% circle (diameter 409px) */
          .icon-box {
            width: 330px;
            height: 330px;
            background: linear-gradient(135deg, #0A84FF 0%, #0056B3 100%);
            border-radius: 74px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 24px 60px rgba(0, 122, 255, 0.4), inset 0 2px 0 rgba(255, 255, 255, 0.35);
          }
        </style>
      </head>
      <body>
        <div class="icon-box">
          <svg width="180" height="180" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        </div>
      </body>
    </html>
  `);
  const iconMaskablePath = path.join(PUBLIC_DIR, 'icon-maskable.png');
  await page.screenshot({ path: iconMaskablePath, type: 'png' });
  console.log(`Saved: ${iconMaskablePath} (${fs.statSync(iconMaskablePath).size} bytes)`);

  await browser.close();

  // --------------------------------------------------------------------------
  // 4. Update favicon.svg stroke to #007AFF
  // --------------------------------------------------------------------------
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#007AFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
  <polyline points="14 2 14 8 20 8"/>
  <line x1="16" y1="13" x2="8" y2="13"/>
  <line x1="16" y1="17" x2="8" y2="17"/>
  <polyline points="10 9 9 9 8 9"/>
</svg>
`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), faviconSvg);
  console.log('Updated public/favicon.svg to #007AFF.');

  console.log('All SEO & PWA image assets generated successfully!');
}

generateAssets().catch(err => {
  console.error(err);
  process.exit(1);
});

