const CACHE_NAME = 'cadence-pwa-v2.2';
const LOCAL_ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const TAILWIND = 'https://cdn.tailwindcss.com/';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(LOCAL_ASSETS);
      // Cross-origin script: stored as an opaque response so styling works offline.
      try {
        await cache.put(TAILWIND, await fetch(TAILWIND, { mode: 'no-cors' }));
      } catch (e) {}
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k.startsWith('cadence-') && k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

async function fetchAndStore(request) {
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin && !CDN_HOSTS.includes(url.hostname)) return;

  // Pages: network first, so new deployments show up. Cache is the offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetchAndStore(request).catch(async () =>
        (await caches.match(request)) || caches.match('./index.html')
      )
    );
    return;
  }

  event.respondWith(caches.match(request).then((hit) => hit || fetchAndStore(request)));
});
