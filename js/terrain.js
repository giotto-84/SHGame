// Terreno: capisce dove ti trovi leggendo i colori della mappa (mare, bosco, prato…)
// e l'altitudine reale (open-meteo). Tutto in cache: nessun rallentamento nel gioco.
'use strict';
const TERRAIN = (() => {
  const Z = 17;                 // zoom delle tile campionate
  const SIZE = 256;
  const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const tiles = new Map();      // "x_y" -> { data: Uint8ClampedArray } | { loading } | { fail }
  let loads = 0;

  // colori della mappa OpenStreetMap standard -> tipo di terreno
  const PALETTE = [
    ['acqua', [170, 211, 223]], ['acqua', [181, 208, 208]], ['acqua', [166, 206, 220]],
    ['bosco', [173, 209, 158]], ['bosco', [157, 202, 138]], ['bosco', [174, 209, 160]],
    ['prato', [205, 235, 176]], ['prato', [200, 250, 204]], ['prato', [223, 252, 226]], ['prato', [214, 217, 159]],
    ['prato', [200, 215, 171]], ['prato', [170, 224, 203]], ['prato', [170, 203, 175]], ['prato', [242, 239, 233]],
    ['campi', [238, 240, 213]], ['campi', [172, 224, 161]], ['campi', [201, 225, 191]],
    ['sabbia', [255, 241, 186]], ['sabbia', [245, 233, 198]],
    ['strada', [255, 255, 255]], ['strada', [252, 214, 164]], ['strada', [247, 250, 191]], ['strada', [249, 178, 156]],
    ['strada', [232, 146, 162]], ['strada', [221, 221, 232]],
    ['citta', [224, 223, 223]], ['citta', [217, 208, 201]], ['citta', [242, 218, 217]], ['citta', [235, 219, 232]],
    ['citta', [255, 214, 209]], ['citta', [196, 182, 171]],
    ['roccia', [238, 229, 220]], ['roccia', [229, 221, 213]],
    ['ghiaccio', [221, 236, 236]],
  ];
  function classify(r, g, b) {
    let best = null, bd = 16 * 16 * 3;
    for (const [k, c] of PALETTE) {
      const d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  function project(lat, lng) {
    const n = 2 ** Z;
    const x = (lng + 180) / 360 * n;
    const s = Math.sin(lat * Math.PI / 180);
    const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
    return { tx: Math.floor(x), ty: Math.floor(y), px: Math.floor((x % 1) * SIZE), py: Math.floor((y % 1) * SIZE) };
  }
  function load(tx, ty) {
    const key = tx + '_' + ty;
    if (tiles.has(key) || loads > 3) return;
    tiles.set(key, { loading: true });
    loads++;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loads--;
      try {
        const c = document.createElement('canvas');
        c.width = c.height = SIZE;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, SIZE, SIZE);
        tiles.set(key, { data: ctx.getImageData(0, 0, SIZE, SIZE).data });
      } catch (e) { tiles.set(key, { fail: true }); }
      if (tiles.size > 60) tiles.delete(tiles.keys().next().value);
    };
    img.onerror = () => { loads--; tiles.set(key, { fail: true, at: Date.now() }); };
    img.src = TILE_URL.replace('{z}', Z).replace('{x}', tx).replace('{y}', ty);
  }
  function pixel(lat, lng, dx = 0, dy = 0) {
    const p = project(lat, lng);
    const t = tiles.get(p.tx + '_' + p.ty);
    if (!t) { load(p.tx, p.ty); return undefined; }
    if (t.fail && t.at && Date.now() - t.at > 30000) { tiles.delete(p.tx + '_' + p.ty); return undefined; }
    if (!t.data) return undefined;
    const x = Math.max(0, Math.min(SIZE - 1, p.px + dx)), y = Math.max(0, Math.min(SIZE - 1, p.py + dy));
    const i = (y * SIZE + x) * 4;
    return classify(t.data[i], t.data[i + 1], t.data[i + 2]);
  }
  // tipo di terreno in un punto (voto tra 5 pixel vicini per ignorare scritte e icone)
  // con la mappa vettoriale il terreno si legge direttamente dalle sue forme
  let vector = null;
  function useVector(fn) { vector = fn; }
  function at(p) {
    if (vector) { const t = vector(p); return t === undefined ? null : t; }
    const votes = {};
    let any = false;
    for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
      const k = pixel(p.lat, p.lng, dx, dy);
      if (k) { votes[k] = (votes[k] || 0) + (dx || dy ? 1 : 1.5); any = true; }
    }
    if (!any) return null;
    return Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  }
  const isWater = p => at(p) === 'acqua';

  // ---- altitudine ----
  const elev = new Map();       // "lat_lng" arrotondati -> metri
  let elevBusy = false, elevAt = 0;
  const ekey = (lat, lng) => lat.toFixed(4) + '_' + lng.toFixed(4);
  async function fetchElevation(pts) {
    const url = 'https://api.open-meteo.com/v1/elevation?latitude=' + pts.map(p => p.lat.toFixed(4)).join(',') +
      '&longitude=' + pts.map(p => p.lng.toFixed(4)).join(',');
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    pts.forEach((p, i) => { const v = j.elevation && j.elevation[i]; if (Number.isFinite(v)) elev.set(ekey(p.lat, p.lng), v); });
  }
  // chiede l'altitudine di qui e di due punti a 40 m per calcolare la pendenza
  function requestElevation(p) {
    if (elevBusy || Date.now() - elevAt < 2500) return;
    const dLat = 40 / 111320, dLng = 40 / (111320 * Math.cos(p.lat * Math.PI / 180));
    const pts = [p, { lat: p.lat, lng: p.lng + dLng }, { lat: p.lat + dLat, lng: p.lng }];
    if (pts.every(q => elev.has(ekey(q.lat, q.lng)))) return;
    elevBusy = true; elevAt = Date.now();
    fetchElevation(pts).catch(() => { elevAt = Date.now() + 30000; }).finally(() => { elevBusy = false; });
    if (elev.size > 400) elev.delete(elev.keys().next().value);
  }
  // { alt, slope:{x,y} in m/m } della posizione, se nota
  let last = null;
  const G = 0.0004;            // griglia di circa 40 m: poche richieste mentre cammini
  function relief(q) {
    const p = { lat: Math.round(q.lat / G) * G, lng: Math.round(q.lng / G) * G };
    const dLat = 40 / 111320, dLng = 40 / (111320 * Math.cos(p.lat * Math.PI / 180));
    const a = elev.get(ekey(p.lat, p.lng));
    const e = elev.get(ekey(p.lat, p.lng + dLng)), n = elev.get(ekey(p.lat + dLat, p.lng));
    if (a == null || e == null || n == null) { requestElevation(p); return last; }
    last = { alt: a, slope: { x: (e - a) / 40, y: (n - a) / 40 } };
    return last;
  }
  return { at, isWater, relief, classify, useVector, _tiles: tiles };
})();
