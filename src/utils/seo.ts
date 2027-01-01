import { SEO_DATA, SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, RouteSEOInfo } from '../data/seoData';

/**
 * Updates head meta tags, canonical link, Open Graph, Twitter cards,
 * and JSON-LD structured data dynamically on route changes.
 */
export function updateRouteSEO(pathname: string): RouteSEOInfo {
  const seo: RouteSEOInfo = SEO_DATA[pathname] || {
    title: 'Page Not Found (404) — Clinch',
    description: 'The requested PDF tool or page could not be found.',
    keywords: ['404', 'not found', 'pdf tools'],
    canonical: `${SITE_URL}${pathname}`,
    category: 'General',
    noindex: true,
  };

  // 1. Title
  document.title = seo.title;

  // 2. Helper to set or create meta tag
  const setMeta = (attrName: string, attrVal: string, content: string) => {
    let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // 3. Primary Meta Tags
  setMeta('name', 'robots', seo.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMeta('name', 'description', seo.description);
  setMeta('name', 'title', seo.title);
  setMeta('name', 'keywords', seo.keywords.join(', '));

  // 4. Canonical Link
  let canonicalEl = document.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', seo.canonical);

  // 5. Open Graph / Facebook / LinkedIn
  setMeta('property', 'og:title', seo.title);
  setMeta('property', 'og:description', seo.description);
  setMeta('property', 'og:url', seo.canonical);
  setMeta('property', 'og:site_name', SITE_NAME);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:image', DEFAULT_OG_IMAGE);
  setMeta('property', 'og:image:alt', seo.title);

  // 6. Twitter / X Card
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', seo.title);
  setMeta('name', 'twitter:description', seo.description);
  setMeta('name', 'twitter:url', seo.canonical);
  setMeta('name', 'twitter:image', DEFAULT_OG_IMAGE);
  setMeta('name', 'twitter:image:alt', seo.title);

  // 7. Dynamic JSON-LD Structured Data for this Route
  let ldJsonScript = document.getElementById('route-ld-json') as HTMLScriptElement | null;
  if (!ldJsonScript) {
    ldJsonScript = document.createElement('script');
    ldJsonScript.id = 'route-ld-json';
    ldJsonScript.type = 'application/ld+json';
    document.head.appendChild(ldJsonScript);
  }

  const graphItems: any[] = [];

  // BreadcrumbList
  if (pathname !== '/') {
    graphItems.push({
      '@type': 'BreadcrumbList',
      'itemListElement': [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': `${SITE_URL}/`,
        },
        {
          '@type': 'ListItem',
          'position': 2,
          'name': seo.category,
          'item': `${SITE_URL}/#${seo.category.toLowerCase()}`,
        },
        {
          '@type': 'ListItem',
          'position': 3,
          'name': seo.title.split(' — ')[0],
          'item': seo.canonical,
        },
      ],
    });
  }

  // WebApplication schema on Home and per-tool pages
  if (pathname !== '/privacy' && pathname !== '/terms' && pathname !== '/licenses') {
    graphItems.push({
      '@type': 'WebApplication',
      '@id': `${seo.canonical}#software`,
      'name': pathname === '/' ? SITE_NAME : `${seo.title.split(' — ')[0]} — ${SITE_NAME}`,
      'url': seo.canonical,
      'image': DEFAULT_OG_IMAGE,
      'applicationCategory': 'UtilitiesApplication',
      'operatingSystem': 'Any',
      'browserRequirements': 'Requires JavaScript and modern WebAssembly support.',
      'isAccessibleForFree': true,
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'USD',
      },
      'description': seo.description,
    });
  }

  // HowTo Schema
  if (seo.howToSteps && seo.howToSteps.length > 0) {
    graphItems.push({
      '@type': 'HowTo',
      'name': seo.howToTitle || `How to use ${seo.title.split(' — ')[0]}`,
      'description': seo.description,
      'step': seo.howToSteps.map((step, idx) => ({
        '@type': 'HowToStep',
        'position': idx + 1,
        'name': step.name,
        'text': step.text,
      })),
    });
  }

  // FAQPage Schema
  if (seo.faqs && seo.faqs.length > 0) {
    graphItems.push({
      '@type': 'FAQPage',
      '@id': `${seo.canonical}#faq`,
      'mainEntity': seo.faqs.map(faq => ({
        '@type': 'Question',
        'name': faq.question,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': faq.answer,
        },
      })),
    });
  }

  if (graphItems.length > 0) {
    ldJsonScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graphItems,
    });
  } else {
    ldJsonScript.textContent = '';
  }

  return seo;
}
