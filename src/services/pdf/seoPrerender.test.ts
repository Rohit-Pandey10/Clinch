import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SEO_DATA } from '../../data/seoData';

describe('SEO Prerendering and Clean Sitemap Generation', () => {
  const distDir = path.resolve(process.cwd(), 'dist');
  const today = new Date().toISOString().split('T')[0];
  const hasDist = fs.existsSync(distDir);

  it.skipIf(!hasDist)('verifies that each route in SEO_DATA is prerendered with custom meta tags', () => {
    for (const [routePath, seo] of Object.entries(SEO_DATA)) {
      const htmlPath = routePath === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, routePath.replace(/^\//, ''), 'index.html');

      expect(fs.existsSync(htmlPath), `Prerendered HTML missing for ${routePath} at ${htmlPath}`).toBe(true);

      const html = fs.readFileSync(htmlPath, 'utf-8');
      const escapedTitle = seo.title.replace(/&/g, '&amp;');
      expect(html).toContain(`<title>${escapedTitle}</title>`);
      expect(html).toContain(`href="${seo.canonical}"`);
      expect(html).toContain(`property="og:title" content="${escapedTitle}"`);
      expect(html).toContain(`name="twitter:title" content="${escapedTitle}"`);
      expect(html).toContain('id="route-ld-json"');
    }
  });

  it.skipIf(!hasDist)('verifies sitemap.xml uses real build date and drops changefreq/priority', () => {
    const sitemapPath = path.join(distDir, 'sitemap.xml');
    expect(fs.existsSync(sitemapPath)).toBe(true);

    const xml = fs.readFileSync(sitemapPath, 'utf-8');

    // Real build date check
    expect(xml).toContain(`<lastmod>${today}</lastmod>`);

    // Drops changefreq and priority
    expect(xml).not.toContain('<changefreq>');
    expect(xml).not.toContain('</changefreq>');
    expect(xml).not.toContain('<priority>');
    expect(xml).not.toContain('</priority>');

    // Contains all route URLs
    for (const seo of Object.values(SEO_DATA)) {
      expect(xml).toContain(`<loc>${seo.canonical}</loc>`);
    }
  });
});
