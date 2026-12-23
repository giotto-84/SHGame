// Mondo generato: un territorio inventato, uguale per tutti e infinito.
// Laghi, fiumi, spiagge, boschi, prati, campi, montagne e sentieri nascono da un rumore
// frattale calcolato qui: niente mappe da scaricare, funziona anche offline.
'use strict';
const GEN = (() => {
  const SEED = 1337;
  // ---------- rumore ----------
  function h2(x, y, s) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296 * 2 - 1;
  }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct, s) {
    let t = 0, amp = 1, norm = 0, f = 1;
    for (let i = 0; i < oct; i++) { t += vnoise(x * f, y * f, s + i * 31) * amp; norm += amp; amp *= 0.5; f *= 2.03; }
    return t / norm;
  }
  // metri "locali" da lat/lng
  const M = 111320;
  const toM = p => ({ u: p.lng * M * Math.cos(p.lat * Math.PI / 180), v: p.lat * M });

  // ---------- terreno ----------
  // restituisce { t: tipo di gioco, k: texture da disegnare, e: quota -1..1 }
  const cache = new Map();
  // terra protetta: attorno alle costruzioni di partite nate sulla vecchia mappa non c'è acqua
  let keep = [];
  function setKeep(pts) {
    keep = (pts || []).map(p => ({ ...toM(p), r: p.r || 34 }));
    cache.clear();
  }
  const keepDist = (u, v) => {
    let d = 1e9;   // distanza "normalizzata" a un raggio di 34 m
    for (const k of keep) { const du = k.u - u, dv = k.v - v; if (du > 60 || du < -60 || dv > 60 || dv < -60) continue; d = Math.min(d, Math.hypot(du, dv) * 34 / k.r); }
    return d;
  };
  // ---------- isole ----------
  // al massimo una ogni 420 m, solo dove l'acqua è larga: lontane dalla riva, ci si arriva in barca.
  // Nascono soltanto dove c'era acqua, quindi la terra già esistente non cambia mai.
  const ISL = 420, islands = new Map();
  const ISLES = {
    palme:     { k: 'isle', names: ['Isola delle Palme', 'Atollo del Sole', 'Isola del Cocco'] },
    gabbiani:  { k: 'isle', names: ['Isola dei Gabbiani', 'Scoglio dei Nidi', 'Isola del Vento'] },
    cristalli: { k: 'rock', names: ['Isola di Cristallo', 'Scoglio Lucente', 'Isola delle Gemme'] },
    pirata:    { k: 'isle', names: ['Isola del Pirata', 'Baia del Forziere', 'Isola Perduta'] },
  };
  function islandCell(i, j) {
    const key = i + ',' + j;
    if (islands.has(key)) return islands.get(key);
    let out = null;
    for (let n = 0; n < 24 && !out; n++) {
      const cu = (i + 0.5 + h2(i * 7 + n, j, SEED + 61) * 0.38) * ISL, cv = (j + 0.5 + h2(i, j * 7 + n, SEED + 62) * 0.38) * ISL;
      const wet = r => { for (let a = 0; a < 12; a++) if (sample0(cu + Math.cos(a * 0.5236) * r, cv + Math.sin(a * 0.5236) * r).t !== 'acqua') return false; return true; };
      if (sample0(cu, cv).e > -0.3 || !wet(30) || !wet(48) || !wet(62)) continue;
      const rad = !wet(76) ? 18 : wet(96) ? 36 : wet(86) ? 30 : 24;
      const ks = Object.keys(ISLES), kind = ks[Math.floor((h2(i, j, SEED + 63) + 1) / 2 * ks.length) % ks.length], names = ISLES[kind].names;
      const lat = cv / M;
      out = { id: `is${i}_${j}`, u: cu, v: cv, rad, kind, name: names[Math.floor((h2(i, j, SEED + 64) + 1) / 2 * names.length) % names.length], lat, lng: cu / (M * Math.cos(lat * Math.PI / 180)) };
    }
    if (islands.size > 3000) islands.clear();
    islands.set(key, out);
    return out;
  }
  function islandUV(u, v) {
    const l = islandCell(Math.floor(u / ISL), Math.floor(v / ISL));
    if (!l) return null;
    const d = Math.hypot(u - l.u, v - l.v);
    return d < l.rad + 8 ? { l, d: d + fbm(u / 14, v / 14, 2, SEED + 65) * 7 } : null;
  }
  // l'isola su cui si trova un punto (o null)
  function islandAt(p) {
    const { u, v } = toM(p), h = islandUV(u, v);
    return h && h.d < h.l.rad && sample0(u, v).t === 'acqua' ? h.l : null;
  }
  function islandsNear(p, range) {
    const { u, v } = toM(p), out = [], n = Math.ceil(range / ISL), ci = Math.floor(u / ISL), cj = Math.floor(v / ISL);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = islandCell(ci + i, cj + j); if (!l) continue; const d = Math.hypot(l.u - u, l.v - v); if (d <= range) out.push({ ...l, d }); }
    return out.sort((a, b) => a.d - b.d);
  }
  // acqua alta: laghi e mare, non i fiumi
  const deep = p => { const { u, v } = toM(p), r = sample0(u, v); return r.t === 'acqua' && r.e < -0.3; };
  function sample(u, v, far) {
    const r = sample0(u, v);
    if (r.t === 'acqua' && !far) {
      const h = islandUV(u, v);
      if (h && h.d < h.l.rad) return h.d > h.l.rad - 8 ? { t: 'sabbia', k: 'sand', e: -0.2 } : { t: 'isola', k: ISLES[h.l.kind].k, e: -0.2 };
    }
    if (keep.length && (r.t === 'acqua' || r.t === 'sabbia')) {
      const d = keepDist(u, v) + fbm(u / 15, v / 15, 1, SEED + 44) * 8;
      if (d < 34) return { t: 'prato', k: 'grass', e: Math.max(r.e, -0.2) };
      if (d < 44) return { t: 'sabbia', k: 'sand', e: Math.max(r.e, -0.2) };
    }
    return r;
  }
  function sample0(u, v) {
    // deformazione: le coste e i boschi non sembrano a quadretti
    const wu = u + fbm(u / 500, v / 500, 2, SEED + 9) * 160, wv = v + fbm(u / 500 + 40, v / 500 - 70, 2, SEED + 10) * 160;
    const e = fbm(wu / 1100, wv / 1100, 5, SEED);
    if (e < -0.3) return { t: 'acqua', k: 'water', e };
    const riv = Math.abs(fbm(wu / 1600, wv / 1600, 3, SEED + 3));
    if (riv < 0.022 && e < 0.42) return { t: 'acqua', k: 'water', e };
    if (e < -0.245 || (riv < 0.03 && e < 0.42 && e > -0.05 && fbm(u / 90, v / 90, 1, SEED + 33) > 0.2)) return { t: 'sabbia', k: 'sand', e };
    if (e > 0.62) return { t: 'ghiaccio', k: 'snow', e };
    if (e > 0.4) return { t: 'roccia', k: 'rock', e };
    // collinette rocciose sparse: il ferro non è mai troppo lontano
    if (e > -0.2 && riv > 0.05 && fbm(u / 210 + 31, v / 210 - 17, 3, SEED + 21) > 0.47) return { t: 'roccia', k: 'rock', e };
    const path = Math.abs(fbm(u / 800 + 7, v / 800 - 3, 3, SEED + 5));
    if (path < 0.011) return { t: 'strada', k: 'path', e };
    // bordi mossi: senza questo i boschi seguirebbero le righe dritte della griglia del rumore
    const ju = wu + fbm(u / 34, v / 34, 2, SEED + 51) * 26, jv = wv + fbm(u / 34 + 9, v / 34 - 5, 2, SEED + 52) * 26;
    const m = fbm(ju / 650 + 100, jv / 650 - 50, 4, SEED + 1) + (e > 0.25 ? 0.12 : 0);
    // paludi nelle terre basse e lungo i fiumi lenti
    if ((e < -0.06 || riv < 0.06) && e < 0.15 && fbm(ju / 380 - 60, jv / 380 + 25, 3, SEED + 15) > 0.16) return { t: 'palude', k: 'swamp', e };
    if (m > 0.3) return { t: 'fitto', k: 'deep', e };
    if (m > 0.1) return { t: 'bosco', k: 'forest', e };
    if (fbm(u / 420 - 20, v / 420 + 60, 3, SEED + 7) > 0.32 && m < -0.05) return { t: 'campi', k: 'farm', e };
    return { t: 'prato', k: fbm(u / 120, v / 120, 2, SEED + 11) > 0.3 ? 'meadow' : 'grass', e };
  }
  function at(p) {
    const { u, v } = toM(p);
    const key = Math.round(u) + ',' + Math.round(v);
    let r = cache.get(key);
    if (!r) {
      r = sample(Math.round(u), Math.round(v));
      cache.set(key, r);
      if (cache.size > 20000) cache.delete(cache.keys().next().value);
    }
    return r.t;
  }
  // quota in metri e pendenza (per salite, grotte e fiato)
  const alt = (u, v) => {
    const wu = u + fbm(u / 500, v / 500, 2, SEED + 9) * 160, wv = v + fbm(u / 500 + 40, v / 500 - 70, 2, SEED + 10) * 160;
    return Math.round(60 + Math.max(-0.3, fbm(wu / 1100, wv / 1100, 5, SEED)) * 900);
  };
  function relief(p) {
    const { u, v } = toM(p);
    const a = alt(u, v), ex = alt(u + 20, v), ny = alt(u, v + 20);
    // in pianura si cammina bene: la salita si sente solo sulle colline e in montagna
    const k = 0.07 * Math.max(0, Math.min(1, (a - 130) / 220)), c = x => Math.max(-0.3, Math.min(0.3, x * k));
    return { alt: at(p) === 'acqua' ? 0 : Math.max(2, a), slope: { x: c((ex - a) / 20), y: c((ny - a) / 20) } };
  }
  // il punto di terra più vicino (per non nascere in un lago)
  // il punto più vicino con un terreno adatto (per non nascere in un lago o nel fitto del bosco)
  function findLand(p, ok = t => t !== 'acqua') {
    const good = q => ok(at(q)) && !islandAt(q);   // mai su un'isola: senza zattera si resterebbe bloccati
    if (good(p)) return p;
    for (let r = 20; r < 3000; r += 20) for (let a = 0; a < 16; a++) {
      const q = { lat: p.lat + Math.sin(a / 16 * 6.283) * r / M, lng: p.lng + Math.cos(a / 16 * 6.283) * r / (M * Math.cos(p.lat * Math.PI / 180)) };
      if (good(q)) return q;
    }
    return p;
  }
  const findSpawn = p => findLand(p, t => t === 'prato' || t === 'campi');

  // ---------- disegno del terreno in pixel ----------
  const B = 4;   // ogni "pixel" del gioco è un quadrato di 4 pixel dello schermo
  const tile2ll = (x, y, z) => {
    const n = 256 * 2 ** z;
    return { lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI, lng: x / n * 360 - 180 };
  };
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const texCache = {};
  function texRGB(k, season) {
    const key = k + season;
    if (!texCache[key]) texCache[key] = PIX.texPixels(k, season).map(hex);
    return texCache[key];
  }
  function drawTile(canvas, coords, season, decor) {
    const N = 256 / B + 2;                 // un bordo in più per riconoscere le rive
    const g = canvas.getContext('2d');
    const img = g.createImageData(256, 256), d = img.data;
    const cls = new Array(N * N);
    const ox = coords.x * 256, oy = coords.y * 256;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p = tile2ll(ox + (i - 1) * B + B / 2, oy + (j - 1) * B + B / 2, coords.z);
      const { u, v } = toM(p);
      cls[j * N + i] = sample(u, v, coords.z < 13);
    }
    const S = 48;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const c = cls[j * N + i], up = cls[(j - 1) * N + i], dn = cls[(j + 1) * N + i];
      const gx = Math.floor(ox / B) + i - 1, gy = Math.floor(oy / B) + j - 1;
      const tex = texRGB(c.k, season);
      let rgb = tex[((gy % S + S) % S) * S + ((gx % S + S) % S)];
      // rive: schiuma chiara sull'acqua, bordo scuro sotto la terra (effetto rilievo)
      if (c.t === 'acqua' && up.t !== 'acqua') rgb = season === 'inverno' ? [220, 232, 238] : [150, 196, 226];
      else if (c.t !== 'acqua' && dn.t === 'acqua') rgb = [90, 70, 46];
      else if ((c.t === 'bosco' || c.t === 'fitto') && dn.t !== 'bosco' && dn.t !== 'fitto' && dn.t !== 'acqua') rgb = rgb.map(x => x * 0.72);
      else if (c.t === 'roccia' && dn.t !== 'roccia' && dn.t !== 'ghiaccio') rgb = [92, 88, 80];
      for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
        const o = (((j - 1) * B + y) * 256 + (i - 1) * B + x) * 4;
        d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // decorazioni: alberi del bosco, fiori, sassi (solo da vicino; non si raccolgono)
    if (decor && coords.z >= 17) drawDecor(g, coords, season, cls, N);
  }
  function drawDecor(g, coords, season, cls, N) {
    const ox = coords.x * 256, oy = coords.y * 256, step = 9 * B;       // una possibile decorazione ogni 9 pixel di gioco
    const s = 2;                                                          // più piccole degli alberi veri: sono solo sfondo
    for (let gy = Math.floor((oy - 120) / step); gy <= Math.floor((oy + 256 + 30) / step); gy++) {
      for (let gx = Math.floor((ox - 40) / step); gx <= Math.floor((ox + 256 + 40) / step); gx++) {
        const r = h2(gx, gy, SEED + 77 + coords.z) * 0.5 + 0.5, r2 = h2(gx, gy, SEED + 78) * 0.5 + 0.5;
        const px = gx * step + Math.floor(r2 * step), py = gy * step + Math.floor(r * step);
        const p = tile2ll(px, py, coords.z), c = sample(toM(p).u, toM(p).v);
        let key = null;
        if (c.t === 'bosco' && r < 0.4) key = r < 0.2 ? 'pino' : 'albero';
        else if (c.t === 'prato' && r < 0.05) key = 'cespuglio';
        else if (c.t === 'roccia' && r < 0.12) key = 'roccia';
        else if (c.t === 'ghiaccio' && r < 0.06) key = 'pino';
        if (!key) continue;
        const sp = PIX.grid(key, c.t === 'ghiaccio' ? 'inverno' : season, key === 'cespuglio' ? 'nobacche' : '');
        const H = sp.length, W = sp[0].length;
        const x0 = px - ox - Math.floor(W * s / 2), y0 = py - oy - H * s;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const col = sp[y][x];
          if (!col) continue;
          g.fillStyle = col;
          g.fillRect(x0 + x * s, y0 + y * s, s, s);
        }
      }
    }
  }
  // strato Leaflet: piastrelle disegnate al volo
  function layer(opts = {}) {
    const Lyr = L.GridLayer.extend({
      createTile(coords) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        c.className = 'gentile';
        drawTile(c, coords, opts.season ? opts.season() : 'primavera', opts.decor === true);
        return c;
      },
    });
    return new Lyr({ maxZoom: 19, minZoom: 3, keepBuffer: 3, updateWhenZooming: false, attribution: 'Mondo generato da SHGame', className: 'genmap' });
  }
  return { islandAt, islandsNear, deep, setKeep, at, relief, findLand, findSpawn, layer, sample, toM, fbm, h2, B, _cache: cache };
})();
