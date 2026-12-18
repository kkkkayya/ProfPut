/* ПрофПуть: сервис-воркер для автономной работы MVP. */
const CACHE_VERSION = 'profput-pwa-v1-20261218';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys
      .filter(key => key.startsWith('profput-pwa-') && key !== CACHE_VERSION)
      .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation: prefer newest HTML online, and cached app offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const cloned = response.clone();
          event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.put('./index.html', cloned)));
        }
        return response;
      }).catch(async () => {
        return (await caches.match('./index.html')) ||
               new Response('Приложение ещё не сохранено для офлайн-работы.',
                 {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      })
    );
    return;
  }

  // Static local files: use cached copy offline, refresh online.
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const cloned = response.clone();
        event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.put(request, cloned)));
      }
      return response;
    }))
  );
});
