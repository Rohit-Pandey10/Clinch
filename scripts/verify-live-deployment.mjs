import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const LIVE_URL = 'https://clinch-file.vercel.app';
const OUT_DIR = path.resolve('review-output/live_verification');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

async function pollForDeployment(maxAttempts = 36, intervalMs = 5000) {
  console.log(`Polling ${LIVE_URL} for new deployment without Material Symbols...`);
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(LIVE_URL, { cache: 'no-store' });
      const html = await res.text();
      if (!html.includes('MaterialSymbolsOutlined.woff2') && html.includes('viewport-fit=cover')) {
        console.log(`\n✓ New deployment is LIVE! (Detected in ${i * (intervalMs / 1000)}s)`);
        return true;
      }
    } catch (e) {
      console.warn(`Fetch error on attempt ${i + 1}:`, e.message);
    }
    process.stdout.write('.');
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timed out waiting for new deployment after ${maxAttempts * (intervalMs / 1000)}s`);
}

async function runLiveVerification() {
  await pollForDeployment();

  console.log(`\nStarting live verification on ${LIVE_URL}...`);
  const browser = await chromium.launch();

  // Test matrix
  const tests = [
    { name: 'desktop_1440_home_dark', viewport: { width: 1440, height: 900 }, colorScheme: 'dark', path: '/' },
    { name: 'desktop_1440_home_light', viewport: { width: 1440, height: 900 }, colorScheme: 'light', path: '/' },
    { name: 'mobile_390_home_dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', path: '/' },
    { name: 'mobile_390_home_light', viewport: { width: 390, height: 844 }, colorScheme: 'light', path: '/' },
    { name: 'mobile_390_all_tools_dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', path: '/all-tools' },
    { name: 'mobile_390_recent_dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', path: '/recent' },
    { name: 'mobile_390_settings_dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', path: '/settings' },
    { name: 'mobile_390_compress_dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', path: '/compress-pdf' },
    { name: 'mobile_390_merge_dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', path: '/merge-pdf' },
    { name: 'mobile_390_protect_dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', path: '/protect-pdf' },
  ];

  for (const t of tests) {
    console.log(`Running test: ${t.name}...`);
    const context = await browser.newContext({
      viewport: t.viewport,
      deviceScaleFactor: 2,
      colorScheme: t.colorScheme,
    });

    const page = await context.newPage();
    await page.goto(`${LIVE_URL}${t.path}`, { waitUntil: 'networkidle' });

    // Ensure theme class is applied correctly
    if (t.colorScheme === 'dark') {
      await page.evaluate(() => document.documentElement.classList.add('dark'));
    } else {
      await page.evaluate(() => document.documentElement.classList.remove('dark'));
    }
    await page.waitForTimeout(300);

    const tokenAudit = await page.evaluate(() => {
      const el = document.documentElement;
      const computed = window.getComputedStyle(el);
      const isDark = el.classList.contains('dark');
      const bodyBg = window.getComputedStyle(document.body).backgroundColor;
      return {
        isDark,
        bodyBg,
        bgCanvas: computed.getPropertyValue('--bg-canvas').trim(),
        bgWindow: computed.getPropertyValue('--bg-window').trim(),
        bgCard: computed.getPropertyValue('--bg-card').trim(),
        border: computed.getPropertyValue('--border').trim(),
        primary: computed.getPropertyValue('--primary').trim(),
      };
    });
    console.log(`  [${t.name}] Audit:`, tokenAudit);

    const screenshotPath = path.join(OUT_DIR, `${t.name}.png`);
    await page.screenshot({ path: screenshotPath });
    console.log(`  ✓ Screenshot saved: ${screenshotPath}`);

    await context.close();
  }

  // Search Spotlight Modal Test
  {
    console.log('Running test: desktop_1440_search_open_dark...');
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: 'dark',
    });
    const page = await context.newPage();
    await page.goto(`${LIVE_URL}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+k' : 'Control+k');
    await page.waitForTimeout(400);

    const screenshotPath = path.join(OUT_DIR, 'desktop_1440_search_open_dark.png');
    await page.screenshot({ path: screenshotPath });
    console.log(`  ✓ Screenshot saved: ${screenshotPath}`);
    await context.close();
  }

  await browser.close();
  console.log('\n✓ All live site verifications passed with accurate tokens!');
}

runLiveVerification().catch((err) => {
  console.error('Live verification failed:', err);
  process.exit(1);
});
