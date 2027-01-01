import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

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

  // 1. Load brand and tool registries directly
  const { APP_NAME, APP_URL, DEFAULT_OG_IMAGE } = await import('../src/config/brand.ts');
  const { TOOLS } = await import('../src/data/tools.ts');

  const SITE_URL = APP_URL;
  const SITE_NAME = APP_NAME;

  function mapCategory(category) {
    switch (category) {
      case 'organize':
        return 'Organize';
      case 'convert':
        return 'Convert';
      case 'edit':
        return 'Edit';
      case 'optimize-secure':
        return 'Optimize';
      case 'images':
        return 'Images';
      default:
        return 'General';
    }
  }

  const HOME_SEO = {
    title: 'Free PDF Tools Online, Private and Offline | Clinch',
    description: 'Merge, split, compress and edit PDFs in your browser with Clinch. Free tools for documents, images and video, with no file uploads.',
    keywords: [
      'pdf tools',
      'free pdf editor',
      'compress pdf',
      'merge pdf',
      'split pdf',
      'pdf to word',
      'word to pdf',
      'excel to pdf',
      'pptx to pdf',
      'ocr pdf',
      'protect pdf',
      'image converter',
      'resize image',
      'compress image',
      'png to jpg',
      'jpg to webp',
      'avif to jpg',
      'strip exif',
      'heic to jpg',
      'pages to pdf',
      'keynote to pdf',
      'tiff to jpg',
      'icns to png',
      'video converter',
      'mov to mp4',
      'mp4 to gif',
      'mp4 to mp3',
      'offline file converter',
      'zero upload converter',
      'client-side wasm'
    ],
    canonical: `${APP_URL}/`,
    category: 'General',
    howToTitle: 'How to Convert and Edit Files Locally with Clinch',
    howToSteps: [
      { name: 'Pick a Tool', text: 'Select any PDF, Office, Image, Mac File, or Video tool from the top bar or press Cmd/Ctrl+K.' },
      { name: 'Drop Your File', text: 'Drop your document, photo, or video clip directly into the browser window — nothing is uploaded.' },
      { name: 'Process Locally & Download', text: 'Clinch runs WebAssembly and Web Workers inside your local RAM with generous desktop limits. Download immediately.' }
    ],
    faqs: [
      {
        question: 'Are my files uploaded to any cloud server?',
        answer: 'Never. Clinch processes PDF, Office, image, Mac, and video files exclusively inside your browser using WebAssembly and Web Workers with zero uploads.'
      },
      {
        question: 'Is Clinch completely free to use?',
        answer: 'Yes, 100% free and MIT open source — no accounts, no subscriptions, no watermarks, and no daily quotas.'
      },
      {
        question: 'What file types does Clinch support?',
        answer: 'PDF, DOCX, XLSX/XLS/CSV, PPTX, JPG, JPEG, PNG, WebP, AVIF, BMP, ICO, SVG, HEIC, HEIF, TIFF, Pages, Numbers, Keynote, ICNS, MP4, MOV, WebM, MKV, AVI, GIF, MP3, M4A, and WAV.'
      },
      {
        question: 'Can Clinch work offline?',
        answer: 'Yes. Clinch registers a Service Worker as an offline-first PWA. Once loaded, core tools continue to work with Wi-Fi off.'
      }
    ]
  };

  const INFO_SEO = {
    '/all-tools': {
      title: 'All PDF and File Tools — Clinch',
      description: 'Browse Clinch PDF, document, image and video tools. Process files privately in your browser without uploading them.',
      keywords: ['all pdf tools', 'clinch tools', 'pdf toolkit directory'],
      canonical: `${APP_URL}/all-tools`,
      category: 'General',
    },
    '/recent': {
      title: 'Recent Operations — Clinch',
      description: 'View your recent PDF, image, Mac, and video processing history stored securely on this device only.',
      keywords: ['recent file operations', 'clinch history'],
      canonical: `${APP_URL}/recent`,
      category: 'General',
      noindex: true,
    },
    '/settings': {
      title: 'Settings and Appearance — Clinch',
      description: 'Customize theme appearance, manage local storage, and view privacy guarantees.',
      keywords: ['clinch settings', 'theme mode'],
      canonical: `${APP_URL}/settings`,
      category: 'General',
      noindex: true,
    },
    '/privacy': {
      title: 'Privacy Policy & Zero-Upload Guarantee — Clinch',
      description: 'Learn how Clinch protects your confidential documents with 100% in-browser processing, local WebAssembly execution, and zero cloud server uploads.',
      keywords: [
        'clinch privacy policy',
        'zero upload pdf',
        'client side privacy',
        'local document processing',
        'confidential pdf tools',
        'offline pdf security'
      ],
      canonical: `${APP_URL}/privacy`,
      category: 'General',
      faqs: [
        {
          question: 'Does Clinch transmit any document data over the network?',
          answer: 'No. All document operations execute strictly within local browser RAM. Zero bytes of your files or passwords ever leave your machine.'
        },
        {
          question: 'How can I verify that my files are processed locally?',
          answer: 'You can disconnect Wi-Fi or turn on Airplane mode; Clinch continues to work completely offline.'
        }
      ]
    },
    '/terms': {
      title: 'Terms of Service & MIT Open Source — Clinch',
      description: 'Read the Clinch terms of service. Free, open-source software licensed under MIT with local document processing and zero cloud server file storage.',
      keywords: [
        'clinch terms of service',
        'mit license pdf',
        'open source pdf tools',
        'free pdf software terms'
      ],
      canonical: `${APP_URL}/terms`,
      category: 'General'
    },
    '/licenses': {
      title: 'Open Source Software Licenses & Credits — Clinch',
      description: 'Review open-source licenses and software credits powering Clinch. Built with pdf-lib, PDF.js, qpdf WASM, Tesseract.js, and browser Web Standards.',
      keywords: [
        'clinch open source licenses',
        'pdf-lib license',
        'pdf.js license',
        'qpdf license',
        'tesseract license'
      ],
      canonical: `${APP_URL}/licenses`,
      category: 'General'
    }
  };

  const SEO_DATA = {
    '/': HOME_SEO,
    ...Object.fromEntries(
      TOOLS.map((tool) => [
        tool.path,
        {
          title: tool.seo?.title || `${tool.name} — ${APP_NAME}`,
          description: tool.seo?.description || tool.description,
          keywords: tool.seo?.keywords || [tool.name.toLowerCase(), 'pdf tool'],
          canonical: `${APP_URL}${tool.path}`,
          category: mapCategory(tool.category),
          howToTitle: tool.seo?.howToTitle,
          howToSteps: tool.seo?.howToSteps,
          faqs: tool.seo?.faqs,
        },
      ])
    ),
    ...INFO_SEO,
  };

  const toolByPath = new Map(TOOLS.map((tool) => [tool.path, tool]));

  // Provide readable HTML before the client application starts. The content
  // mirrors the tool headings, guidance and FAQs shown by the application.
  function renderSearchContent(routePath, seo) {
    const tool = toolByPath.get(routePath);
    const link = (item) => `<li><a href="${escapeAttr(item.path)}">${escapeAttr(item.name)}</a></li>`;
    if (routePath === '/' || routePath === '/all-tools') {
      return `<main><h1>${routePath === '/' ? 'Document &amp; image tools. Runs locally.' : 'All PDF tools'}</h1>
        <p>Explore Clinch tools for PDFs, documents, images and video. Files are processed in your browser.</p>
        <nav aria-label="File tools"><ul>${TOOLS.map(link).join('')}</ul></nav></main>`;
    }
    if (!tool) {
      return `<main><h1>${escapeAttr(seo.title)}</h1><p>${escapeAttr(seo.description)}</p><a href="/">Clinch home</a></main>`;
    }
    const faqs = (tool.seo?.faqs || []).map((faq) =>
      `<details><summary>${escapeAttr(faq.question)}</summary><p>${escapeAttr(faq.answer)}</p></details>`
    ).join('');
    const related = TOOLS.filter((item) => item.category === tool.category && item.path !== routePath);
    return `<main><a href="/">Clinch home</a><h1>${escapeAttr(tool.name)}</h1>
      <p>${escapeAttr(tool.description)}</p>
      ${tool.guidanceParagraph ? `<section><h2>Good to know</h2><p>${escapeAttr(tool.guidanceParagraph)}</p></section>` : ''}
      ${faqs ? `<section><h2>Frequently asked questions</h2>${faqs}</section>` : ''}
      ${related.length ? `<nav aria-label="Related tools"><h2>Related tools</h2><ul>${related.map(link).join('')}</ul></nav>` : ''}</main>`;
  }

  const baseHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');

  // 2. Prerender routes into dist/<route>/index.html
  console.log(`Prerendering ${Object.keys(SEO_DATA).length} routes...`);

  for (const [routePath, seo] of Object.entries(SEO_DATA)) {
    let html = baseHtml;

    html = html.replace('<div id="root"></div>', `<div id="root">${renderSearchContent(routePath, seo)}</div>`);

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

    // Update robots meta for thin utility routes
    if (seo.noindex) {
      html = html.replace(/<meta name="robots" content=".*?" \/>/s, `<meta name="robots" content="noindex, follow" />`);
    }

    // Update canonical link
    html = html.replace(/<link rel="canonical" href=".*?" \/>/s, `<link rel="canonical" href="${seo.canonical}" />`);

    // Update Open Graph tags
    html = html.replace(/<meta property="og:site_name" content=".*?" \/>/s, `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}" />`);
    html = html.replace(/<meta property="og:title" content=".*?" \/>/s, `<meta property="og:title" content="${escapeAttr(seo.title)}" />`);
    html = html.replace(/<meta property="og:description" content=".*?" \/>/s, `<meta property="og:description" content="${escapeAttr(seo.description)}" />`);
    html = html.replace(/<meta property="og:url" content=".*?" \/>/s, `<meta property="og:url" content="${seo.canonical}" />`);
    html = html.replace(/<meta property="og:image" content=".*?" \/>/s, `<meta property="og:image" content="${DEFAULT_OG_IMAGE}" />`);

    // Update Twitter tags
    html = html.replace(/<meta name="twitter:title" content=".*?" \/>/s, `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`);
    html = html.replace(/<meta name="twitter:description" content=".*?" \/>/s, `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`);
    html = html.replace(/<meta name="twitter:url" content=".*?" \/>/s, `<meta name="twitter:url" content="${seo.canonical}" />`);
    html = html.replace(/<meta name="twitter:image" content=".*?" \/>/s, `<meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />`);

    // Inject route-specific structured data
    const toolPureName = seo.title.replace(' — Clinch', '').replace('Clinch — ', '');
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
            '@id': `${SITE_URL}/#website`,
            'name': SITE_NAME,
            'url': `${SITE_URL}/`
          }
        },
        ...(routePath !== '/' ? [{
          '@type': 'BreadcrumbList',
          'itemListElement': [
            { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': `${SITE_URL}/` },
            ...(seo.category !== 'General' ? [{ '@type': 'ListItem', 'position': 2, 'name': seo.category, 'item': `${SITE_URL}/#${seo.category.toLowerCase()}` }] : []),
            { '@type': 'ListItem', 'position': seo.category !== 'General' ? 3 : 2, 'name': toolPureName, 'item': seo.canonical }
          ]
        }] : []),
        {
          '@type': 'WebApplication',
          '@id': `${seo.canonical}#software`,
          'name': toolPureName,
          'description': seo.description,
          'url': seo.canonical,
          'image': DEFAULT_OG_IMAGE,
          'applicationCategory': 'UtilitiesApplication',
          'operatingSystem': 'Any',
          'browserRequirements': 'Requires JavaScript and modern WebAssembly support.',
          'isAccessibleForFree': true,
          'offers': {
            '@type': 'Offer',
            'price': '0',
            'priceCurrency': 'USD'
          }
        },
        ...(seo.howToSteps && seo.howToSteps.length > 0 ? [{
          '@type': 'HowTo',
          'name': seo.howToTitle || `How to use ${toolPureName}`,
          'description': seo.description,
          'step': seo.howToSteps.map((step, idx) => ({
            '@type': 'HowToStep',
            'position': idx + 1,
            'name': step.name,
            'text': step.text
          }))
        }] : []),
        ...(seo.faqs && seo.faqs.length > 0 ? [{
          '@type': 'FAQPage',
          '@id': `${seo.canonical}#faq`,
          'mainEntity': seo.faqs.map(faq => ({
            '@type': 'Question',
            'name': faq.question,
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': faq.answer
            }
          }))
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

  // 3. Generate clean sitemap.xml with NO invented lastmod, changefreq, or priority
  console.log('Generating sitemap.xml...');

  const sitemapUrls = Object.values(SEO_DATA)
    .filter((seo) => !seo.noindex)
    .map((seo) => {
      return `  <url>\n    <loc>${seo.canonical}</loc>\n  </url>`;
    }).join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`;

  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');
  console.log('✓ Successfully generated dist/sitemap.xml');

  // 4. Update Safety: Versioned worker & Service Worker Build Hash Injection
  const pdfjsPkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'node_modules/pdfjs-dist/package.json'), 'utf-8'));
  const pdfjsVersion = pdfjsPkg.version;
  const versionedWorkerName = `pdf.worker-${pdfjsVersion}.mjs`;
  const srcWorker = path.join(ROOT_DIR, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs');

  console.log(`Ensuring versioned PDF.js worker ${versionedWorkerName} is present...`);
  if (fs.existsSync(srcWorker)) {
    fs.copyFileSync(srcWorker, path.join(DIST_DIR, versionedWorkerName));
    console.log(`✓ Copied ${versionedWorkerName} to dist/`);
  }

  // Inject dynamic build hash into service worker
  const buildHash = 'v' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  console.log(`Injecting build hash ${buildHash} into service worker CACHE_NAME...`);

  const swDistPath = path.join(DIST_DIR, 'sw.js');
  if (fs.existsSync(swDistPath)) {
    let swContent = fs.readFileSync(swDistPath, 'utf-8');
    // Replace CACHE_NAME
    swContent = swContent.replace(/const CACHE_NAME = ['"].*?['"];/, `const CACHE_NAME = 'clinch-app-${buildHash}';`);

    // Ensure PRECACHE_ASSETS contains the versioned worker
    if (!swContent.includes(versionedWorkerName)) {
      swContent = swContent.replace(
        "'/pdf.worker.min.mjs',",
        `'/pdf.worker.min.mjs',\n  '/${versionedWorkerName}',`
      );
    }
    fs.writeFileSync(swDistPath, swContent, 'utf-8');
    console.log(`✓ Injected CACHE_NAME = 'clinch-app-${buildHash}' into dist/sw.js`);
  }

  console.log('--- Post-Build SEO & Update Safety Completed Successfully ---');
}

run().catch((err) => {
  console.error('Post-build error:', err);
  process.exit(1);
});
