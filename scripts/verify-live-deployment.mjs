import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const LIVE_URL = 'https://paper-toolkit.vercel.app';
const OUT_DIR = path.resolve('review-output/typography-pass/live_verification');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

async function runLiveVerification() {
  console.log(`Starting live verification on ${LIVE_URL}...`);
  const browser = await chromium.launch();

  // Test 1: Real 390px Mobile Viewport (iPhone 12/13/14 size)
  console.log('\n--- Test 1: Real 390px Mobile Viewport ---');
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  const mobilePage = await mobileContext.newPage();

  // 1A. Home Page Mobile
  await mobilePage.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'live_mobile_390_home.png') });

  const mobileHomeAudit = await mobilePage.evaluate(() => {
    const searchInput = document.querySelector('input[type="text"]');
    const computedSearch = searchInput ? window.getComputedStyle(searchInput) : null;
    const body = window.getComputedStyle(document.body);
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;

    return {
      title: document.title,
      bodyFontSize: body.fontSize,
      fontFamily: body.fontFamily,
      searchFontSize: computedSearch ? computedSearch.fontSize : null,
      searchMinHeight: computedSearch ? computedSearch.minHeight : null,
      hasHorizontalOverflow: scrollWidth > clientWidth,
      scrollWidth,
      clientWidth,
    };
  });
  console.log('Mobile Home Audit:', mobileHomeAudit);

  // 1B. Rotate PDF Empty State Mobile
  await mobilePage.goto(`${LIVE_URL}/rotate-pdf`, { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'live_mobile_390_rotate_empty.png') });

  const mobileRotateAudit = await mobilePage.evaluate(() => {
    const h1 = document.querySelector('h1');
    const computedH1 = h1 ? window.getComputedStyle(h1) : null;
    const dropzone = document.querySelector('[role="region"][aria-label="File upload dropzone"]');
    const dropzoneTitle = dropzone ? dropzone.querySelector('h2') : null;
    const computedDzTitle = dropzoneTitle ? window.getComputedStyle(dropzoneTitle) : null;
    const chooseButton = dropzone ? dropzone.querySelector('button') : null;
    const computedBtn = chooseButton ? window.getComputedStyle(chooseButton) : null;
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;

    return {
      h1Text: h1 ? h1.textContent?.trim() : null,
      h1FontSize: computedH1 ? computedH1.fontSize : null,
      h1LineHeight: computedH1 ? computedH1.lineHeight : null,
      dropzoneTitleText: dropzoneTitle ? dropzoneTitle.textContent?.trim() : null,
      dropzoneTitleFontSize: computedDzTitle ? computedDzTitle.fontSize : null,
      buttonMinHeight: computedBtn ? computedBtn.minHeight : null,
      buttonBg: computedBtn ? computedBtn.backgroundColor : null,
      buttonColor: computedBtn ? computedBtn.color : null,
      hasHorizontalOverflow: scrollWidth > clientWidth,
    };
  });
  console.log('Mobile Rotate Empty Audit:', mobileRotateAudit);

  // 1C. PDF Metadata Mobile
  await mobilePage.goto(`${LIVE_URL}/metadata`, { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'live_mobile_390_metadata.png') });

  const mobileMetadataAudit = await mobilePage.evaluate(() => {
    const h1 = document.querySelector('h1');
    return {
      h1Text: h1 ? h1.textContent?.trim() : null,
      h1FontSize: h1 ? window.getComputedStyle(h1).fontSize : null,
    };
  });
  console.log('Mobile Metadata Audit:', mobileMetadataAudit);

  // 1D. Privacy Page Mobile
  await mobilePage.goto(`${LIVE_URL}/privacy`, { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'live_mobile_390_privacy.png') });

  const mobilePrivacyAudit = await mobilePage.evaluate(() => {
    const h1 = document.querySelector('h1');
    const p = document.querySelector('p');
    return {
      h1FontSize: h1 ? window.getComputedStyle(h1).fontSize : null,
      pFontSize: p ? window.getComputedStyle(p).fontSize : null,
      pLineHeight: p ? window.getComputedStyle(p).lineHeight : null,
    };
  });
  console.log('Mobile Privacy Audit:', mobilePrivacyAudit);

  await mobileContext.close();

  // Test 2: Fresh Desktop Context (1440x900)
  console.log('\n--- Test 2: Fresh Desktop Context (1440x900) ---');
  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  const desktopPage = await desktopContext.newPage();

  // 2A. Desktop Home
  await desktopPage.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: path.join(OUT_DIR, 'live_desktop_1440_home.png') });

  // 2B. Desktop Rotate Empty
  await desktopPage.goto(`${LIVE_URL}/rotate-pdf`, { waitUntil: 'networkidle' });
  await desktopPage.screenshot({ path: path.join(OUT_DIR, 'live_desktop_1440_rotate_empty.png') });

  const desktopRotateAudit = await desktopPage.evaluate(() => {
    const h1 = document.querySelector('h1');
    const computedH1 = h1 ? window.getComputedStyle(h1) : null;
    const dropzone = document.querySelector('[role="region"][aria-label="File upload dropzone"]');
    const dropzoneTitle = dropzone ? dropzone.querySelector('h2') : null;
    const computedDzTitle = dropzoneTitle ? window.getComputedStyle(dropzoneTitle) : null;

    return {
      h1Text: h1 ? h1.textContent?.trim() : null,
      h1FontSize: computedH1 ? computedH1.fontSize : null,
      dropzoneTitleFontSize: computedDzTitle ? computedDzTitle.fontSize : null,
    };
  });
  console.log('Desktop Rotate Empty Audit:', desktopRotateAudit);

  // 2C. Desktop Dark Mode Toggle
  await desktopPage.click('[aria-label*="theme" i], [aria-label*="dark" i], [aria-label*="mode" i]');
  await desktopPage.waitForTimeout(300);
  await desktopPage.screenshot({ path: path.join(OUT_DIR, 'live_desktop_1440_rotate_dark.png') });

  const darkAudit = await desktopPage.evaluate(() => {
    const isDark = document.documentElement.classList.contains('dark');
    const bg = window.getComputedStyle(document.body).backgroundColor;
    return { isDark, bodyBg: bg };
  });
  console.log('Desktop Dark Mode Toggle Audit:', darkAudit);

  await desktopContext.close();
  await browser.close();

  console.log('\nLive verification completed successfully!');
}

runLiveVerification().catch((err) => {
  console.error('Live verification failed:', err);
  process.exit(1);
});
