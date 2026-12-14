// Spritbuch – Service Worker (offline-first für die App-Hülle)
const VERSION = 'spritbuch-v1.3.1';
const ASSETS = [
  './',
  './index.html',
  './css/app.css',
  './js/app.js',
  './js/store.js',
  './js/calc.js',
  './js/charts.js',
  './js/config.js',
  './js/merge.js',
  './js/sync.js',
  './js/syncui.js',
  './datenschutz.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

// Netz zuerst (immer aktuell), bei Offline oder schlechtem Empfang (> 3 s) aus dem Cache
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const network = fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    const timeout = new Promise(r => setTimeout(() => r(null), 3000));
    const fast = await Promise.race([network, timeout]);
    if (fast) return fast;
    const cached = await cache.match(req, { ignoreSearch: true })
      ?? (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    if (cached) { e.waitUntil(network); return cached; }
    return (await network) ?? new Response('', { status: 504, statusText: 'Offline' });
  })());
});
