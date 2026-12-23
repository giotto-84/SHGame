// Mondo in pixel art: texture del terreno per la mappa e sprite disegnati pixel per pixel.
// Tutto generato qui dentro (niente immagini da scaricare), sempre uguale su ogni telefono.
'use strict';
const PIX = (() => {
  // numeri casuali ripetibili
  const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

  // ---------- texture del terreno ----------
  // ogni texture: colore di base, variazioni, ciuffi e fiorellini
  const T = {
    grass:  { base: '#4b7a34', vary: ['#477431', '#4f8037', '#44702f'], tuft: ['#3a6328', '#5f9142'], tufts: 26, dots: ['#e6cf4a', '#9a7fd0', '#e9e6d2'], ndots: 5 },
    forest: { base: '#3e6a2d', vary: ['#3a6429', '#426f30', '#375e27'], tuft: ['#2c5121', '#4f7f3a'], tufts: 36, dots: ['#7a5a3a'], ndots: 3 },
    meadow: { base: '#558338', vary: ['#50803a', '#5a8a3c', '#4d7a33'], tuft: ['#416d2c', '#6c9d4a'], tufts: 30, dots: ['#e6cf4a', '#d8605a', '#f0ecd8', '#9a7fd0'], ndots: 10 },
    swamp:  { base: '#51663a', vary: ['#4b5f36', '#586d3e', '#465932'], tuft: ['#37492a', '#74854a'], tufts: 26, pools: ['#3f6a6a', '#58888a'], dots: ['#a9b56a'], ndots: 6 },
    deep:   { base: '#2c5125', vary: ['#284b22', '#305728', '#25451f'], tuft: ['#1d3a1a', '#3c6a30'], tufts: 40, dots: ['#6a4a2e', '#a34a3a'], ndots: 5 },
    farm:   { base: '#8f8a45', vary: ['#878241', '#97924a', '#7f7a3c'], rows: '#6f6a35', tuft: ['#a59f55'], tufts: 10, dots: [], ndots: 0 },
    sand:   { base: '#d6c084', vary: ['#cfb97c', '#dcc78c', '#c9b276'], tuft: ['#bda56c'], tufts: 14, dots: ['#efe2b4'], ndots: 6 },
    rock:   { base: '#8a877c', vary: ['#837f75', '#918e83', '#7c796f'], tuft: ['#6c6a62', '#a19e93'], tufts: 20, dots: [], ndots: 0 },
    city:   { base: '#8a8270', vary: ['#857d6b', '#8f8775'], grid: '#776f5e', tuft: ['#5f8a42'], tufts: 6, dots: [], ndots: 0 },
    build:  { base: '#7a5c45', vary: ['#755741', '#7f6149'], grid: '#634a37', tuft: [], tufts: 0, dots: [], ndots: 0 },
    water:  { base: '#3f7fb2', vary: ['#3c7aad', '#4283b6'], wave: ['#6aa7d4', '#2f6b9c'], tuft: [], tufts: 0, dots: [], ndots: 0 },
    path:   { base: '#9a774a', vary: ['#94714a', '#a07d50', '#8c6a42'], tuft: ['#7a5c38', '#b08a58'], tufts: 14, dots: ['#c9a46a'], ndots: 6 },
    snow:   { base: '#e8eef1', vary: ['#e1e8ec', '#eef3f5', '#d8e1e6'], tuft: ['#c2cfd6', '#f8fbfc'], tufts: 10, dots: ['#b9c7cf'], ndots: 4 },
    isle:   { base: '#7da24a', vary: ['#769b45', '#86ab52', '#6f9340'], tuft: ['#5c8236', '#9cbf62'], tufts: 24, dots: ['#f0ecd8', '#e6785a'], ndots: 6 },
    wet:    { base: '#4d7a4a', vary: ['#4a764a', '#47704a'], tuft: ['#3a6339', '#6a9a5a'], tufts: 24, dots: ['#6aa7d4'], ndots: 8 },
  };
  // le stagioni cambiano i colori
  const SEASON = {
    primavera: {},
    estate: { grass: { base: '#58823a', vary: ['#547d37', '#5d873d', '#4f7833'] }, meadow: { base: '#66893c', vary: ['#618439', '#6b8e40', '#5c7f36'] } },
    autunno: {
      grass: { base: '#6c7a36', vary: ['#677433', '#727f3a', '#626f31'], tuft: ['#55602a', '#8a8f45'], dots: ['#c8702e', '#e0a43a', '#a84a2a'] },
      forest: { base: '#6a5a2c', vary: ['#635428', '#715f30', '#5c4e25'], tuft: ['#4c4020', '#a2702e'], dots: ['#c8702e', '#a84a2a'] },
      deep: { base: '#4f4524', vary: ['#494020', '#564b28', '#42391c'], tuft: ['#352d16', '#7c5a28'], dots: ['#c8702e', '#a84a2a'] },
      swamp: { base: '#5d5c34', vary: ['#565530', '#646338'], tuft: ['#423f24', '#8a8248'] },
      meadow: { base: '#77803a', vary: ['#717a37', '#7d863e', '#6b7434'], dots: ['#c8702e', '#e0a43a'] },
    },
    inverno: {
      grass: { base: '#dfe7ea', vary: ['#d8e1e5', '#e6edf0', '#d2dbe0'], tuft: ['#b9c7cf', '#f4f8fa'], dots: ['#9fb0ba'], ndots: 4 },
      forest: { base: '#8fa898', vary: ['#86a090', '#98b0a0', '#7d9888'], tuft: ['#4a6b4e', '#dfe8ea'], tufts: 40, dots: ['#3a5a3e', '#eef3f5'], ndots: 12 },
      deep: { base: '#6c8878', vary: ['#658070', '#748f80', '#5d7768'], tuft: ['#33523a', '#d3dee0'], dots: ['#2c4630', '#eef3f5'], ndots: 10 },
      swamp: { base: '#a9b5aa', vary: ['#a1ada2', '#b3beb4'], tuft: ['#6e7d5c', '#d8e1e0'], pools: ['#8fb4c8', '#c2dbe6'], dots: [] },
      meadow: { base: '#e4ebee', vary: ['#dde5e9', '#eaf0f2'], tuft: ['#c2cfd6', '#f6f9fa'], dots: [] },
      farm: { base: '#d9dfde', vary: ['#d2d9d8', '#e0e5e4'], rows: '#bcc5c6', tuft: [] },
      water: { base: '#5a8db5', vary: ['#5788b0', '#5d91b9'], wave: ['#a9cbe4', '#4a7ba3'] },
    },
  };
  const SIZE = 48;   // pixel di gioco per lato della texture
  function texPixels(kind, season) {
    const d = { ...T[kind], ...((SEASON[season] || {})[kind] || {}) };
    const px = Array.from({ length: SIZE * SIZE }, () => d.base);
    const r = rnd(kind.length * 977 + (season || '').length * 131);
    const set = (x, y, c) => { if (c) px[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)] = c; };
    // macchie di colore leggermente diverso
    for (let i = 0; i < SIZE * SIZE * 0.22; i++) set(Math.floor(r() * SIZE), Math.floor(r() * SIZE), d.vary[Math.floor(r() * d.vary.length)]);
    for (let i = 0; i < 10; i++) {
      const cx = r() * SIZE, cy = r() * SIZE, rr = 2 + r() * 4, c = d.vary[Math.floor(r() * d.vary.length)];
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y < rr * rr && r() < 0.7) set(Math.floor(cx + x), Math.floor(cy + y), c);
    }
    if (d.rows) for (let y = 0; y < SIZE; y += 4) for (let x = 0; x < SIZE; x++) if (r() < 0.85) set(x, y, d.rows);
    if (d.grid) {
      for (let y = 0; y < SIZE; y += 8) for (let x = 0; x < SIZE; x++) set(x, y, d.grid);
      for (let y = 0; y < SIZE; y++) for (let x = (Math.floor(y / 8) % 2) * 6; x < SIZE; x += 12) set(x, y, d.grid);
    }
    if (d.wave) for (let i = 0; i < 18; i++) {
      const x = Math.floor(r() * SIZE), y = Math.floor(r() * SIZE), l = 2 + Math.floor(r() * 4);
      for (let k = 0; k < l; k++) set(x + k, y, d.wave[0]);
      for (let k = 1; k < l - 1; k++) set(x + k, y + 1, d.wave[1]);
    }
    // pozze d'acqua della palude
    if (d.pools) for (let i = 0; i < 6; i++) {
      const cx = r() * SIZE, cy = r() * SIZE, w = 2 + r() * 4, h = 1 + r() * 2;
      for (let y = -4; y <= 4; y++) for (let x = -7; x <= 7; x++) if ((x * x) / (w * w) + (y * y) / (h * h) < 1) set(Math.floor(cx + x), Math.floor(cy + y), y <= -h + 1 ? d.pools[1] : d.pools[0]);
    }
    // ciuffi d'erba: due o tre fili verticali, scuri alla base e chiari in cima
    for (let i = 0; i < (d.tuft.length ? d.tufts : 0); i++) {
      const x = Math.floor(r() * SIZE), y = Math.floor(r() * SIZE), dk = d.tuft[0], lt = d.tuft[1] || d.tuft[0];
      set(x, y, dk); set(x, y - 1, dk); set(x + 2, y, dk); set(x + 2, y - 1, lt);
      if (r() < 0.6) { set(x + 1, y, dk); set(x + 1, y - 1, dk); set(x + 1, y - 2, lt); }
      if (r() < 0.4) { set(x - 1, y - 1, lt); }
    }
    // fiorellini e sassolini
    for (let i = 0; i < (d.ndots || 0) && d.dots.length; i++) set(Math.floor(r() * SIZE), Math.floor(r() * SIZE), d.dots[Math.floor(r() * d.dots.length)]);
    return px;
  }
  // immagine RGBA per MapLibre: ogni pixel di gioco diventa un quadrato di `s` pixel veri
  function texture(kind, season, s) {
    const px = texPixels(kind, season), W = SIZE * s, data = new Uint8Array(W * W * 4);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const c = hex(px[Math.floor(y / s) * SIZE + Math.floor(x / s)]), o = (y * W + x) * 4;
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
    }
    return { width: W, height: W, data };
  }
  // carica nella mappa le texture che lo stile chiede (nomi tipo "px-grass-inverno")
  const dpr = () => Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)));
  function addTex(gl, id) {
    const m = /^px-([a-z]+)-([a-z]+)$/.exec(id);
    if (!m || !T[m[1]] || gl.hasImage(id)) return;
    gl.addImage(id, texture(m[1], m[2], dpr() * 2), { pixelRatio: dpr() });
  }
  // tutte le texture di una stagione, prima che la mappa le chieda (lo sfondo non le chiede da solo)
  function preload(gl, season) {
    for (const k in T) addTex(gl, `px-${k}-${season}`);
  }
  function attach(gl, season) {
    gl.on('styleimagemissing', ev => addTex(gl, ev.id));
    const pre = () => { try { preload(gl, gl.__pxSeason || season); } catch (e) { /* stile non ancora pronto */ } };
    gl.__pxSeason = season;
    gl.on('styledata', pre);
    pre();
  }
  const base = (kind, season) => ({ ...T[kind], ...((SEASON[season] || {})[kind] || {}) }).base;
  // texture come immagine CSS (per la mappa a immagini e le anteprime)
  function cssTexture(kind, season) {
    const px = texPixels(kind, season), c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d');
    px.forEach((col, i) => { g.fillStyle = col; g.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1); });
    return c.toDataURL();
  }

  // ---------- sprite ----------
  // una griglia di colori diventa un SVG di rettangoli (le righe uguali si uniscono)
  function toSvg(g, cls = '', extra = '', under = '') {
    const H = g.length, W = g[0].length;
    let out = '';
    for (let y = 0; y < H; y++) {
      let x = 0;
      while (x < W) {
        const c = g[y][x];
        if (!c) { x++; continue; }
        let e = x + 1;
        while (e < W && g[y][e] === c) e++;
        out += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${c}"/>`;
        x = e;
      }
    }
    return `<svg class="art pix ${cls}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true">${under}${out}${extra}</svg>`;
  }
  const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill(null));
  const put = (g, x, y, c) => { if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c; };
  // bordo scuro attorno a tutto quello che è disegnato
  function outline(g, c) {
    const H = g.length, W = g[0].length, add = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (g[y][x]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] && g[y + dy][x + dx] !== SH)) add.push([x, y]);
    }
    for (const [x, y] of add) g[y][x] = c;
  }
  const SH = 'rgba(0,0,0,.28)';
  function shadow(g, cx, cy, rx) {
    for (let x = Math.round(cx - rx); x <= Math.round(cx + rx); x++) { put(g, x, cy, SH); if (Math.abs(x - cx) < rx - 1) put(g, x, cy - 1, SH); }
  }
  // macchia tonda con luce da in alto a destra: scuro, medio, chiaro (con un po' di "dithering")
  function blob(g, cx, cy, r, [dk, md, lt], seed = 1) {
    const rr = rnd(seed);
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (dx * dx + dy * dy > r * r) continue;
      const l = (dx * 0.6 - dy * 0.8) / r + (rr() - 0.5) * 0.35;
      put(g, x, y, l > 0.35 ? lt : l < -0.35 ? dk : md);
    }
  }
  const K = '#1f2a1c';   // contorno

  const S = {};
  // abete a tre piani, come nel bosco
  S.pino = () => {
    const g = grid(16, 22), dk = '#24452a', md = '#2f5a34', lt = '#477a45', hl = '#5f9152';
    shadow(g, 8, 21, 5);
    for (let y = 17; y <= 20; y++) { put(g, 7, y, '#5a3b22'); put(g, 8, y, '#7a5233'); }
    const tiers = [[1, 6, 1, 3], [5, 11, 2, 5], [9, 17, 3, 7]];
    for (const [y0, y1, r0, r1] of tiers) for (let y = y0; y <= y1; y++) {
      const r = Math.round(r0 + (r1 - r0) * (y - y0) / (y1 - y0));
      for (let x = 8 - r; x < 8 + r; x++) {
        const side = (x - 8 + 0.5) / r, edge = y === y1;
        put(g, x, y, edge ? dk : side > 0.35 ? lt : side < -0.4 ? dk : md);
      }
      put(g, 8 + Math.max(0, r - 2), y0 + 1, hl);
    }
    put(g, 7, 0, md); put(g, 8, 0, lt);
    outline(g, K);
    return g;
  };
  // albero tondo (latifoglia)
  S.albero = () => {
    const g = grid(18, 20), c = ['#2f5a2c', '#3f7a38', '#5f9a4a'];
    shadow(g, 9, 19, 6);
    for (let y = 12; y <= 18; y++) { put(g, 8, y, '#5a3b22'); put(g, 9, y, '#7a5233'); }
    put(g, 7, 18, '#5a3b22'); put(g, 10, 18, '#7a5233');
    blob(g, 5.5, 9.5, 4.2, c, 3); blob(g, 12.5, 9.5, 4.2, c, 5); blob(g, 9, 6, 5.6, c, 7);
    put(g, 11, 3, '#7fb45c'); put(g, 12, 4, '#7fb45c');
    outline(g, K);
    return g;
  };
  // cespuglio di bacche
  S.cespuglio = (berries = true) => {
    const g = grid(16, 14), c = ['#2c5228', '#3c6e34', '#56904a'];
    shadow(g, 8, 13, 6);
    blob(g, 4.5, 9, 3.6, c, 2); blob(g, 11.5, 9, 3.6, c, 4); blob(g, 8, 6.5, 4.6, c, 6);
    if (berries) for (const [x, y] of [[5, 6], [9, 4], [11, 8], [7, 9], [3, 10], [12, 11]]) { put(g, x, y, '#5a63d8'); put(g, x + 1, y, '#3a3f9a'); }
    outline(g, K);
    return g;
  };
  // ciuffo d'erba alta
  S.erba = () => {
    const g = grid(14, 14), dk = '#3d6a2c', md = '#5a9140', lt = '#7fb85a';
    shadow(g, 7, 13, 5);
    const blades = [[3, 7, dk], [5, 3, md], [7, 1, lt], [9, 4, md], [11, 7, dk], [6, 6, dk], [8, 5, dk]];
    for (const [x, top, col] of blades) for (let y = top; y <= 12; y++) put(g, x + (y < top + 2 && x < 7 ? -1 : y < top + 2 && x > 7 ? 1 : 0), y, col);
    outline(g, K);
    return g;
  };
  // erbe medicinali: ciuffo con fiorellini bianchi
  S.erbe = () => {
    const g = S.erba();
    for (const [x, y] of [[4, 4], [8, 2], [10, 5]]) { put(g, x, y, '#f4f1e2'); put(g, x, y - 1, '#e6cf4a'); }
    return g;
  };
  // roccia (e vena di ferro)
  S.roccia = (ore) => {
    const g = grid(16, 13), c = ['#5f625f', '#868a86', '#aeb2ad'];
    shadow(g, 8, 12, 7);
    blob(g, 6, 8, 4.6, c, 9); blob(g, 10.5, 8.5, 4, c, 11); blob(g, 8.5, 6, 3.8, c, 13);
    for (let x = 2; x < 15; x++) if (g[11] && g[11][x] && g[11][x] !== SH) g[11][x] = '#5f625f';
    if (ore) for (const [x, y] of [[5, 7], [9, 5], [11, 9], [7, 10]]) { put(g, x, y, '#d07a3a'); put(g, x + 1, y, '#9a4e22'); }
    outline(g, K);
    return g;
  };
  S.ferro = () => S.roccia(true);
  // falò: tronchi incrociati, pietre e fiamma che si muove
  S.falo = () => {
    const g = grid(16, 14);
    shadow(g, 8, 13, 6);
    for (let i = 0; i < 10; i++) { put(g, 3 + i, 11 - Math.floor(i / 4), '#7a5233'); put(g, 12 - i, 11 - Math.floor(i / 4), '#5a3b22'); }
    for (const x of [2, 5, 10, 13]) { put(g, x, 12, '#868a86'); put(g, x + 1, 12, '#5f625f'); }
    outline(g, K);
    return g;
  };
  const flame = (x0, y0) => `<g class="flame">` + [
    [3, 0, '#f08a2c'], [2, 1, '#f08a2c'], [3, 1, '#ffd34d'], [4, 1, '#f08a2c'], [1, 2, '#e8602a'], [2, 2, '#f08a2c'], [3, 2, '#ffd34d'], [4, 2, '#ffd34d'], [5, 2, '#f08a2c'],
    [1, 3, '#e8602a'], [2, 3, '#ffd34d'], [3, 3, '#fff2a8'], [4, 3, '#ffd34d'], [5, 3, '#e8602a'], [2, 4, '#e8602a'], [3, 4, '#f08a2c'], [4, 4, '#e8602a'], [4, 0, '#ffd34d'],
  ].map(([x, y, c]) => `<rect x="${x0 + x}" y="${y0 + y}" width="1" height="1" fill="${c}"/>`).join('') + '</g>';
  // tettoia di legno, come nell'esempio
  S.tettoia = () => {
    const g = grid(18, 16), a = '#b8875a', b = '#9a6a3e', c = '#7a5233';
    shadow(g, 9, 15, 8);
    for (let y = 2; y <= 6; y++) for (let x = 1 + (6 - y > 2 ? 1 : 0); x < 17 - (6 - y > 2 ? 1 : 0); x++) put(g, x, y, (x + y) % 3 === 0 ? b : y === 6 ? c : a);
    for (let x = 2; x < 16; x += 3) put(g, x, 3, c);
    for (let y = 7; y <= 14; y++) { put(g, 3, y, c); put(g, 14, y, c); put(g, 4, y, b); }
    outline(g, K);
    return g;
  };
  // tenda
  S.tenda = () => {
    const g = grid(18, 16), lt = '#6e9a52', md = '#557f40', dk = '#3d6230';
    shadow(g, 9, 15, 8);
    for (let y = 2; y <= 14; y++) {
      const r = Math.round((y - 2) * 0.62) + 1;
      for (let x = 9 - r; x < 9 + r; x++) put(g, x, y, x < 9 ? md : lt);
      if (y > 8) for (let x = 8; x < 10 + Math.round((y - 8) * 0.25); x++) put(g, x, y, '#2a3a22');
    }
    put(g, 8, 1, '#7a5233'); put(g, 9, 0, '#7a5233');
    for (let x = 2; x < 16; x++) if (g[14][x] && g[14][x] !== '#2a3a22') g[14][x] = dk;
    outline(g, K);
    return g;
  };
  // animali principali
  S.coniglio = () => {
    const g = grid(14, 12), w = '#efe9df', s = '#cfc6b8';
    shadow(g, 7, 11, 5);
    for (let y = 6; y <= 10; y++) for (let x = 5; x <= 11; x++) put(g, x, y, y > 8 ? s : w);
    for (let y = 4; y <= 7; y++) for (let x = 2; x <= 5; x++) put(g, x, y, w);
    for (let y = 0; y <= 3; y++) { put(g, 3, y, w); put(g, 5, y + 1, s); }
    put(g, 12, 7, '#fff'); put(g, 3, 5, K);
    outline(g, K);
    return g;
  };
  const quad = (col, dark, w = 16, head = true) => {
    const g = grid(w, 13);
    shadow(g, 8, 12, 6);
    for (let y = 5; y <= 8; y++) for (let x = 4; x <= 12; x++) put(g, x, y, y === 8 ? dark : col);
    for (const x of [5, 7, 10, 12]) for (let y = 9; y <= 11; y++) put(g, x, y, dark);
    if (head) for (let y = 3; y <= 6; y++) for (let x = 1; x <= 4; x++) put(g, x, y, col);
    return g;
  };
  S.lupo = () => {
    const c = '#8e959c', d = '#666d74', g = quad(c, d);
    put(g, 1, 2, c); put(g, 3, 2, c); put(g, 2, 4, '#ffcf4a'); put(g, 0, 5, d);
    for (let i = 0; i < 3; i++) put(g, 13 + i, 5 - i, c);
    outline(g, K);
    return g;
  };
  S.cervo = () => {
    const c = '#a8703f', d = '#7d5230', g = quad(c, d);
    for (const [x, y] of [[1, 1], [0, 0], [3, 1], [4, 0], [2, 2]]) put(g, x, y, '#6b4a2a');
    put(g, 2, 4, K); put(g, 13, 5, '#f3ead8');
    outline(g, K);
    return g;
  };
  S.cinghiale = () => {
    const c = '#5c4130', d = '#3e2b20', g = quad(c, d);
    for (let x = 5; x <= 11; x++) put(g, x, 4, d);
    put(g, 2, 4, '#fff'); put(g, 0, 6, '#f3ead8');
    outline(g, K);
    return g;
  };

  // ---------- personaggio ----------
  // look e vestiti come nell'editor, in versione pixel (16x20)
  function player(eq = {}, o = {}) {
    const L = cleanLook(o.look), dye = o.dye || {};
    const skin = LOOK.skin[L.skin], hc = LOOK.hairC[L.hairC], shirt = LOOK.shirt[L.shirt], pants = LOOK.pants[L.pants];
    const col = (k, def) => (k && dye[k]) || def;
    const torso = col(eq.corpo, { giubba: '#8a5a35', armatura: '#b9c0c6', mantello: shirt, maglione: '#b8452f' }[eq.corpo] || shirt);
    const shoe = col(eq.piedi, { stivali: '#6b4527', sandali: '#c9a46a', stivaliMonte: '#4a3a2a' }[eq.piedi] || '#4a3426');
    const g = grid(16, 20);
    const box = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(g, x, y, c); };
    if (!o.swim) shadow(g, 8, 19, 4);
    if (eq.corpo === 'mantello') box(5, 8, 10, 15, shade(col('mantello', '#6b4527'), 0.8));
    if (eq.zaino) box(3, 8, 5, 13, eq.zaino === 'zainoGrande' ? '#5e8a4a' : '#a8703f');
    // testa
    box(6, 2, 10, 6, skin);
    put(g, 9, 4, LOOK.eyes[L.eyes]);
    // capelli
    const hat = { cappello: '#e2c46a', cappuccio: '#7a5233', berretto: '#2f6f8f', cappelloEsp: '#c8b27a', elmo: '#b9c0c6' }[eq.testa];
    if (hat) {
      const h = col(eq.testa, hat);
      box(6, 1, 10, 2, h);
      if (eq.testa === 'cappello' || eq.testa === 'cappelloEsp') box(4, 2, 12, 2, shade(h, 0.85));
      if (eq.testa === 'cappuccio') { box(5, 2, 5, 7, h); box(6, 2, 7, 3, h); }
      if (eq.testa === 'berretto') put(g, 8, 0, '#f3ead8');
    } else if (L.hair !== 5) {
      box(6, 1, 10, 2, hc); box(6, 3, 6, 4, hc);
      if (L.hair === 1) box(5, 2, 6, 7, hc);
      if (L.hair === 2) { box(5, 3, 5, 5, hc); put(g, 4, 5, hc); }
      if (L.hair === 3) { box(5, 1, 11, 1, hc); box(5, 2, 5, 4, hc); }
      if (L.hair === 4) { box(7, 0, 9, 0, hc); }
    }
    if (L.beard === 3) box(7, 5, 10, 6, hc); else if (L.beard === 2) put(g, 9, 6, hc); else if (L.beard === 1) box(8, 5, 10, 5, hc);
    // corpo
    box(5, 7, 10, 12, torso);
    box(5, 12, 10, 12, '#5a3a24');
    if (eq.corpo === 'armatura') box(5, 9, 10, 9, '#7d868e');
    if (eq.cintura === 'borraccia') box(5, 12, 6, 13, '#a8703f');
    // braccio e arma
    const w = eq.arma;
    if (w) {
      const tip = { lancia: '#9aa1a6', spadaFerro: '#c9ced3', asciaFerro: '#c9ced3', picconeFerro: '#c9ced3' }[w] || '#9aa1a6';
      const shaft = w === 'spadaFerro' ? tip : '#8a5a35';
      const len = w === 'lancia' ? 9 : 6;
      for (let i = 0; i < len; i++) put(g, 12 + Math.floor(i / 3), 11 - i, shaft);
      const tx = 12 + Math.floor((len - 1) / 3), ty = 12 - len;
      put(g, tx, ty, tip); put(g, tx + 1, ty, tip);
      if (w.startsWith('ascia')) { put(g, tx + 1, ty + 1, tip); put(g, tx - 1, ty, tip); }
      if (w.startsWith('piccone')) { put(g, tx - 1, ty + 1, tip); put(g, tx + 2, ty + 1, tip); }
    }
    box(11, 8, 11, 11, shade(torso, 0.85)); put(g, 11, 12, skin);
    // gambe (con classi per l'animazione della camminata)
    const legs = !o.swim || !!o.raft;
    outline(g, K);
    let extra = '';
    if (legs) {
      const leg = (x, cls) => `<g class="leg ${cls}"><rect x="${x}" y="13" width="2" height="4" fill="${pants}"/><rect x="${x}" y="17" width="2" height="1" fill="${shoe}"/>` +
        `<rect x="${x - 1}" y="13" width="1" height="5" fill="${K}"/><rect x="${x + 2}" y="13" width="1" height="5" fill="${K}"/><rect x="${x}" y="18" width="2" height="1" fill="${K}"/></g>`;
      extra = leg(5, 'l') + leg(9, 'r');
    } else {
      extra = '<rect x="0" y="13" width="16" height="7" fill="#3f7fb2" opacity=".85"/><rect x="2" y="13" width="3" height="1" fill="#a9cbe4"/><rect x="10" y="14" width="3" height="1" fill="#a9cbe4"/>';
    }
    const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    let under = '';
    if (o.raft === 'barca') {
      // albero e vela dietro, scafo davanti ai piedi
      under = r(-4, -12, 1, 30, '#5a3b22') + r(-3, -11, 2, 24, '#efe6cf') + r(-1, -8, 3, 21, '#efe6cf') + r(2, -4, 3, 17, '#e2d6b8') + r(5, 1, 3, 12, '#e2d6b8') + r(8, 6, 3, 7, '#d3c49f') + r(-3, 4, 11, 1, '#c8553d') + r(-3, 13, 14, 1, K);
      extra += r(-9, 15, 34, 1, K) + r(-8, 16, 32, 2, '#a8703f') + r(-7, 18, 30, 2, '#8a5a35') + r(-5, 20, 26, 2, '#6b4527') + r(-3, 22, 22, 1, K) + r(-8, 16, 32, 1, '#c99a62') + r(-9, 23, 34, 1, '#d9eefa');
    } else if (o.raft) {
      // zattera: tronchi legati con la corda
      under = r(-7, 13, 30, 10, K);
      for (let i = 0; i < 4; i++) under += r(-6, 14 + i * 2, 28, 1, ['#c49158', '#b8834c', '#c49158', '#ab7742'][i]) + r(-6, 15 + i * 2, 28, 1, '#7a5233') + r(-6, 14 + i * 2, 1, 2, '#ddb47c');
      under += r(-3, 14, 1, 8, '#e6d3a0') + r(18, 14, 1, 8, '#e6d3a0') + r(-8, 23, 32, 1, '#d9eefa');
    }
    return toSvg(g, 'pl', extra, under);
  }

  // ---------- eventi del giorno ----------
  S.ev_carico = () => {
    const g = grid(16, 14), a = '#b8875a', b = '#8f6239', c = '#6b4527';
    shadow(g, 8, 13, 7);
    for (let y = 4; y <= 12; y++) for (let x = 2; x <= 13; x++) put(g, x, y, y === 4 || y === 8 ? c : (x === 2 || x === 13 || x === 7) ? b : a);
    for (let y = 4; y <= 12; y++) put(g, 8, y, '#c9a46a');
    for (let x = 2; x <= 13; x++) put(g, x, 6, '#c9a46a');
    put(g, 7, 6, '#e1b545'); put(g, 8, 6, '#e1b545');
    outline(g, K);
    return g;
  };
  S.ev_viandante = () => {
    const g = grid(16, 20), cl = '#6b5a8a', cd = '#4e4166', sk = '#e8c49c';
    shadow(g, 8, 19, 5);
    for (let y = 1; y <= 18; y++) put(g, 13, y, '#7a5233');
    put(g, 12, 1, '#7a5233'); put(g, 13, 0, '#a0763f');
    for (let y = 2; y <= 6; y++) for (let x = 5; x <= 10; x++) put(g, x, y, cl);
    for (let y = 4; y <= 6; y++) for (let x = 7; x <= 10; x++) put(g, x, y, sk);
    put(g, 9, 5, K); for (let x = 7; x <= 10; x++) put(g, x, 7, '#d9d4c8');
    for (let y = 7; y <= 17; y++) { const r = 3 + Math.floor((y - 7) / 4); for (let x = 8 - r; x <= 7 + r; x++) put(g, x, y, x < 8 ? cd : cl); }
    for (let y = 9; y <= 12; y++) put(g, 12, y, sk);
    outline(g, K);
    return g;
  };
  S.ev_meteorite = () => {
    const g = grid(16, 14), c = ['#2e2a2e', '#4a434a', '#6b636b'];
    shadow(g, 8, 13, 7);
    blob(g, 8, 8, 5.2, c, 21);
    for (const [x, y] of [[5, 7], [6, 8], [7, 8], [8, 9], [10, 6], [10, 7], [9, 11], [6, 10]]) put(g, x, y, '#ff8a2c');
    for (const [x, y] of [[7, 9], [10, 7]]) put(g, x, y, '#ffe27a');
    outline(g, K);
    return g;
  };
  S.ev_alveare = () => {
    const g = grid(16, 18), y1 = '#e0a43a', y2 = '#b8782a';
    shadow(g, 8, 17, 4);
    for (let y = 0; y <= 2; y++) put(g, 8, y, '#6b4527');
    for (let y = 3; y <= 15; y++) {
      const r = y < 5 ? 2 : y < 7 ? 4 : y < 13 ? 5 : 3;
      for (let x = 8 - r; x < 8 + r; x++) put(g, x, y, y % 3 === 0 ? y2 : x > 8 ? '#f2c25a' : y1);
    }
    for (let x = 7; x <= 8; x++) put(g, x, 12, '#3a2a1e');
    outline(g, K);
    for (const [x, y] of [[2, 5], [13, 8], [12, 3]]) { put(g, x, y, '#f2c25a'); put(g, x + 1, y, K); }
    return g;
  };

  // ---------- nuovi: palude, bosco fitto, miniere ----------
  const rect = (g, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(g, x, y, c); };
  S.canne = () => {
    const g = grid(16, 20), dk = '#5b6a34', md = '#7d8c46', br = '#6b4527';
    shadow(g, 8, 19, 6);
    for (const [x, top, c] of [[3, 7, dk], [5, 3, md], [7, 6, dk], [8, 1, md], [10, 5, dk], [12, 4, md], [13, 9, dk]]) {
      for (let y = top; y <= 18; y++) put(g, x, y, c);
      if (top < 6) { rect(g, x, top, x, top + 3, br); put(g, x, top - 1, md); }
    }
    outline(g, K);
    return g;
  };
  S.fungo = () => {
    const g = grid(16, 13);
    shadow(g, 8, 12, 6);
    const one = (x, y, r, c, d) => { rect(g, x - 1, y, x, y + 4, '#efe6d2'); for (let i = 0; i < r; i++) rect(g, x - r + i, y - 1 - i, x + r - 1 - i, y - 1 - i, i ? c : d); put(g, x - 2, y - 2, '#f6efe0'); put(g, x + 1, y - 1, '#f6efe0'); };
    one(6, 7, 4, '#c8402f', '#98291d'); one(12, 8, 3, '#b8743a', '#8a5326');
    outline(g, K);
    return g;
  };
  S.miniera = () => {
    const g = grid(24, 20), c = ['#565a58', '#7d827e', '#a5aaa5'];
    shadow(g, 12, 19, 11);
    blob(g, 7, 13, 6, c, 31); blob(g, 17, 13, 6, c, 33); blob(g, 12, 9, 7, c, 35);
    rect(g, 7, 10, 16, 18, '#191512'); rect(g, 6, 9, 7, 18, '#7a5233'); rect(g, 16, 9, 17, 18, '#7a5233'); rect(g, 5, 8, 18, 9, '#9a6a3e');
    rect(g, 9, 18, 14, 18, '#8a5a35'); rect(g, 10, 14, 10, 18, '#9aa1a6'); rect(g, 13, 14, 13, 18, '#9aa1a6');
    put(g, 4, 12, '#d07a3a'); put(g, 19, 11, '#d07a3a'); put(g, 20, 14, '#d07a3a');
    outline(g, K);
    return g;
  };
  S.rana = () => {
    const g = grid(14, 10), c = '#6aa03e', d = '#477028';
    shadow(g, 7, 9, 5);
    rect(g, 3, 4, 10, 7, c); rect(g, 9, 5, 11, 8, d); rect(g, 2, 8, 4, 8, d); rect(g, 3, 7, 8, 7, '#c9d99a');
    rect(g, 3, 2, 4, 3, c); rect(g, 6, 2, 7, 3, c); put(g, 3, 3, K); put(g, 6, 3, K);
    outline(g, K);
    return g;
  };
  // ---------- punti di riferimento, grandi ----------
  const stone = (g, x0, y0, x1, y1, a = '#8d8a80', b = '#a9a69b', l = '#6a675f') => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(g, x, y, y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 3) % 6 === 0 ? l : x > (x0 + x1) / 2 ? b : a);
  };
  S.lm_torre = () => {
    const g = grid(28, 44);
    shadow(g, 14, 43, 11);
    stone(g, 7, 9, 20, 42); stone(g, 5, 38, 22, 42);
    for (const x of [6, 10, 14]) rect(g, x, 4, x + 2, 8, '#8d8a80');
    rect(g, 6, 8, 19, 9, '#6a675f'); rect(g, 18, 9, 20, 14, null);
    rect(g, 11, 33, 16, 42, '#1d1a17'); rect(g, 12, 32, 15, 32, '#1d1a17'); rect(g, 12, 17, 14, 21, '#1d1a17');
    for (const [x, y] of [[7, 20], [8, 21], [7, 26], [8, 27], [8, 28], [19, 30], [18, 31], [19, 32], [20, 36], [7, 36]]) rect(g, x, y, x + 1, y + 1, '#4f7f3a');
    outline(g, K);
    return g;
  };
  S.lm_quercia = () => {
    const g = grid(46, 46), c = ['#234a24', '#35682f', '#558a40'];
    shadow(g, 23, 45, 16);
    rect(g, 19, 26, 27, 44, '#5a3b22'); rect(g, 23, 26, 26, 43, '#7a5233'); rect(g, 15, 42, 31, 44, '#5a3b22'); rect(g, 12, 44, 34, 44, '#5a3b22');
    blob(g, 10, 22, 9, c, 41); blob(g, 36, 22, 9, c, 43); blob(g, 23, 25, 9, c, 44); blob(g, 15, 12, 10, c, 45); blob(g, 31, 12, 10, c, 47); blob(g, 23, 10, 9.5, c, 49);
    for (const [x, y] of [[8, 29], [17, 33], [30, 33], [38, 29]]) { put(g, x, y, K); rect(g, x - 1, y + 1, x + 1, y + 3, '#ffd34d'); put(g, x, y + 2, '#fff2a8'); }
    outline(g, K);
    return g;
  };
  S.lm_faro = (lit) => {
    const g = grid(28, 50);
    shadow(g, 14, 49, 11);
    for (let y = 14; y <= 47; y++) { const r = 5 + Math.floor((y - 14) / 9); const red = Math.floor((y - 14) / 7) % 2 === 1; for (let x = 14 - r; x < 14 + r; x++) put(g, x, y, red ? (x > 14 ? '#c2503c' : '#9c3a2b') : x > 14 ? '#efe9dc' : '#cfc7b6'); }
    rect(g, 6, 12, 21, 13, '#4a4f55'); rect(g, 9, 5, 18, 11, lit ? '#ffd34d' : '#39424a'); rect(g, 11, 6, 16, 10, lit ? '#fff6c8' : '#55616b');
    rect(g, 9, 5, 9, 11, '#4a4f55'); rect(g, 18, 5, 18, 11, '#4a4f55'); rect(g, 8, 4, 19, 4, '#9c3a2b'); rect(g, 10, 2, 17, 3, '#c2503c'); rect(g, 13, 0, 14, 1, '#4a4f55');
    rect(g, 12, 40, 16, 47, '#5a3b22'); rect(g, 13, 24, 15, 27, '#2a3440'); stone(g, 3, 46, 24, 48);
    if (!lit) for (const [x, y] of [[10, 18], [11, 19], [11, 20], [17, 32], [16, 33], [17, 34], [9, 36]]) put(g, x, y, K);
    outline(g, K);
    return g;
  };
  S.lm_faroAcceso = () => S.lm_faro(true);
  S.lm_cerchio = () => {
    const g = grid(46, 28);
    shadow(g, 23, 26, 21);
    const men = (x, y, w, h) => { rect(g, x, y - h, x + w, y, '#7c7a72'); rect(g, x + Math.ceil(w / 2), y - h, x + w, y, '#a3a096'); put(g, x, y - h, null); rect(g, x, y - 2, x + 1, y, '#4f7f3a'); };
    men(12, 14, 4, 9); men(21, 13, 4, 10); men(30, 14, 4, 9);
    rect(g, 11, 3, 26, 5, '#8d8a80');
    men(4, 20, 5, 11); men(37, 20, 5, 11); men(12, 26, 5, 10); men(28, 26, 5, 8);
    rect(g, 20, 18, 25, 20, '#8d8a80'); rect(g, 22, 17, 23, 17, '#7fd0e6');
    outline(g, K);
    return g;
  };
  S.lm_mulino = () => {
    const g = grid(42, 46);
    shadow(g, 21, 45, 11);
    for (let y = 18; y <= 44; y++) { const r = 6 + Math.floor((y - 18) / 7); for (let x = 21 - r; x < 21 + r; x++) put(g, x, y, y % 6 === 5 ? '#b9ac90' : x > 21 ? '#e2d7bf' : '#c9bc9f'); }
    for (let i = 0; i < 7; i++) rect(g, 14 + i, 17 - i, 27 - i, 17 - i, i % 2 ? '#8a4a2c' : '#a65c38');
    rect(g, 18, 36, 23, 44, '#5a3b22'); rect(g, 19, 26, 22, 29, '#2a3440');
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 2; i < 15; i++) {
      const x = 21 + dx * i, y = 18 + dy * i;
      put(g, x, y, '#6b4527'); put(g, x + dx, y, '#6b4527');
      if (i > 4) for (let k = 1; k < 5; k++) put(g, x - dx * k * (dx === dy ? 1 : -1) * 0 + (dx === dy ? k * dx : 0), y + (dx === dy ? 0 : k * dy), k % 2 ? '#f3ead8' : '#d9cfb9');
    }
    rect(g, 20, 17, 22, 19, '#4a3426');
    outline(g, K);
    return g;
  };
  S.lm_statua = () => {
    const g = grid(28, 42), a = '#7f8580', b = '#a4aaa5', d = '#5c625e';
    shadow(g, 14, 41, 11);
    stone(g, 4, 34, 23, 40); rect(g, 6, 32, 21, 33, '#a9a69b');
    rect(g, 8, 17, 19, 31, a); rect(g, 14, 17, 19, 31, b); rect(g, 10, 6, 17, 15, a); rect(g, 14, 6, 17, 15, b);
    rect(g, 9, 4, 18, 6, d); for (const x of [9, 13, 17]) rect(g, x, 2, x + 1, 3, d);
    rect(g, 11, 10, 12, 10, K); rect(g, 15, 10, 16, 10, K); rect(g, 11, 13, 16, 16, d);
    rect(g, 5, 18, 7, 27, a); rect(g, 20, 18, 22, 27, d); rect(g, 13, 12, 14, 31, '#8a5a35');
    for (const [x, y] of [[8, 17], [9, 17], [19, 22], [6, 34], [18, 33], [10, 31], [12, 4]]) rect(g, x, y, x + 1, y + 1, '#4f7f3a');
    outline(g, K);
    return g;
  };
  // ---------- isole ----------
  S.palma = () => {
    const g = grid(24, 28), dk = '#2f6a34', md = '#4a8f3e', lt = '#7bb850';
    shadow(g, 12, 27, 6);
    for (let y = 9; y <= 26; y++) { const x = 13 - Math.round(Math.sin((26 - y) / 17 * 1.5) * 3); rect(g, x - 1, y, x + 1, y, y % 3 ? '#a5784a' : '#7a5233'); put(g, x + 1, y, '#c29a62'); }
    const leaf = (dx, dy, n, c) => { for (let i = 0; i < n; i++) { const x = Math.round(10 + dx * i), y = Math.round(8 + dy * i + i * i * 0.075); rect(g, x, y, x + 1, y + 1, c); put(g, x, y + 2, dk); } };
    leaf(-1, -0.1, 10, md); leaf(1, -0.1, 12, md); leaf(-0.9, -0.8, 9, lt); leaf(0.9, -0.8, 11, lt); leaf(-0.2, -0.75, 7, md); leaf(-0.7, 0.4, 7, dk); leaf(0.8, 0.4, 8, dk);
    rect(g, 8, 10, 9, 11, '#6b4527'); rect(g, 11, 11, 12, 12, '#8a5a35');
    outline(g, K);
    return g;
  };
  S.forziere = () => {
    const g = grid(20, 17), w = '#8a5230', d = '#5e351d', m = '#e2b33c';
    shadow(g, 10, 16, 8);
    rect(g, 2, 3, 17, 14, w); rect(g, 3, 2, 16, 2, w); rect(g, 2, 7, 17, 7, d); for (const y of [4, 10, 13]) rect(g, 2, y, 17, y, '#74431f');
    for (const x of [4, 14]) rect(g, x, 2, x + 1, 14, m);
    rect(g, 8, 6, 11, 9, m); rect(g, 9, 7, 10, 8, K);
    outline(g, K);
    return g;
  };
  S.nido = () => {
    const g = grid(18, 12);
    shadow(g, 9, 11, 7);
    rect(g, 2, 5, 15, 8, '#9a7440'); rect(g, 4, 9, 13, 10, '#7a5a30'); rect(g, 4, 4, 13, 5, '#5e4424');
    for (const [x, y] of [[2, 6], [6, 8], [10, 7], [14, 6], [8, 10]]) rect(g, x, y, x + 1, y, '#c4a060');
    rect(g, 5, 2, 7, 5, '#efe9dc'); rect(g, 10, 2, 12, 5, '#dfe6e2'); put(g, 6, 3, '#b9a98a'); put(g, 11, 4, '#b9a98a');
    outline(g, K);
    return g;
  };
  S.cristalli = () => {
    const g = grid(18, 20), a = '#4aa3c8', b = '#8fdcf0', c = '#dff8ff';
    shadow(g, 9, 19, 7);
    const sp = (x, top, w) => { for (let y = top; y <= 17; y++) { const r = Math.min(w, y - top); rect(g, x - r, y, x + r, y, a); rect(g, x, y, x + r, y, b); } put(g, x, top + 2, c); put(g, x, top + 3, c); };
    sp(5, 8, 2); sp(13, 6, 2); sp(9, 1, 3);
    rect(g, 2, 16, 15, 18, '#7d827e'); rect(g, 4, 16, 7, 16, '#a5aaa5');
    outline(g, K);
    return g;
  };
  S.granchio = () => {
    const g = grid(18, 12), c = '#d2553a', d = '#9a3624';
    shadow(g, 9, 11, 6);
    rect(g, 5, 4, 12, 8, c); rect(g, 6, 3, 11, 3, c); rect(g, 5, 8, 12, 8, d); rect(g, 6, 4, 8, 4, '#ee8a6a');
    rect(g, 1, 2, 3, 4, c); rect(g, 14, 2, 16, 4, c); put(g, 2, 1, d); put(g, 15, 1, d); put(g, 4, 5, d); put(g, 13, 5, d);
    for (const x of [3, 4, 13, 14]) rect(g, x, 8, x, 10, d);
    put(g, 7, 2, K); put(g, 10, 2, K);
    outline(g, K);
    return g;
  };
  S.cocco = () => {
    const g = grid(15, 14);
    blob(g, 7, 7, 5, ['#5a3820', '#7d522f', '#a5784a'], 61);
    rect(g, 4, 5, 10, 8, '#f6f1e4'); rect(g, 5, 6, 9, 7, '#d8eef0');
    outline(g, K);
    return g;
  };
  S.scala = () => {
    const g = grid(18, 26);
    shadow(g, 9, 25, 7);
    rect(g, 1, 1, 16, 9, '#2a1d14'); rect(g, 1, 1, 16, 1, '#c99a62');
    for (let i = 0; i < 8; i++) { const y = 24 - i * 3; rect(g, 3, y - 1, 14, y - 1, '#ddb47c'); rect(g, 3, y, 14, y + 1, i % 2 ? '#a0703f' : '#8f6236'); }
    rect(g, 1, 2, 2, 24, '#6b4527'); rect(g, 15, 2, 16, 24, '#6b4527');
    outline(g, K);
    return g;
  };
  // la stessa scala vista dal piano di sopra: un'apertura nel pavimento con il parapetto
  S.scalaGiu = () => {
    const g = grid(22, 18);
    rect(g, 2, 4, 19, 16, '#1d140e');
    for (let i = 0; i < 4; i++) { rect(g, 5, 5 + i * 3, 16, 5 + i * 3, ['#5a3d24', '#7a5533', '#a0703f', '#ddb47c'][i]); rect(g, 5, 6 + i * 3, 16, 6 + i * 3, ['#3a2717', '#4f3620', '#6b4527', '#8f6236'][i]); }
    rect(g, 1, 1, 20, 2, '#a0703f'); rect(g, 1, 3, 2, 16, '#7a5233'); rect(g, 19, 3, 20, 16, '#7a5233'); for (const x of [6, 11, 16]) rect(g, x, 2, x, 5, '#7a5233');
    outline(g, K);
    return g;
  };
  S.cannocchiale = () => {
    const g = grid(18, 22);
    shadow(g, 9, 21, 7);
    for (let i = 0; i < 10; i++) { put(g, 9 - Math.round(i * 0.5), 11 + i, '#7a5233'); put(g, 9 + Math.round(i * 0.5), 11 + i, '#7a5233'); put(g, 9, 11 + i, '#5a3b22'); }
    for (let i = 0; i < 13; i++) { const y = 11 - Math.round(i * 0.6), w = i > 8 ? 2 : 1; rect(g, 2 + i, y - w, 2 + i, y + w, i === 4 || i === 9 ? '#8a6a1e' : '#d9a93a'); }
    rect(g, 15, 1, 15, 6, '#8fdcf0');
    outline(g, K);
    return g;
  };
  // ---------- mobili ----------
  S.tavolo = () => {
    const g = grid(18, 14);
    shadow(g, 9, 13, 8);
    rect(g, 1, 4, 16, 8, '#b8875a'); rect(g, 1, 6, 16, 6, '#a0703f'); rect(g, 1, 9, 16, 9, '#7a5233');
    rect(g, 2, 10, 3, 12, '#7a5233'); rect(g, 14, 10, 15, 12, '#7a5233');
    rect(g, 4, 4, 6, 6, '#efe9dc'); put(g, 5, 5, '#c8402f'); rect(g, 11, 2, 12, 5, '#7fa8c8');
    outline(g, K);
    return g;
  };
  S.camino = () => {
    const g = grid(18, 22);
    shadow(g, 9, 21, 8);
    stone(g, 5, 1, 12, 8); stone(g, 1, 9, 16, 20); rect(g, 1, 8, 16, 9, '#7a5233');
    rect(g, 5, 13, 12, 20, '#1d1612'); rect(g, 5, 19, 12, 20, '#5a3b22');
    outline(g, K);
    return g;
  };
  S.dispensa = () => {
    const g = grid(16, 20), w = '#8a5a35';
    shadow(g, 8, 19, 7);
    rect(g, 1, 1, 14, 18, w); for (const y of [3, 9, 15]) rect(g, 2, y, 13, y + (y === 15 ? 2 : 4), '#4a2f1b');
    rect(g, 3, 5, 5, 7, '#c8402f'); rect(g, 7, 4, 9, 7, '#e0a43a'); rect(g, 11, 6, 12, 7, '#6aa03e');
    rect(g, 3, 11, 6, 13, '#d9c9a0'); rect(g, 9, 10, 10, 13, '#7fa8c8'); rect(g, 4, 16, 11, 17, '#b8875a');
    outline(g, K);
    return g;
  };
  S.tappeto = () => {
    const g = grid(22, 14);
    rect(g, 1, 1, 20, 12, '#a8402f'); rect(g, 3, 3, 18, 10, '#d9a521'); rect(g, 4, 4, 17, 9, '#a8402f');
    for (let x = 6; x <= 15; x += 3) rect(g, x, 6, x + 1, 7, '#f3ead8');
    for (let y = 1; y <= 12; y += 2) { put(g, 0, y, '#f3ead8'); put(g, 21, y, '#f3ead8'); }
    return g;
  };
  S.finestra = () => {
    const g = grid(18, 16);
    for (let y = 1; y <= 14; y++) rect(g, 0, y, 17, y, y % 4 === 0 ? '#3f2614' : '#6d4527');
    rect(g, 4, 3, 13, 12, '#c99a62'); rect(g, 5, 4, 12, 11, '#8cc4e0'); rect(g, 8, 4, 9, 11, '#c99a62'); rect(g, 5, 7, 12, 8, '#c99a62'); put(g, 6, 5, '#e4f4fb'); put(g, 11, 9, '#e4f4fb');
    outline(g, K);
    return g;
  };
  S.ponte = () => {
    const g = grid(20, 14);
    rect(g, 0, 9, 19, 13, '#3f7fb2');
    for (let x = 1; x < 19; x += 3) rect(g, x, 4, x + 1, 9, (x % 2) ? '#c89c64' : '#b8875a');
    rect(g, 0, 3, 19, 3, '#7a5233'); rect(g, 0, 10, 19, 10, '#5a3b22');
    for (const x of [1, 10, 18]) rect(g, x, 1, x, 12, '#5a3b22');
    return g;
  };
  // ---------- oggetti ----------
  S.zuppaFunghi = () => {
    const g = grid(16, 14);
    rect(g, 2, 6, 13, 9, '#8a5a35'); rect(g, 4, 10, 11, 11, '#6b4527'); rect(g, 3, 5, 12, 6, '#d9b27a');
    rect(g, 5, 4, 7, 5, '#c8402f'); rect(g, 9, 5, 11, 5, '#b8743a'); put(g, 6, 1, '#cfd8dc'); put(g, 9, 2, '#cfd8dc');
    outline(g, K);
    return g;
  };
  S.lente = () => {
    const g = grid(16, 16);
    blob(g, 8, 8, 6, ['#6fb3d2', '#a5d8ec', '#e4f6fc'], 51);
    outline(g, '#c99a2e');
    return g;
  };

  // ---------- conversione automatica in pixel dei disegni ----------
  // ogni disegno SVG viene ridotto a una griglia piccola con bordo netto: tutto lo stile resta uniforme
  const baked = {};
  async function bakeOne(key, N) {
    const svg = art(key).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"');
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N), p = d.data, out = new Uint8ClampedArray(p);
    const solid = i => p[i + 3] > 110;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      if (solid(i)) { out[i + 3] = 255; continue; }
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < N && Y < N && solid((Y * N + X) * 4); });
      if (near) { out[i] = 31; out[i + 1] = 42; out[i + 2] = 28; out[i + 3] = 255; }
      else if (p[i + 3] > 20 && y > N * 0.75 && p[i] < 80) { out[i] = 0; out[i + 1] = 0; out[i + 2] = 0; out[i + 3] = 70; }   // ombra a terra
      else out[i + 3] = 0;
    }
    d.data.set(out);
    g.putImageData(d, 0, 0);
    baked[key] = c.toDataURL();
  }
  let bakeP = null;
  function bake() {
    if (bakeP) return bakeP;
    bakeP = (async () => {
      const keys = Object.keys(ART);
      for (let i = 0; i < keys.length; i += 12) {
        await Promise.all(keys.slice(i, i + 12).map(k => bakeOne(k, 26).catch(() => {})));
        await new Promise(r => setTimeout(r, 0));   // non bloccare il gioco
      }
    })();
    return bakeP;
  }
  const on = () => document.body.classList.contains('pixel');

  // colori delle chiome per stagione
  const LEAF = { autunno: ['#7a3e1a', '#c0662a', '#e3a33c'] };
  const SNOWY = ['lm_quercia', 'lm_cerchio', 'miniera', 'pino', 'albero', 'cespuglio', 'tettoia', 'tenda', 'roccia', 'ferro'];
  function seasonal(g, key, season) {
    if (season === 'autunno' && (key === 'albero' || key === 'lm_quercia')) {
      const map = { '#234a24': LEAF.autunno[0], '#35682f': LEAF.autunno[1], '#558a40': LEAF.autunno[2], '#2f5a2c': LEAF.autunno[0], '#3f7a38': LEAF.autunno[1], '#5f9a4a': LEAF.autunno[2], '#7fb45c': '#f0c35a' };
      for (const row of g) for (let x = 0; x < row.length; x++) if (map[row[x]]) row[x] = map[row[x]];
    }
    if (season === 'inverno' && SNOWY.includes(key)) {
      // neve sopra: il primo pixel colorato di ogni colonna (e a volte il secondo) diventa bianco
      for (let x = 0; x < g[0].length; x++) {
        let n = 0;
        for (let y = 0; y < g.length && n < 2; y++) {
          const c = g[y][x];
          if (!c || c === SH) continue;
          if (c === K) { if (n === 0) continue; break; }
          if (c === '#5a3b22' || c === '#7a5233') break;
          g[y][x] = n ? '#d6e2e8' : '#f6fafc';
          n++;
          if ((x * 7) % 3 === 0) break;
        }
      }
    }
    return g;
  }
  const gcache = {};
  // griglia di colori di uno sprite (per disegnare decorazioni direttamente sul terreno)
  function gridOf(key, season = 'primavera', variant = '') {
    const ck = key + season + variant;
    if (!gcache[ck]) gcache[ck] = seasonal(variant === 'nobacche' ? S[key](false) : S[key](), key, season);
    return gcache[ck];
  }
  const tcache = {};
  function texPixelsC(kind, season) {
    const k = kind + season;
    return tcache[k] || (tcache[k] = texPixels(kind, season));
  }
  const cache = {};
  function sprite(key, season = 'primavera') {
    if (!S[key]) return null;
    const ck = key + season;
    if (!cache[ck]) cache[ck] = toSvg(seasonal(S[key](), key, season), '', key === 'falo' ? flame(5, 3) : key === 'camino' ? flame(5, 14) : '');
    return cache[ck];
  }
  return { texture, attach, preload, base, cssTexture, sprite, player, has: k => !!S[k], bake, baked, on, grid: gridOf, texPixels: texPixelsC };
})();
