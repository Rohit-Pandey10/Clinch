import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const LIVE_URL = 'https://paper-toolkit.vercel.app';
const FIXTURES_DIR = path.resolve('tests/fixtures/pdf-to-word');
const SCREENSHOTS_DIR = path.resolve('docs/screenshots');

async function verifyLive() {
  console.log('Connecting to live production deployment on Vercel:', LIVE_URL);

  const browser = await chromium.launch({ headless: true });

  // Test 1: Dark Mode in fresh context
  console.log('\n--- 1. Testing Live Route in Dark Mode ---');
  const contextDark = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
    deviceScaleFactor: 2,
  });
  const pageDark = await contextDark.newPage();
  await pageDark.goto(`${LIVE_URL}/pdf-to-word`, { waitUntil: 'networkidle' });

  // Verify elements
  const titleDark = await pageDark.getByRole('heading', { level: 1, name: 'PDF to Word' }).innerText();
  console.log('Live Title (Dark):', titleDark);

  await pageDark.screenshot({ path: path.join(SCREENSHOTS_DIR, 'live_pdf_to_word_dark.png') });
  console.log('✓ Captured live_pdf_to_word_dark.png');

  // Perform live conversion with 01_simple_text.pdf
  console.log('Testing live conversion of 01_simple_text.pdf...');
  const dropzoneDark = pageDark.locator('input[type="file"]');
  await dropzoneDark.setInputFiles(path.join(FIXTURES_DIR, '01_simple_text.pdf'));

  const convertBtnDark = pageDark.getByRole('button', { name: /Convert to Word/i });
  await convertBtnDark.click();

  const dlBtnDark = pageDark.getByRole('button', { name: /Download Word/i });
  await dlBtnDark.waitFor({ state: 'visible', timeout: 30000 });
  console.log('Live conversion succeeded on Vercel Edge!');

  await pageDark.screenshot({ path: path.join(SCREENSHOTS_DIR, 'live_pdf_to_word_dark_success.png') });
  console.log('✓ Captured live_pdf_to_word_dark_success.png');

  await contextDark.close();

  // Test 2: Light Mode in fresh context
  console.log('\n--- 2. Testing Live Route in Light Mode ---');
  const contextLight = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'light',
    deviceScaleFactor: 2,
  });
  const pageLight = await contextLight.newPage();
  await pageLight.goto(`${LIVE_URL}/pdf-to-word`, { waitUntil: 'networkidle' });

  // Toggle theme to light if needed
  await pageLight.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
  });

  const titleLight = await pageLight.getByRole('heading', { level: 1, name: 'PDF to Word' }).innerText();
  console.log('Live Title (Light):', titleLight);

  await pageLight.screenshot({ path: path.join(SCREENSHOTS_DIR, 'live_pdf_to_word_light.png') });
  console.log('✓ Captured live_pdf_to_word_light.png');

  // Test 3: Test live 05_scan.pdf OCR recommendation in Light Mode
  console.log('Testing live scan notice on 05_scan.pdf...');
  const dropzoneLight = pageLight.locator('input[type="file"]');
  await dropzoneLight.setInputFiles(path.join(FIXTURES_DIR, '05_scan.pdf'));

  const convertBtnLight = pageLight.getByRole('button', { name: /Convert to Word/i });
  await convertBtnLight.click();

  await pageLight.getByText(/Scanned Document Detected/i).waitFor({ state: 'visible', timeout: 30000 });
  console.log('Live OCR recommendation notice confirmed on Vercel!');

  await pageLight.screenshot({ path: path.join(SCREENSHOTS_DIR, 'live_pdf_to_word_light_scan_notice.png') });
  console.log('✓ Captured live_pdf_to_word_light_scan_notice.png');

  await contextLight.close();
  await browser.close();

  console.log('\nLive verification complete! All tests passed on production deployment.');
}

verifyLive().catch(console.error);

