// Mondo: geometria, generazione procedurale e dati reali da OpenStreetMap.
'use strict';

const M_PER_DEG = 111320;
const CELL = 0.0012;   // cella procedurale (~130 m)
const MACRO = 0.01;    // cella per i dati reali OSM (~1 km)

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

function genCell(cx, cy) {
  const r = rng(hash(cx, cy, 7741));
  const out = [];
  const n = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const type = pick(r, { albero: 26, pino: 6, roccia: 24, erba: 22, cespuglio: 14, ferro: 6, erbe: 6 });
    out.push({
      id: `c${cx}_${cy}_${i}`, kind: 'node', type,
      lat: (cy + 0.08 + r() * 0.84) * CELL, lng: (cx + 0.08 + r() * 0.84) * CELL,
    });
  }
  const a = r();
  if (a < 0.08) out.push(animalAt(`c${cx}_${cy}_a`, 'coniglio', cx, cy, r));
  else if (a < 0.11) out.push(animalAt(`c${cx}_${cy}_a`, 'cinghiale', cx, cy, r));
  else if (a < 0.135) out.push(animalAt(`c${cx}_${cy}_a`, 'cervo', cx, cy, r));
  else if (a < 0.16) out.push(animalAt(`c${cx}_${cy}_a`, 'gallina', cx, cy, r));
  else if (a < 0.168) out.push(animalAt(`c${cx}_${cy}_a`, 'cane', cx, cy, r));
  else if (a < 0.176) out.push(animalAt(`c${cx}_${cy}_a`, 'pecora', cx, cy, r));
  else if (a < 0.181) out.push(animalAt(`c${cx}_${cy}_a`, 'mucca', cx, cy, r));
  // grotte: compaiono solo in montagna o tra le rocce (controllo nel gioco)
  if (r() < 0.012) out.push({ id: `c${cx}_${cy}_g`, kind: 'node', type: 'grotta', lat: (cy + 0.2 + r() * 0.6) * CELL, lng: (cx + 0.2 + r() * 0.6) * CELL, mountain: true });
  // raramente una pozza d'acqua anche dove la mappa non ne ha
  if (r() < 0.035) {
    out.push({ id: `c${cx}_${cy}_w`, kind: 'node', type: 'sorgente',
      lat: (cy + 0.2 + r() * 0.6) * CELL, lng: (cx + 0.2 + r() * 0.6) * CELL });
  }
  return out;
}
function animalAt(id, type, cx, cy, r) {
  return { id, kind: 'animal', type, lat: (cy + 0.2 + r() * 0.6) * CELL, lng: (cx + 0.2 + r() * 0.6) * CELL };
}

// --- Dati reali (OpenStreetMap via Overpass) ---------------------------
function macroOf(p) { return [Math.floor(p.lng / MACRO), Math.floor(p.lat / MACRO)]; }

