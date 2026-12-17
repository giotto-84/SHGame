// Service worker: mette in cache il gioco per avvii veloci e offline.
// La mappa già vista (vettoriale o a immagini) resta salvata (cache "shg-tiles"): così si gioca anche senza rete.
const CACHE = 'shg-v18';
const TILES = 'shg-tiles';
const MAX_TILES = 3000;
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/config.js', 'js/data.js', 'js/online.js', 'js/audio.js', 'js/art.js', 'js/world.js', 'js/terrain.js', 'js/mapstyle.js', 'js/pixel.js', 'js/game.js',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css',
  'vendor/maplibre/maplibre-gl.js', 'vendor/maplibre/maplibre-gl.css', 'vendor/maplibre/leaflet-maplibre-gl.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];
const TILE_HOSTS = /(^|\.)(tile\.openstreetmap\.org|basemaps\.cartocdn\.com|tile\.opentopomap\.org|tiles\.openfreemap\.org)$/;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== TILES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
let added = 0;
async function trimTiles() {
  const c = await caches.open(TILES);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // tessere della mappa: prima la cache (solo quelle già viste, niente scaricamenti in blocco)
  // descrizione della mappa vettoriale: cambia a ogni aggiornamento, quindi rete prima
  if (url.hostname === 'tiles.openfreemap.org' && url.pathname === '/planet') {
    e.respondWith(fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(TILES).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request)));
    return;
  }
  if (TILE_HOSTS.test(url.hostname)) {
    e.respondWith(caches.open(TILES).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok && res.type !== 'opaque') {
        c.put(e.request, res.clone());
        if (++added % 200 === 0) trimTiles();
      }
      return res;
    }))));
    return;
  }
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
