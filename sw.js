// Service worker: mette in cache il gioco per avvii veloci e offline.
// Il mondo è generato dal gioco stesso: non ci sono mappe da scaricare.
const CACHE = 'shg-v19';
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/config.js', 'js/data.js', 'js/online.js', 'js/audio.js', 'js/art.js', 'js/world.js',
  'js/pixel.js', 'js/gen.js', 'js/terrain.js', 'js/game.js',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // via le cache vecchie, comprese le mappe salvate delle versioni precedenti
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // rete prima, cache come riserva: così gli aggiornamenti arrivano subito
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request))
  );
});
