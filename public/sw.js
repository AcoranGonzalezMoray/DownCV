const CACHE_NAME = 'downcv-shell-v4';

const appBase = () =>
  self.registration?.scope ||
  (self.location?.href ? new URL('./', self.location.href).href : `${self.location.origin}/`);

const assetUrl = (path = '') => new URL(path, appBase()).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          ['', 'index.html', 'manifest.json', 'icon.jpg'].map((path) =>
            cache.add(assetUrl(path)),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (e) {
    const cached =
      (await caches.match(request, { ignoreSearch: true })) ||
      (await caches.match(assetUrl('index.html'))) ||
      (await caches.match(assetUrl('')));
    if (cached) {
      return cached;
    }
    throw e;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok) {
        await cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);
  if (cached) {
    network.catch(() => {});
    return cached;
  }
  const fresh = await network;
  return fresh || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(networkFirst(request));
    return;
  }

  const assetPrefix = self.registration?.scope
    ? new URL('assets/', self.registration.scope).pathname
    : '/assets/';
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith(assetPrefix)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
