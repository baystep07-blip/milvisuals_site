const cacheName = 'mil-5';
const artwork = new URL('../../assets/world.webp', self.location.href).href;
const appFiles = [
  artwork,
  './', './index.html', './icon.png', './mark.svg', './manifest.webmanifest',
  ...['1.21.11', '1.21.4', '26.3'].flatMap(version =>
    [`./Mil-${version}.zip`, `./Mil-${version}.mrpack`]),
  ...['Android', 'iOS'].flatMap(platform =>
    [`./${platform}-L.json`, `./${platform}-R.json`])
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(appFiles.map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all(['mil-1', 'mil-2', 'mil-3', 'mil-4'].map(name => caches.delete(name))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || (!request.url.startsWith(self.registration.scope) && request.url !== artwork)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const saved = await cache.match(request, { ignoreSearch: true });
    if (request.mode === 'navigate') {
      try {
        return await fetch(request);
      } catch {
        return saved || Response.error();
      }
    }
    return saved || fetch(request);
  })());
});
