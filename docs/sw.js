// Keeps the whole game on the phone, so it opens without internet. tools/build_web.py fills in the version, and a new version is used from the next start.
const CACHE = 'cuddlequest-9ff37c958de8', FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cuddlequest-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(c => c.match(page ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
