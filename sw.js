const CACHE_NAME = 'sourdough-v13';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './alison-sourdough.md',
  './manifest.webmanifest',
  './loaf.jpg',
  './paddock.jpg',
  './icon.svg',
  './icons/icon-192.png',
  './fonts/coming-soon.ttf',
  './icons/icon-512.png',
];
const assetUrls = new Set(ASSETS.map((path) => new URL(path, self.registration.scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('sourdough-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  url.search = '';
  const isAsset = assetUrls.has(url.href);
  const isNavigation = request.mode === 'navigate' && url.href.startsWith(self.registration.scope);
  if (!isAsset && !isNavigation) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (isAsset && response.ok) {
        await cache.put(url.href, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(isAsset ? url.href : new URL('./index.html', self.registration.scope).href);
      if (cached) return cached;
      throw error;
    }
  })());
});