function pointInPoly(lat, lng, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = poly[i].lat, xi = poly[i].lon, yj = poly[j].lat, xj = poly[j].lon;
    if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

const OSM_MIX = {
  bosco: { weights: { albero: 45, pino: 25, cespuglio: 15, erba: 10, roccia: 5 }, density: 1 / 900, animals: { cinghiale: 4, cervo: 4, orso: 1 } },
  parco: { weights: { albero: 45, cespuglio: 20, erba: 30, roccia: 5 }, density: 1 / 1100, animals: { coniglio: 5, cervo: 1, gallina: 2 } },
  prato: { weights: { erba: 55, cespuglio: 20, erbe: 10, albero: 10, roccia: 5 }, density: 1 / 2500, animals: { coniglio: 3, gallina: 4, pecora: 2 } },
  campi: { weights: { erba: 50, erbe: 15, cespuglio: 15, albero: 10, roccia: 10 }, density: 1 / 3500, animals: { mucca: 3, pecora: 3, gallina: 3, coniglio: 2 } },
};

// luoghi reali che diventano posti da esplorare
function classifyPoi(tags) {
  if (!tags) return null;
  if (tags.amenity === 'pharmacy') return 'farmacia';
  if (tags.natural === 'cave_entrance') return 'grotta';
  // luoghi famosi: hanno un nome e una voce su Wikipedia/Wikidata
  if (tags.name && (tags.wikidata || tags.wikipedia) && (tags.historic || tags.tourism || tags.amenity === 'place_of_worship')) return 'meraviglia';
  if (tags.shop) return 'magazzino';
  if (tags.historic || tags.amenity === 'place_of_worship' || tags.tourism === 'attraction') return 'rovine';
  if (tags.landuse === 'industrial' || tags.man_made === 'works' || tags.landuse === 'railway') return 'rottami';
  return null;
}
function classify(tags) {
  if (!tags) return null;
  if (classifyPoi(tags)) return null;
  if (tags.amenity === 'drinking_water') return 'fontanella';
  if (tags.natural === 'spring') return 'sorgente';
  if (tags.natural === 'water' || tags.waterway) return 'acqua';
  if (tags.landuse === 'forest' || tags.natural === 'wood') return 'bosco';
  if (tags.natural === 'scrub' || tags.natural === 'heath') return 'bosco';
  if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.landuse === 'orchard') return 'parco';
  if (tags.landuse === 'farmland' || tags.landuse === 'meadow' || tags.landuse === 'farmyard') return 'campi';
  return 'prato';
}

// Trasforma la risposta Overpass in punti compatti [tipo, lat, lng, id]
function processOsm(json, mx, my) {
  const s = my * MACRO, w = mx * MACRO, n = s + MACRO, e = w + MACRO;
  const inBox = (lat, lng) => lat >= s && lat < n && lng >= w && lng < e;
  const pts = [];
  const MAX = 320;
  let pois = 0;
  for (const el of json.elements || []) {
    const poi = classifyPoi(el.tags);
    if (!poi && pts.length >= MAX - 60) continue;
    if (poi) {
      if (pois >= 60 && poi !== 'meraviglia') continue;
      const lat = el.lat ?? (el.center && el.center.lat), lng = el.lon ?? (el.center && el.center.lon);
      if (lat == null || !inBox(lat, lng)) continue;
      if (poi === 'rottami') {
        // nelle zone industriali qualche mucchio di rottami
        const r = rng(hash(el.id, 5));
        const k = 1 + Math.floor(r() * 3);
        for (let i = 0; i < k; i++) pts.push(['rottami', lat + (r() - 0.5) * 0.0012, lng + (r() - 0.5) * 0.0012, `o${el.id}_r${i}`]);
      } else {
        const name = (el.tags.name || '').slice(0, 40);
        pts.push([poi, lat, lng, `o${el.id}`, name]);
      }
      pois++;
      continue;
    }
    const cls = classify(el.tags);
    if (!cls) continue;
    if (el.type === 'node') {
      if (inBox(el.lat, el.lon)) pts.push([cls, el.lat, el.lon, `o${el.id}`]);
      continue;
    }
    const g = el.geometry;
    if (!g || g.length < 2) continue;
    if (cls === 'acqua') {
      // punti d'acqua lungo la riva/il corso, circa uno ogni 70 m
      let acc = 70, k = 0, prev = null;
      for (const v of g) {
        const p = { lat: v.lat, lng: v.lon };
        if (prev) acc += dist(prev, p);
        prev = p;
        if (acc >= 70 && inBox(v.lat, v.lon)) {
          pts.push(['sorgente', v.lat, v.lon, `o${el.id}_${k++}`]);
          acc = 0;
          if (k >= 10) break;
        }
      }
      continue;
    }
    const mix = OSM_MIX[cls];
    // bbox del poligono, ritagliato sulla macro-cella
    let a = 90, b = 180, c = -90, d = -180;
    for (const v of g) { a = Math.min(a, v.lat); b = Math.min(b, v.lon); c = Math.max(c, v.lat); d = Math.max(d, v.lon); }
    a = Math.max(a, s); b = Math.max(b, w); c = Math.min(c, n); d = Math.min(d, e);
    if (a >= c || b >= d) continue;
    const area = (c - a) * M_PER_DEG * (d - b) * M_PER_DEG * cosLat(a);
    const want = Math.min(40, Math.round(area * mix.density));
    if (want < 1) continue;
    const r = rng(hash(el.id, mx, my, 99));
    let made = 0;
    for (let t = 0; t < want * 4 && made < want; t++) {
      const lat = a + r() * (c - a), lng = b + r() * (d - b);
      if (!pointInPoly(lat, lng, g)) continue;
      pts.push([pick(r, mix.weights), lat, lng, `o${el.id}_${made}`]);
      made++;
    }
    // animali: più grande è l'area, più animali (gli orsi solo nei boschi grandi)
    const nAnimals = made >= 25 ? 2 : made >= 6 && r() < 0.6 ? 1 : 0;
    for (let i = 0; i < nAnimals; i++) {
      for (let t = 0; t < 10; t++) {
        const lat = a + r() * (c - a), lng = b + r() * (d - b);
        if (!pointInPoly(lat, lng, g)) continue;
        let type = pick(r, mix.animals);
        if (type === 'orso' && made < 25) type = 'cinghiale';
        pts.push(['@' + type, lat, lng, `o${el.id}_a${i}`]);
        break;
      }
    }
  }
  return pts.map(p => p[4] ? [p[0], +p[1].toFixed(6), +p[2].toFixed(6), p[3], p[4]] : [p[0], +p[1].toFixed(6), +p[2].toFixed(6), p[3]]);
}

