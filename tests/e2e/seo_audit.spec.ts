import { test, expect } from '@playwright/test';
import { SEO_DATA, SITE_URL } from '../../src/data/seoData';

test.describe('PaperForge SEO & Meta Tags Audit', () => {

  // --------------------------------------------------------------------------
  // 1. STATIC HEAD META TAGS ON HOMEPAGE
  // --------------------------------------------------------------------------
  test('Homepage has full canonical, Open Graph, Twitter Card, and JSON-LD structured data', async ({ page }) => {
    await page.goto('/');

    // 1. Title & Meta Description
    await expect(page).toHaveTitle('PaperForge — 100% Client-Side PDF Toolkit');
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(desc).toContain('Merge, split, compress');
    expect(desc?.length).toBeGreaterThan(50);

    // 2. Canonical URL
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe(`${SITE_URL}/`);

    // 3. Keywords
    const keywords = await page.locator('meta[name="keywords"]').getAttribute('content');
    expect(keywords).toContain('compress pdf');
    expect(keywords).toContain('merge pdf');
    expect(keywords).toContain('zero server uploads');

    // 4. Open Graph Tags
    expect(await page.locator('meta[property="og:site_name"]').getAttribute('content')).toBe('PaperForge');
    expect(await page.locator('meta[property="og:type"]').getAttribute('content')).toBe('website');
    expect(await page.locator('meta[property="og:url"]').getAttribute('content')).toBe(`${SITE_URL}/`);
    expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toBe(`${SITE_URL}/og-image.png`);
    expect(await page.locator('meta[property="og:image:width"]').getAttribute('content')).toBe('1200');
    expect(await page.locator('meta[property="og:image:height"]').getAttribute('content')).toBe('630');
    expect(await page.locator('meta[property="og:image:type"]').getAttribute('content')).toBe('image/png');

    // 5. Twitter Card (summary_large_image)
    expect(await page.locator('meta[name="twitter:card"]').getAttribute('content')).toBe('summary_large_image');
    expect(await page.locator('meta[name="twitter:image"]').getAttribute('content')).toBe(`${SITE_URL}/og-image.png`);

    // 6. Theme Colors & Icons
    expect(await page.locator('meta[name="theme-color"][media="(prefers-color-scheme: light)"]').getAttribute('content')).toBe('#FFFFFF');
    expect(await page.locator('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]').getAttribute('content')).toBe('#1E1E1E');
    expect(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')).toBe('/apple-touch-icon.png');
    expect(await page.locator('link[rel="manifest"]').getAttribute('href')).toBe('/manifest.webmanifest');

    // 7. Global Schema.org Structured Data (JSON-LD)
    const jsonLdContent = await page.locator('script[type="application/ld+json"]:not(#route-ld-json)').textContent();
    expect(jsonLdContent).not.toBeNull();
    const parsedLd = JSON.parse(jsonLdContent!);
    expect(parsedLd['@context']).toBe('https://schema.org');
    expect(parsedLd['@graph']).toBeDefined();
    expect(parsedLd['@graph'].length).toBeGreaterThanOrEqual(3);

    const siteSchema = parsedLd['@graph'].find((g: any) => g['@type'] === 'WebSite');
    expect(siteSchema.name).toBe('PaperForge');

    const appSchema = parsedLd['@graph'].find((g: any) => g['@type'] === 'SoftwareApplication');
    expect(appSchema.applicationCategory).toBe('UtilitiesApplication');
    expect(appSchema.featureList.length).toBeGreaterThan(5);
  });

  // --------------------------------------------------------------------------
  // 2. TECHNICAL SEO ASSETS: SITEMAP, ROBOTS, IMAGES & MANIFEST
  // --------------------------------------------------------------------------
  test('Technical SEO assets are valid, accessible, and return HTTP 200', async ({ page }) => {
    // 1. robots.txt
    const robotsRes = await page.request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain('Allow: /');
    expect(robotsText).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);

    // 2. sitemap.xml
    const sitemapRes = await page.request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemapText).toContain('<loc>https://paper-toolkit.vercel.app/</loc>');
    expect(sitemapText).toContain('<loc>https://paper-toolkit.vercel.app/compress-pdf</loc>');
    expect(sitemapText).toContain('<loc>https://paper-toolkit.vercel.app/merge-pdf</loc>');
    expect(sitemapText).toContain('<loc>https://paper-toolkit.vercel.app/pdf-to-word</loc>');
    expect(sitemapText).toContain('<lastmod>');
    expect(sitemapText).not.toContain('<priority>');
    expect(sitemapText).not.toContain('<changefreq>');

    // 3. og-image.png (1200x630)
    const ogImgRes = await page.request.get('/og-image.png');
    expect(ogImgRes.status()).toBe(200);
    expect(ogImgRes.headers()['content-type']).toContain('image/png');
    expect((await ogImgRes.body()).length).toBeGreaterThan(20000);

    // 4. apple-touch-icon.png
    const appleIconRes = await page.request.get('/apple-touch-icon.png');
    expect(appleIconRes.status()).toBe(200);
    expect(appleIconRes.headers()['content-type']).toContain('image/png');

    // 5. PWA icons
    const icon192Res = await page.request.get('/icon-192.png');
    expect(icon192Res.status()).toBe(200);
    const icon512Res = await page.request.get('/icon-512.png');
    expect(icon512Res.status()).toBe(200);

    // 6. manifest.webmanifest
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('PaperForge — Client-Side PDF Toolkit');
    expect(manifest.theme_color).toBe('#007AFF');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
  });

  // --------------------------------------------------------------------------
  // 3. DYNAMIC ROUTE SEO UPDATES ON NAVIGATION
  // --------------------------------------------------------------------------
  test('Dynamic route navigation updates canonical, OG, Twitter, and JSON-LD schema', async ({ page }) => {
    // Navigate to /compress-pdf
    await page.goto('/compress-pdf');

    // 1. Title & Canonical
    await expect(page).toHaveTitle('Compress PDF — PaperForge');
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE_URL}/compress-pdf`);

    // 2. Open Graph & Twitter
    expect(await page.locator('meta[property="og:url"]').getAttribute('content')).toBe(`${SITE_URL}/compress-pdf`);
    expect(await page.locator('meta[property="og:title"]').getAttribute('content')).toBe('Compress PDF — PaperForge');
    expect(await page.locator('meta[name="twitter:title"]').getAttribute('content')).toBe('Compress PDF — PaperForge');

    // 3. Per-Route JSON-LD Structured Data
    const routeLd = await page.locator('#route-ld-json').textContent();
    expect(routeLd).not.toBeNull();
    const parsedRouteLd = JSON.parse(routeLd!);
    expect(parsedRouteLd['@context']).toBe('https://schema.org');
    
    // Check BreadcrumbList
    const breadcrumbs = parsedRouteLd['@graph'].find((g: any) => g['@type'] === 'BreadcrumbList');
    expect(breadcrumbs).toBeDefined();
    expect(breadcrumbs.itemListElement.length).toBe(3);
    expect(breadcrumbs.itemListElement[0].name).toBe('Home');
    expect(breadcrumbs.itemListElement[1].name).toBe('Optimize');
    expect(breadcrumbs.itemListElement[2].name).toBe('Compress PDF');

    // Check HowTo schema
    const howTo = parsedRouteLd['@graph'].find((g: any) => g['@type'] === 'HowTo');
    expect(howTo).toBeDefined();
    expect(howTo.step.length).toBeGreaterThanOrEqual(3);

    // Check FAQPage schema
    const faq = parsedRouteLd['@graph'].find((g: any) => g['@type'] === 'FAQPage');
    expect(faq).toBeDefined();
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(3);

    // 4. On-Page Accessible SEO Accordion
    const seoSection = page.locator('section[aria-label="About this tool and FAQs"]');
    await expect(seoSection).toBeVisible();
    await expect(seoSection.getByText(/About Compress PDF & Frequently Asked Questions/i)).toBeVisible();

    // Open disclosure to verify semantic headings
    await seoSection.locator('summary').click();
    await expect(seoSection.getByRole('heading', { level: 2, name: /How to/i })).toBeVisible();
    await expect(seoSection.getByRole('heading', { level: 2, name: /Frequently Asked Questions/i })).toBeVisible();
  });

  // --------------------------------------------------------------------------
  // 4. MULTI-ROUTE AUDIT ACROSS VARIOUS CATEGORIES
  // --------------------------------------------------------------------------
  test('Verify metadata integrity across multiple diverse tool categories', async ({ page }) => {
    const testRoutes = ['/merge-pdf', '/pdf-to-word', '/protect-pdf', '/excel-to-pdf'];

    for (const route of testRoutes) {
      await page.goto(route);
      const expectedSeo = SEO_DATA[route];

      // Title
      await expect(page).toHaveTitle(expectedSeo.title);

      // Canonical
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toBe(expectedSeo.canonical);

      // Route JSON-LD
      const routeLd = await page.locator('#route-ld-json').textContent();
      const parsed = JSON.parse(routeLd!);
      const breadcrumb = parsed['@graph'].find((g: any) => g['@type'] === 'BreadcrumbList');
      expect(breadcrumb.itemListElement[1].name).toBe(expectedSeo.category);
    }
  });

});

