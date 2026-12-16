// ============================================================
// DOMPETKU — Service Worker
// Provides offline support via cache-first strategy
// ============================================================

const CACHE_NAME = 'dompetku-v2.0';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './assets/css/style.css',
  './assets/js/translations.js',
  './assets/js/storage.js',
  './assets/js/api.js',
  './assets/js/ocr.js',
  './assets/js/ui.js',
  './assets/js/app.js',
];

// Install: pre-cache all assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: network-first for API, cache-first for assets, handle share target
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Web Share Target API: handle shared photo
  if (event.request.method === 'POST' && url.searchParams.get('action') === 'share-target') {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        const file = formData.get('receipt') || formData.get('file');
        if (file) {
          const cache = await caches.open('dompetku-shared-photos');
          await cache.put('/_shared_receipt', new Response(file, {
            headers: { 'Content-Type': file.type || 'image/jpeg' }
          }));
        }
      } catch (err) {
        console.warn('Share target error:', err);
      }
      return Response.redirect('./?received=receipt', 303);
    })());
    return;
  }

  if (event.request.method !== 'GET') return;

  const urlStr = event.request.url;

  // Network-first for Google Apps Script API calls
  if (urlStr.includes('script.google.com') || urlStr.includes('googleapis.com')) {
    event.respondWith(
      fetch(event.request)
        .catch(() => new Response(
          JSON.stringify({ success: false, error: 'Offline — data tidak tersedia' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        ))
    );
    return;
  }

  // Cache-first for app assets
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      });
    })
  );
});
