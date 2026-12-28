const cacheName = 'relay-shell-1';
const assets = ['./', './index.html', './relay.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const allowed = new Set(assets.map(path => new URL(path,self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('relay-shell-') && k !== cacheName).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !allowed.has(req.url) || req.headers.has('Authorization')) return;
  event.respondWith(fetch(req).catch(() => caches.match(req)));
});
