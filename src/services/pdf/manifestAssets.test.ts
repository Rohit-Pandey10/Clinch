import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('PWA Manifest, Icons, and Asset Verification', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const distDir = path.resolve(process.cwd(), 'dist');

  const requiredIcons = [
    { file: 'favicon.svg', minBytes: 100 },
    { file: 'apple-touch-icon.png', minBytes: 5_000 },
    { file: 'icon-192.png', minBytes: 5_000 },
    { file: 'icon-512.png', minBytes: 15_000 },
    { file: 'icon-maskable.png', minBytes: 15_000 },
    { file: 'manifest.webmanifest', minBytes: 100 },
  ];

  it('verifies all manifest and icon files exist in public/ with non-zero sizes', () => {
    for (const { file, minBytes } of requiredIcons) {
      const filePath = path.join(publicDir, file);
      expect(fs.existsSync(filePath), `Missing ${file} in public/`).toBe(true);
      const stat = fs.statSync(filePath);
      expect(stat.size, `${file} is too small (${stat.size} bytes)`).toBeGreaterThan(minBytes);
    }
  });

  it('verifies all manifest and icon files exist in dist/ after build (zero 404s)', () => {
    if (!fs.existsSync(distDir)) {
      return;
    }
    for (const { file, minBytes } of requiredIcons) {
      const filePath = path.join(distDir, file);
      expect(fs.existsSync(filePath), `Missing ${file} in dist/`).toBe(true);
      const stat = fs.statSync(filePath);
      expect(stat.size, `${file} is too small (${stat.size} bytes)`).toBeGreaterThan(minBytes);
    }
  });

  it('validates manifest.webmanifest structure and icon declarations', () => {
    const manifestPath = path.join(publicDir, 'manifest.webmanifest');
    const content = fs.readFileSync(manifestPath, 'utf-8');
    const manifest = JSON.parse(content);

    expect(manifest.name).toBe('PaperForge — Client-Side PDF Toolkit');
    expect(manifest.short_name).toBe('PaperForge');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');

    const icons = manifest.icons as Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    expect(Array.isArray(icons)).toBe(true);

    const has192 = icons.some(i => i.src === '/icon-192.png' && i.sizes === '192x192');
    const has512 = icons.some(i => i.src === '/icon-512.png' && i.sizes === '512x512');
    const hasMaskable = icons.some(i => i.src === '/icon-maskable.png' && i.purpose === 'maskable');
    const hasSvg = icons.some(i => i.src === '/favicon.svg');

    expect(has192, 'Missing 192x192 icon in manifest').toBe(true);
    expect(has512, 'Missing 512x512 icon in manifest').toBe(true);
    expect(hasMaskable, 'Missing maskable icon in manifest').toBe(true);
    expect(hasSvg, 'Missing SVG icon in manifest').toBe(true);
  });
});

