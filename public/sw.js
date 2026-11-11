const CACHE_NAME = 'paperforge-app-v4';

const PRECACHE_ASSETS = [
  '/index.html',
  '/favicon.svg',
  '/favicon-32x32.png',
  '/favicon.ico',
  '/manifest.webmanifest',
  '/pdf.worker.min.mjs',
  '/fonts/LiberationSans-Regular.ttf',
  '/fonts/LiberationSans-Bold.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch(() => {});
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Web Share Target: Intercept POST /share-target on Android installed PWA
  // Safely stash shared files into CacheStorage locally without sending to any server
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const files = formData.getAll('files');
          const cache = await caches.open('paperforge-share-target');
          const keys = await cache.keys();
          for (const key of keys) {
            await cache.delete(key);
          }
          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (file && (file instanceof File || file instanceof Blob)) {
              const name = (file instanceof File && file.name) ? file.name : `shared_file_${i}`;
              const type = file.type || 'application/octet-stream';
              const headers = new Headers({
                'content-type': type,
                'x-file-name': encodeURIComponent(name),
              });
              await cache.put(`/shared-file-${i}`, new Response(file, { headers }));
            }
          }
        } catch (err) {
          // Ignore parse failure and proceed
        }
        return Response.redirect('/share-target', 303);
      })()
    );
    return;
  }

  // PRIVACY: Never intercept non-GET requests or user blob/data URIs
  if (event.request.method !== 'GET') return;
  if (url.protocol === 'blob:' || url.protocol === 'data:') return;

  // Same-origin assets only
  if (url.origin !== self.location.origin) return;

  // Never cache or intercept the service worker itself
  if (url.pathname === '/sw.js') {
    return;
  }

  // 1. Navigation requests & index.html: NETWORK-FIRST strategy
  // Ensures updates are picked up immediately on deploy while keeping offline capability
  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Offline fallback
          return caches.match('/index.html');
        })
    );
    return;
  }

  // 2. Hashed and static assets: CACHE-FIRST strategy with Content-Type safety check
  // Cache only immutable hashed assets in /assets/ or known static assets
  const isHashedAsset = url.pathname.startsWith('/assets/');
  const isStaticAsset = (
    url.pathname.startsWith('/fonts/') ||
    url.pathname.startsWith('/tesseract/') ||
    url.pathname.endsWith('.wasm') ||
    url.pathname.endsWith('.mjs') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.ttf') ||
    url.pathname.endsWith('.webmanifest')
  );

  if (isHashedAsset || isStaticAsset) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200) {
            return networkResponse;
          }

          const contentType = networkResponse.headers.get('content-type') || '';
          
          // Safety guard: Never cache HTML when a JavaScript chunk was requested
          // (prevents caching 404 fallback HTML as JS chunks)
          if (url.pathname.endsWith('.js') && !contentType.includes('javascript')) {
            return networkResponse;
          }

          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return networkResponse;
        });
      })
    );
    return;
  }
});
