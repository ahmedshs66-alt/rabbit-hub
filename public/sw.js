/* Rabbit Hub service worker: cache the app shell, never cache /api. */
const CACHE = 'rabbit-hub-v32-20261224-3';
const SHELL = ['/', '/index.html', '/app.js?v=20261224-3', '/style.css?v=20261224-3', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.pathname.startsWith('/api/') || e.request.method !== 'GET') return;
  // Cache-first for the app shell so opening is instant; refresh in the
  // background for the next open (Ahmed reported slow opening 2026-12-22).
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request, { cache: 'no-cache' }).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return r;
      }).catch(() => cached || caches.match('/index.html'));
      return cached || network;
    })
  );
});
