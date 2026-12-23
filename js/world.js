// Mondo: geometria e contenuto del mondo generato (risorse, animali, luoghi).
'use strict';

const M_PER_DEG = 111320;
const CELL = 0.0012;   // cella procedurale (~130 m)

function cosLat(lat) { return Math.cos(lat * Math.PI / 180); }
function dist(a, b) {
  const dy = (a.lat - b.lat) * M_PER_DEG;
  const dx = (a.lng - b.lng) * M_PER_DEG * cosLat(a.lat);
  return Math.hypot(dx, dy);
}
function offsetM(p, dx, dy) {
  return { lat: p.lat + dy / M_PER_DEG, lng: p.lng + dx / (M_PER_DEG * cosLat(p.lat)) };
}
// vettore in metri da a verso b
function vecM(a, b) {
  return { x: (b.lng - a.lng) * M_PER_DEG * cosLat(a.lat), y: (b.lat - a.lat) * M_PER_DEG };
}

function hash(...nums) {
  let h = 2166136261;
  for (const n of nums) {
    h ^= n | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return h >>> 0;
}
function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let s = seed || 0x9e3779b9;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
function pick(r, weights) {
  let t = 0;
  for (const k in weights) t += weights[k];
  let x = r() * t;
  for (const k in weights) { x -= weights[k]; if (x <= 0) return k; }
  return Object.keys(weights)[0];
}

// --- Celle procedurali -------------------------------------------------
function cellOf(p) { return [Math.floor(p.lng / CELL), Math.floor(p.lat / CELL)]; }

// cosa cresce e chi vive in ogni tipo di terreno del mondo generato
const BIOME = {
  bosco:   { n: [5, 8], w: { albero: 38, pino: 30, cespuglio: 12, erbe: 8, roccia: 6, erba: 6 }, a: { cinghiale: 4, cervo: 4, coniglio: 2, orso: 0.7 }, pa: 0.32 },
  fitto:   { n: [8, 11], w: { pino: 48, albero: 26, fungo: 14, erbe: 7, cespuglio: 5 }, a: { cinghiale: 4, orso: 1.6, cervo: 3 }, pa: 0.35 },
  palude:  { n: [5, 8], w: { canne: 46, erbe: 18, erba: 14, fungo: 10, cespuglio: 6, albero: 6 }, a: { rana: 6, gallina: 1 }, pa: 0.45 },
  prato:   { n: [2, 4], w: { erba: 40, cespuglio: 20, albero: 14, roccia: 12, erbe: 10, pino: 4 }, a: { coniglio: 5, gallina: 2, pecora: 2, cervo: 1, cane: 0.4 }, pa: 0.2 },
  campi:   { n: [2, 4], w: { erba: 45, erbe: 15, cespuglio: 15, albero: 10, roccia: 10 }, a: { mucca: 3, pecora: 3, gallina: 3, coniglio: 2 }, pa: 0.28 },
  sabbia:  { n: [1, 2], w: { roccia: 40, erba: 30, cespuglio: 30 }, a: {}, pa: 0 },
  roccia:  { n: [3, 5], w: { roccia: 50, ferro: 28, pino: 12, erbe: 10 }, a: { orso: 1, cinghiale: 1 }, pa: 0.08 },
  ghiaccio:{ n: [1, 2], w: { roccia: 50, ferro: 30, pino: 20 }, a: {}, pa: 0 },
  isola:   { n: [0, 1], w: { erba: 60, cespuglio: 40 }, a: { granchio: 1 }, pa: 0 },
  strada:  { n: [0, 1], w: { erba: 50, cespuglio: 50 }, a: {}, pa: 0 },
};
// Punti di riferimento: uno ogni ~800 m, grandi e tutti diversi, per orientarsi senza mappa
const LM = 6;   // celle per lato
const LANDMARKS = {
  faro:    ['Faro antico', 'Faro delle nebbie', 'Lanterna del molo'],
  torre:   ['Torre dimenticata', 'Torre del corvo', 'Torre spezzata'],
  quercia: ['Quercia millenaria', 'Albero delle lanterne', 'Gran padre verde'],
  cerchio: ['Cerchio di pietre', 'Pietre che cantano', 'Corona dei giganti'],
  mulino:  ['Mulino del vento eterno', 'Mulino abbandonato', 'Mulino della collina'],
  statua:  ['Statua del gigante', 'Guardiano di pietra', 'Il re dormiente'],
};
const lmCache = new Map();
function landmarkAt(lx, ly) {
  const key = lx + ',' + ly;
  if (lmCache.has(key)) return lmCache.get(key);
  const r = rng(hash(lx, ly, 5551));
  let out = null;
  for (let i = 0; i < 10 && !out; i++) {
    const cx = lx * LM + Math.floor(r() * LM), cy = ly * LM + Math.floor(r() * LM);
    const p = { lat: (cy + 0.2 + r() * 0.6) * CELL, lng: (cx + 0.2 + r() * 0.6) * CELL };
    const t = GEN.at(p);
    if (!BIOME[t] || t === 'strada' || GEN.islandAt(p)) continue;
    const shore = [[45, 0], [-45, 0], [0, 45], [0, -45]].some(([x, y]) => GEN.at(offsetM(p, x, y)) === 'acqua');
    const kinds = shore ? ['faro'] : t === 'fitto' || t === 'bosco' ? ['quercia', 'torre', 'statua'] : t === 'campi' ? ['mulino'] : t === 'roccia' || t === 'ghiaccio' ? ['torre', 'statua', 'cerchio'] : ['mulino', 'cerchio', 'quercia', 'torre'];
    const look = kinds[Math.floor(r() * kinds.length)], names = LANDMARKS[look];
    out = { id: `lm${lx}_${ly}`, cx, cy, look, name: names[Math.floor(r() * names.length)], lat: p.lat, lng: p.lng };
  }
  if (lmCache.size > 2000) lmCache.clear();
  lmCache.set(key, out);
  return out;
}
// tutti i punti di riferimento entro un raggio (in metri)
function landmarksNear(p, range) {
  const [cx, cy] = cellOf(p), lx = Math.floor(cx / LM), ly = Math.floor(cy / LM), n = Math.ceil(range / (CELL * M_PER_DEG * LM * cosLat(p.lat))) , out = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const l = landmarkAt(lx + i, ly + j);
    if (l) { const d = dist(p, l); if (d <= range) out.push({ ...l, d }); }
  }
  return out.sort((a, b) => a.d - b.d);
}
function genCell(cx, cy) {
  const r = rng(hash(cx, cy, 7741));
  const out = [];
  const at = (fx, fy) => ({ lat: (cy + fx) * CELL, lng: (cx + fy) * CELL });
  const rp = (m = 0.08) => at(m + r() * (1 - 2 * m), m + r() * (1 - 2 * m));
  const terr = p => GEN.at(p);
  const center = terr(at(0.5, 0.5));
  const bm = BIOME[center] || BIOME.prato;
  const n = bm.n[0] + Math.floor(r() * (bm.n[1] - bm.n[0] + 1));
  for (let i = 0; i < n; i++) {
    const p = rp(), t = terr(p), b = BIOME[t];
    if (!b) continue;                                   // niente risorse in acqua
    out.push({ id: `c${cx}_${cy}_${i}`, kind: 'node', type: pick(r, b.w), lat: p.lat, lng: p.lng });
  }
  // animali
  if (r() < bm.pa && Object.keys(bm.a).length) {
    const p = rp(0.2);
    if (BIOME[terr(p)]) out.push({ id: `c${cx}_${cy}_a`, kind: 'animal', type: pick(r, bm.a), lat: p.lat, lng: p.lng });
  }
  // luoghi da esplorare
  const q = r(), pp = rp(0.2), pt = terr(pp), land = !!BIOME[pt] && pt !== 'ghiaccio';
  const poi = (type, extra = {}) => out.push({ id: `c${cx}_${cy}_p`, kind: 'node', type, lat: pp.lat, lng: pp.lng, ...extra });
  if (land) {
    if (q < 0.022) poi('rovine');
    else if (q < 0.036) poi('magazzino');
    else if (q < 0.044) poi('farmacia');
    else if (q < 0.056 && pt !== 'bosco') poi('rottami');
    else if (q < 0.08 && (pt === 'prato' || pt === 'campi' || pt === 'strada')) poi('fontanella');
  }
  if (pt === 'roccia' && r() < 0.22) out.push({ id: `c${cx}_${cy}_m`, kind: 'node', type: 'miniera', lat: pp.lat, lng: pp.lng });
  else if ((pt === 'roccia' || pt === 'ghiaccio') && r() < 0.2) out.push({ id: `c${cx}_${cy}_g`, kind: 'node', type: 'grotta', lat: pp.lat, lng: pp.lng });
  // sorgenti sulle rive: un punto di terra con l'acqua a pochi passi
  for (let k = 0; k < 4; k++) {
    const p = rp(0.05);
    if (!BIOME[terr(p)]) continue;
    const d = 9 / M_PER_DEG;
    if ([[d, 0], [-d, 0], [0, d], [0, -d]].some(([a, b]) => terr({ lat: p.lat + a, lng: p.lng + b / cosLat(p.lat) }) === 'acqua')) {
      out.push({ id: `c${cx}_${cy}_w${k}`, kind: 'node', type: 'sorgente', lat: p.lat, lng: p.lng });
      break;
    }
  }
  // isole: quello che c'è sopra dipende dal tipo (l'isola appartiene alla cella del suo centro)
  const mid = at(0.5, 0.5);
  for (const l of GEN.islandsNear(mid, 150)) {
    if (Math.floor(l.lng / CELL) !== cx || Math.floor(l.lat / CELL) !== cy) continue;
    const q = rng(hash(cx, cy, 4242));
    let n = 0;
    const put = (kind, type, rMin, rMax, extra = {}) => {
      for (let k = 0; k < 12; k++) {
        const a = q() * Math.PI * 2, rr = (rMin + q() * (rMax - rMin)) * l.rad, p = offsetM(l, Math.cos(a) * rr, Math.sin(a) * rr);
        if (GEN.at(p) === 'acqua' || out.some(e => dist(e, p) < 7)) continue;
        out.push({ id: `${l.id}_${n++}`, kind, type, lat: p.lat, lng: p.lng, wet: false, ...extra });
        return;
      }
    };
    put('node', 'forziere', 0, 0.35);
    const many = (c, ...a) => { for (let i = 0; i < c; i++) put(...a); };
    if (l.kind === 'palme') many(l.rad > 20 ? 5 : 3, 'node', 'palma', 0.45, 0.85);
    if (l.kind === 'gabbiani') { many(l.rad > 20 ? 4 : 2, 'node', 'nido', 0.35, 0.8); many(l.rad > 20 ? 2 : 1, 'node', 'palma', 0.5, 0.85); }
    if (l.kind === 'cristalli') { many(l.rad > 20 ? 3 : 2, 'node', 'cristalli', 0.35, 0.75); many(2, 'node', 'ferro', 0.4, 0.8); many(1, 'node', 'palma', 0.6, 0.85); }
    if (l.kind === 'pirata') { many(1, 'node', 'rovine', 0.4, 0.7); many(l.rad > 20 ? 3 : 1, 'node', 'palma', 0.45, 0.85); many(1, 'node', 'cristalli', 0.4, 0.7); }
    many(2, 'node', 'erba', 0.2, 0.7);
    many(2, 'animal', 'granchio', 0.4, 0.8);
  }
  // relitti: solo in acqua alta, lontano dalla riva
  const wr = rng(hash(cx, cy, 9090));
  if (wr() < 0.3) {
    const p = at(0.2 + wr() * 0.6, 0.2 + wr() * 0.6);
    if (GEN.deep(p) && [[28, 0], [-28, 0], [0, 28], [0, -28]].every(([x, y]) => terr(offsetM(p, x, y)) === 'acqua')) out.push({ id: `c${cx}_${cy}_r`, kind: 'node', type: 'relitto', lat: p.lat, lng: p.lng, wet: false });
  }
  const lm = landmarkAt(Math.floor(cx / LM), Math.floor(cy / LM));
  if (lm && lm.cx === cx && lm.cy === cy) out.push({ id: lm.id, kind: 'node', type: 'meraviglia', look: lm.look, name: lm.name, lat: lm.lat, lng: lm.lng });
  return out;
}

// Meteo reale da open-meteo.com (gratuito, senza chiave)
async function fetchWeather(lat, lng) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}` +
    '&current=temperature_2m,weather_code,wind_speed_10m,precipitation';
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const j = await res.json();
  const c = j.current;
  return { code: c.weather_code, kind: weatherKind(c.weather_code), temp: Math.round(c.temperature_2m),
    wind: Math.round(c.wind_speed_10m), real: true };
}