function osmPointsToEntities(pts) {
  return pts.map(([t, lat, lng, id, name]) => {
    if (t[0] === '@') return { id, kind: 'animal', type: t.slice(1), lat, lng };
    return name ? { id, kind: 'node', type: t, lat, lng, name } : { id, kind: 'node', type: t, lat, lng };
  });
}

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

async function fetchOsm(mx, my) {
  const key = `shg-osm4-${mx}_${my}`;
  try {
    const cached = localStorage.getItem(key);
    if (cached) return JSON.parse(cached);
  } catch (e) { /* niente cache */ }
  const s = my * MACRO, w = mx * MACRO, n = s + MACRO, e = w + MACRO;
  const bb = `(${s.toFixed(4)},${w.toFixed(4)},${n.toFixed(4)},${e.toFixed(4)})`;
  const q = `[out:json][timeout:20];(` +
    `node["amenity"="drinking_water"]${bb};node["natural"="spring"]${bb};` +
    `way["natural"="water"]${bb};way["waterway"~"^(river|stream|canal)$"]${bb};` +
    `way["natural"~"^(wood|scrub|heath|grassland)$"]${bb};` +
    `way["landuse"~"^(forest|meadow|grass|orchard|village_green|farmland|farmyard)$"]${bb};` +
    `way["leisure"~"^(park|garden)$"]${bb};);out geom 250;` +
    `(nwr["historic"~"^(ruins|castle|monument|archaeological_site|fort|tower)$"]${bb};` +
    `nwr["amenity"="place_of_worship"]${bb};nwr["amenity"="pharmacy"]${bb};node["natural"="cave_entrance"]${bb};` +
    `nwr["tourism"~"^(attraction|museum|viewpoint)$"]["wikidata"]${bb};` +
    `nwr["shop"~"^(supermarket|convenience|bakery|greengrocer|butcher)$"]${bb};` +
    `way["landuse"~"^(industrial|railway)$"]${bb};);out center 90;`;
  let lastErr;
  for (const url of OVERPASS_URLS) {
    try {
      const res = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const pts = processOsm(await res.json(), mx, my);
      try { localStorage.setItem(key, JSON.stringify(pts)); } catch (e) { /* memoria piena */ }
      return pts;
    } catch (err) { lastErr = err; }
  }
  throw lastErr;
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
