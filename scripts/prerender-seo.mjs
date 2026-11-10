import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function run() {
  console.log('--- Starting Post-Build SEO Prerendering & SW Hash Injection ---');

  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`dist directory does not exist at ${DIST_DIR}. Run vite build first.`);
  }

  // 1. Load SEO data from src/data/seoData.ts
  const { SEO_DATA, SITE_URL } = await import('../src/data/seoData.ts');
  const baseHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');

  // 2. Prerender routes into dist/<route>/index.html
  console.log(`Prerendering ${Object.keys(SEO_DATA).length} routes...`);

  for (const [routePath, seo] of Object.entries(SEO_DATA)) {
    let html = baseHtml;

    // Update <title>
    html = html.replace(/<title>.*?<\/title>/s, `<title>${escapeAttr(seo.title)}</title>`);

    // Update meta title
    html = html.replace(/<meta name="title" content=".*?" \/>/s, `<meta name="title" content="${escapeAttr(seo.title)}" />`);

    // Update meta description
    html = html.replace(/<meta name="description" content=".*?" \/>/s, `<meta name="description" content="${escapeAttr(seo.description)}" />`);

    // Update meta keywords
    if (seo.keywords && seo.keywords.length > 0) {
      html = html.replace(/<meta name="keywords" content=".*?" \/>/s, `<meta name="keywords" content="${escapeAttr(seo.keywords.join(', '))}" />`);
    }

    // Update canonical link
    html = html.replace(/<link rel="canonical" href=".*?" \/>/s, `<link rel="canonical" href="${seo.canonical}" />`);

    // Update Open Graph tags
    html = html.replace(/<meta property="og:title" content=".*?" \/>/s, `<meta property="og:title" content="${escapeAttr(seo.title)}" />`);
    html = html.replace(/<meta property="og:description" content=".*?" \/>/s, `<meta property="og:description" content="${escapeAttr(seo.description)}" />`);
    html = html.replace(/<meta property="og:url" content=".*?" \/>/s, `<meta property="og:url" content="${seo.canonical}" />`);

    // Update Twitter tags
    html = html.replace(/<meta name="twitter:title" content=".*?" \/>/s, `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`);
    html = html.replace(/<meta name="twitter:description" content=".*?" \/>/s, `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`);
    html = html.replace(/<meta name="twitter:url" content=".*?" \/>/s, `<meta name="twitter:url" content="${seo.canonical}" />`);

    // Inject route-specific structured data
    const routeStructuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${seo.canonical}#webpage`,
          'url': seo.canonical,
          'name': seo.title,
          'description': seo.description,
          'isPartOf': {
            '@type': 'WebSite',
            '@id': `${SITE_URL}#website`,
            'name': 'PaperForge',
            'url': SITE_URL
          }
        },
        ...(routePath !== '/' ? [{
          '@type': 'SoftwareApplication',
          '@id': `${seo.canonical}#software`,
          'name': seo.title.replace(' — PaperForge', ''),
          'description': seo.description,
          'url': seo.canonical,
          'applicationCategory': 'UtilitiesApplication',
          'operatingSystem': 'All',
          'browserRequirements': 'Requires JavaScript and WebAssembly support.',
          'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD'
          }
        }] : [])
      ]
    };

    const routeJsonLdScript = `\n    <!-- Route Specific JSON-LD -->\n    <script id="route-ld-json" type="application/ld+json">\n${JSON.stringify(routeStructuredData, null, 2)}\n    </script>\n  </head>`;
    html = html.replace('</head>', routeJsonLdScript);

    if (routePath === '/') {
      fs.writeFileSync(path.join(DIST_DIR, 'index.html'), html, 'utf-8');
    } else {
      const cleanRoute = routePath.replace(/^\//, '');
      const targetDir = path.join(DIST_DIR, cleanRoute);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
      fs.writeFileSync(path.join(DIST_DIR, `${cleanRoute}.html`), html, 'utf-8');
    }
  }

  console.log('✓ Successfully prerendered all routes with dedicated titles, meta tags, and JSON-LD.');

  // 3. Generate clean sitemap.xml with real build date and NO changefreq/priority
  const today = new Date().toISOString().split('T')[0];
  console.log(`Generating sitemap.xml with real build date ${today} (dropping changefreq and priority)...`);

  const sitemapUrls = Object.values(SEO_DATA).map((seo) => {
    return `  <url>\n    <loc>${seo.canonical}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`;
  }).join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`;

  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');
  console.log('✓ Successfully generated dist/sitemap.xml and public/sitemap.xml');

  // 4. Update Safety: Versioned worker & Service Worker Build Hash Injection
  const pdfjsPkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'node_modules/pdfjs-dist/package.json'), 'utf-8'));
  const pdfjsVersion = pdfjsPkg.version;
  const versionedWorkerName = `pdf.worker-${pdfjsVersion}.mjs`;
  const srcWorker = path.join(ROOT_DIR, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs');

  console.log(`Ensuring versioned PDF.js worker ${versionedWorkerName} is present...`);
  if (fs.existsSync(srcWorker)) {
    fs.copyFileSync(srcWorker, path.join(PUBLIC_DIR, versionedWorkerName));
    fs.copyFileSync(srcWorker, path.join(DIST_DIR, versionedWorkerName));
    console.log(`✓ Copied ${versionedWorkerName} to public/ and dist/`);
  }

  // Inject dynamic build hash into service worker
  const buildHash = 'v' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  console.log(`Injecting build hash ${buildHash} into service worker CACHE_NAME...`);

  const swDistPath = path.join(DIST_DIR, 'sw.js');
  if (fs.existsSync(swDistPath)) {
    let swContent = fs.readFileSync(swDistPath, 'utf-8');
    // Replace CACHE_NAME
    swContent = swContent.replace(/const CACHE_NAME = ['"].*?['"];/, `const CACHE_NAME = 'paperforge-app-${buildHash}';`);

    // Ensure PRECACHE_ASSETS contains the versioned worker
    if (!swContent.includes(versionedWorkerName)) {
      swContent = swContent.replace(
        "'/pdf.worker.min.mjs',",
        `'/pdf.worker.min.mjs',\n  '/${versionedWorkerName}',`
      );
    }
    fs.writeFileSync(swDistPath, swContent, 'utf-8');
    console.log(`✓ Injected CACHE_NAME = 'paperforge-app-${buildHash}' into dist/sw.js`);
  }

  console.log('--- Post-Build SEO & Update Safety Completed Successfully ---');
}

run().catch((err) => {
  console.error('Post-build error:', err);
  process.exit(1);
});
