// SHGame — motore di gioco (beta single player)
'use strict';
(() => {
  const SAVE_KEY = 'shg-save-v1';
  const VIEW_RANGE = 420;   // metri entro cui mostrare le entità
  const GPS_RANGE = 25;     // in modalità GPS si interagisce da più lontano
  const SPEED = 7.5;        // m/s
  const ANIMAL_SPEED = 1.45; // gli animali accelerano insieme al giocatore
  const $ = s => document.querySelector(s);
  const now = () => Date.now();

  let S = null;             // stato salvato
  let map, playerEl;
  const ents = new Map();   // id -> entità caricate
  const chunks = new Map(); // chiave -> [id]
  const wolves = [];
  let target = null, moveTo = null, gather = null, attackCd = 0;
  let destMarker = null, gpsWatch = null;
  let lastChunkPos = null;
  let running = false, lastT = 0, uiTimer = 0, visTimer = 0, wolfTimer = 0, saveTimer = 0;
  let facing = 0, moving = false, nightLight = 0, chestId = null, ambT = 0;
  let W = { kind: 'sereno', temp: 18, wind: 5, real: false }, weatherAt = 0, weatherPos = null, weatherBusy = false;
  let fireT = 0, boltT = 10, fish = null, wasNight = null;
  let season = 'primavera', petE = null, merchantE = null, footAcc = 0, rippleT = 0, scoreT = 20, wmap = null, wmLayer = null, wmBase = null;
  const feet = [];
  let swimM = 0, wakeM = 0;
  let atHome = false, homeT = 0, terr = null, rel = null, terrT = 0, swimming = false, sailing = false, drownT = 0, walkAcc = 0, playerKey = '';
  const keys = new Set();
  const joy = { id: null, x: 0, y: 0 };

  // ---------- Stato ----------
  function newState(pos) {
    return {
      v: 1, pos: { ...pos }, home: { ...pos },
      hp: 100, food: 100, water: 100, energy: 100,
      inv: {}, time: 0.08, day: 1, structs: [], dep: {}, gps: false, nextId: 1,
      stats: { kills: 0, crafted: 0, built: 0 },
      eq: {}, xp: {}, perks: [], pts: 0,
      pins: [], found: [], tut: 0, rec: {}, seenVer: GAME_VERSION, look: { ...DEFAULT_LOOK }, name: '',
    };
  }
  // aggiunge i campi nuovi ai salvataggi delle versioni precedenti
  function migrate(s) {
    s.stats = s.stats || { kills: 0, crafted: 0, built: 0 };
    s.c = s.c || {};
    for (const k of ['gather', 'craft', 'build', 'kill']) s.c[k] = s.c[k] || {};
    s.c.nights = s.c.nights || 0;
    s.c.drinks = s.c.drinks || 0;
    s.c.fontanelle = s.c.fontanelle || [];
    s.c.explore = s.c.explore || 0;
    s.c.fish = s.c.fish || 0;
    s.c.caught = s.c.caught || 0;
    s.c.repairs = s.c.repairs || 0;
    s.c.sieges = s.c.sieges || 0;
    for (const st of s.structs) {
      const d = STRUCTS[st.type];
      if (d.hp && st.hp == null) st.hp = d.hp;
      if (d.trap && st.uses == null) st.uses = d.uses;
    }
    s.dur = s.dur || {};
    s.q = s.q || { done: [] };
    s.opt = Object.assign({ sound: true, vib: true, realWeather: true }, s.opt || {});
    for (const st of s.structs) if (st.type === 'cassa' && !st.items) st.items = {};
    s.c.sailed = s.c.sailed || 0;
    s.c.walked = s.c.walked || 0;
    s.flask = s.flask || 0;
    s.look = cleanLook(s.look);
    s.name = s.name || '';
    if (s.inv.borraccia > 0 && !s.eq.cintura) {
      s.eq.cintura = 'borraccia';
      s.inv.borraccia--; if (!s.inv.borraccia) delete s.inv.borraccia;
    }
    // l'acqua nello zaino finisce nella borraccia
    if (s.eq.cintura === 'borraccia' && s.inv.acqua > 0) {
      const n = Math.min(FLASK_MAX - s.flask, s.inv.acqua);
      s.flask += n; s.inv.acqua -= n; if (!s.inv.acqua) delete s.inv.acqua;
    }
    s.c.trades = s.c.trades || 0;
    s.pins = s.pins || [];
    s.found = (s.found || []).filter(f => f.t !== 'meraviglia' || String(f.id).startsWith('lm'));   // i vecchi luoghi famosi non esistono più
    s.trail = s.trail || {};
    s.isl = s.isl || {};       // isole visitate
    s.spot = s.spot || {};     // isole e luoghi visti con il cannocchiale
    s.up = s.up ? 1 : 0;       // piano della casa in cui ti trovi
    s.rec = s.rec || {};
    if (s.tut === undefined) s.tut = 99;   // le partite già iniziate saltano il tutorial
    s.xp = s.xp || {};
    s.perks = s.perks || [];
    s.pts = s.pts || 0;
    s.durMax = s.durMax || {};
    if (!s.eq) {
      // salvataggi vecchi: indossa subito il meglio che hai nello zaino
      s.eq = {};
      const score = it => it.dmg || it.slots || it.armor || it.warm || 1;
      for (const k of Object.keys(s.inv)) {
        const it = ITEMS[k];
        if (!it || !it.slot || !(s.inv[k] > 0)) continue;
        const cur = s.eq[it.slot];
        if (cur && score(ITEMS[cur]) >= score(it)) continue;
        if (cur) s.inv[cur] = (s.inv[cur] || 0) + 1;
        s.eq[it.slot] = k;
        s.inv[k]--; if (s.inv[k] <= 0) delete s.inv[k];
      }
    }
    for (const k of ['planted', 'caves', 'landmarks', 'dyed', 'houses', 'isles']) s.c[k] = s.c[k] || 0;
    // pavimenti delle versioni precedenti: si agganciano alla griglia
    for (const st of s.structs) {
      if (st.type !== 'pavimento' || st.g) continue;
      const z = Math.round(st.lat * 100) / 100, g = { X: st.lng * 111320 * Math.cos(z * Math.PI / 180) / (CELL / 2), Y: st.lat * 111320 / (CELL / 2) };
      st.g = { x: 2 * Math.round(g.X / 2), y: 2 * Math.round(g.Y / 2), z };
      st.lat = st.g.y * (CELL / 2) / 111320; st.lng = st.g.x * (CELL / 2) / (111320 * Math.cos(z * Math.PI / 180));
    }
    s.sick = s.sick || 0;
    s.diary = s.diary || {};
    s.dRew = s.dRew || [];
    s.dye = s.dye || {};
    for (const st of s.structs) {
      if (STRUCTS[st.type].store && !st.items) st.items = {};
      if (st.type === 'orto' && st.crop === undefined) st.crop = 'bacche';
      if (st.type === 'stalla' && !st.herd) st.herd = {};
    }
    return s;
  }
  const inc = (obj, k, n = 1) => { obj[k] = (obj[k] || 0) + n; };
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function totalLevel() { return Object.keys(SKILLS).reduce((n, k) => n + levelOf(S.xp[k] || 0), 0); }
  function save() {
    if (!S) return;
    S.savedAt = now();
    const r = S.rec;
    r.bestDay = Math.max(r.bestDay || 1, S.day);
    r.level = Math.max(r.level || 8, totalLevel());
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ignora */ }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return s && s.v === 1 && s.pos ? s : null;
    } catch (e) { return null; }
  }

  // ---------- Utilità ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hour = () => (6 + S.time * 24) % 24;
  const isNight = () => { const h = hour(); return h >= 20 || h < 6; };
  // l'acqua nella borraccia vale come acqua per le ricette
  const count = it => (S.inv[it] || 0) + (it === 'acqua' && S.eq.cintura === 'borraccia' ? S.flask : 0);
  const has = (it, n = 1) => count(it) >= n;
  function addItems(items, mult = 1) {
    for (const k in items) S.inv[k] = (S.inv[k] || 0) + items[k] * mult;
  }
  function slotsUsed(inv) {
    let n = 0;
    for (const k in inv) if (inv[k] > 0) n += Math.ceil(inv[k] / stackOf(k));
    return n;
  }
  // equipaggiamento, talenti ed esperienza
  const P = id => S.perks.includes(id);
  const owns = k => has(k) || Object.values(S.eq).includes(k);
  function toolSet() {
    const t = { ...S.inv };
    for (const k of Object.values(S.eq)) if (k) t[k] = (t[k] || 0) + 1;
    return t;
  }
  function gear(prop) {
    let v = 0;
    for (const k of Object.values(S.eq)) if (k && typeof ITEMS[k][prop] === 'number') v += ITEMS[k][prop];
    return v;
  }
  const lv = sk => levelOf(S.xp[sk] || 0);
  const PET_SLOTS = 3;   // il cane porta qualcosa per te
  function capacity(eq = S.eq) {
    return BASE_SLOTS + (eq.zaino ? ITEMS[eq.zaino].slots : 0) + (S.pet && !(S.pet.down > now()) ? PET_SLOTS : 0);
  }
  function armorCut() { return Math.min(0.6, gear('armor') * 0.04); }
  function hurtPlayer(dmg) {
    const d = dmg * (1 - armorCut()) * (P('pelleDura') ? 0.85 : 1);
    S.hp -= d;
    return d;
  }
  function addXp(sk, n) {
    if (!n || !SKILLS[sk]) return;
    const before = lv(sk);
    const ring = S.eq.accessorio && ITEMS[S.eq.accessorio].xpMul;
    if (ring) n *= ring;
    if (S.rested && S.rested.day === S.day) n *= 1 + S.rested.n * 0.05;   // hai dormito in una casa accogliente
    S.xp[sk] = (S.xp[sk] || 0) + n;
    const after = lv(sk);
    if (after > before) {
      S.pts += after - before;
      SFX.play('quest'); HAPTIC.buzz([30, 40, 30, 40, 60]);
      toast(`⭐ ${SKILLS[sk].icon} ${SKILLS[sk].name}: livello ${after}! Punto talento: tocca la ⭐ su Inventario`, 'quest');
      floatText(`⭐ Livello ${after}`, 'gold');
      $('#bar').classList.add('pts');
      if (!$('#sheet').hidden) renderSheet();
    }
  }
  const perksReady = () => PERKS.filter(x => !P(x.id) && lv(x.skill) >= x.lv);
  function unlockPerk(id) {
    const pk = PERKS.find(x => x.id === id);
    if (!pk || P(id) || S.pts < 1 || lv(pk.skill) < pk.lv) return;
    S.pts--;
    S.perks.push(id);
    SFX.play('craft'); HAPTIC.buzz(30);
    toast(`Talento sbloccato: ${pk.name}`, 'quest');
    if (!S.pts) $('#bar').classList.remove('pts');
    renderSheet();
  }
  // mette addosso un oggetto dello zaino (quello che c'era torna nello zaino)
  function equip(k, quiet) {
    const it = ITEMS[k];
    if (!it || !it.slot || !has(k)) return false;
    const old = S.eq[it.slot];
    const inv = { ...S.inv, [k]: S.inv[k] - 1 };
    if (old) inv[old] = (inv[old] || 0) + 1;
    if (slotsUsed(inv) > capacity({ ...S.eq, [it.slot]: k })) { if (!quiet) toast('Non c\'è spazio nello zaino per scambiarli', 'warn'); return false; }
    for (const x in inv) if (!(inv[x] > 0)) delete inv[x];
    S.inv = inv;
    S.eq[it.slot] = k;
    if (!quiet) {
      SFX.play('pickup'); HAPTIC.buzz(15);
      toast(`${it.slot === 'arma' ? 'Impugni' : it.slot === 'zaino' ? 'Usi' : 'Indossi'}: ${it.name} ${it.icon}`);
      renderSheet();
    }
    refreshPlayer(true);
    return true;
  }
  function unequip(slot) {
    const k = S.eq[slot];
    if (!k) return;
    const inv = { ...S.inv, [k]: (S.inv[k] || 0) + 1 };
    const eq = { ...S.eq }; delete eq[slot];
    if (slotsUsed(inv) > capacity(eq)) return toast('Lo zaino è troppo pieno per toglierlo', 'warn');
    S.inv = inv;
    S.eq = eq;
    SFX.play('pickup');
    toast(`Hai tolto: ${ITEMS[k].name}`);
    refreshPlayer(true);
    renderSheet();
  }
  // disegna il personaggio con quello che indossa (e l'attrezzo che sta usando)
  // stile pixel (predefinito): sprite e personaggio in pixel art
  const pixelOn = () => true;   // il mondo è in pixel art
  const pArt = (eq, o) => pixelOn() ? PIX.player(eq, o) : playerArt(eq, o);
  function setHudIcons() {
    const hud = { hp: art('heart'), food: art('i_carneCotta'), water: art('i_acqua'), energy: art('bolt') };
    for (const k in hud) $(`#st-${k} i`).innerHTML = hud[k];
  }
  function applyPixel() {
    document.body.classList.toggle('pixel', pixelOn());
    setHudIcons();
    if (!$('#sheet').hidden) renderSheet();
    if (petE) { petE.marker.remove(); petE = null; }   // il cane si ridisegna al prossimo passo
    for (const e of ents.values()) if (e.marker && !(e.ref && (e.ref.g || e.ref.e || e.ref.b))) show(e, false);
    playerKey = '';
    refreshPlayer(true);
    updateVisibility();
  }
  function refreshPlayer(force) {
    if (!playerEl) return;
    const eq = { ...S.eq };
    if (gather && gather.tool) eq.arma = gather.tool;
    const raft = sailing && (owns('barca') ? 'barca' : true);
    const key = JSON.stringify(eq) + JSON.stringify(S.look) + JSON.stringify(S.dye) + swimming + raft;
    if (key === playerKey && !force) return;
    playerKey = key;
    playerEl.querySelector('span').innerHTML = pArt(eq, { swim: swimming, raft, look: S.look, dye: S.dye });
  }
  // quanti pezzi di k entrano ancora in inv
  function roomFor(inv, cap, k) {
    const st = stackOf(k), n = inv[k] || 0;
    const partial = n % st ? st - (n % st) : 0;
    return partial + Math.max(0, cap - slotsUsed(inv)) * st;
  }
  // aggiunge ciò che entra nello zaino; restituisce ciò che non entra
  function give(items) {
    const lost = {};
    for (const k in items) {
      const fit = Math.min(items[k], roomFor(S.inv, capacity(), k));
      if (fit > 0) S.inv[k] = (S.inv[k] || 0) + fit;
      if (items[k] - fit > 0) lost[k] = items[k] - fit;
    }
    if (Object.keys(lost).length) toast(`Zaino pieno! Perso: ${itemsText(lost)}`, 'warn');
    return lost;
  }
  function fitsAll(items) {
    const tmp = { ...S.inv };
    for (const k in items) {
      if (roomFor(tmp, capacity(), k) < items[k]) return false;
      tmp[k] = (tmp[k] || 0) + items[k];
    }
    return true;
  }
  function canPay(cost) { return Object.keys(cost).every(k => has(k, cost[k])); }
  function pay(cost) {
    for (const k in cost) {
      let n = cost[k];
      if (k === 'acqua' && (S.inv.acqua || 0) < n) { const f = Math.min(S.flask, n - (S.inv.acqua || 0)); S.flask -= f; n -= f; }
      if (!n) continue;
      S.inv[k] -= n; if (S.inv[k] <= 0) delete S.inv[k];
    }
  }
  function itemsText(items) {
    return Object.entries(items).map(([k, n]) => `${n} ${ITEMS[k].icon}`).join('  ');
  }
  function defOf(e) {
    return e.kind === 'node' ? NODES[e.type] : e.kind === 'animal' ? ANIMALS[e.type] : STRUCTS[e.type];
  }
  function nearStruct(type, p = S.pos, r = STATION_RANGE) {
    return S.structs.some(s => (s.type === type || (type === 'falo' && s.type === 'camino')) && !s.out && dist(s, p) <= r);
  }
  function nearLight(p, extra = 0) {
    return S.structs.some(s => (s.type === 'falo' && !s.out && dist(s, p) <= 28 + extra) ||
      ((s.type === 'torcia' || s.type === 'camino') && !s.out && dist(s, p) <= 12 + extra)) || chapterLight(p);
  }
  const maxDur = k => S.durMax[k] || DURABILITY[k];
  function durOf(k) { return S.dur[k] ?? maxDur(k); }
  // usa il miglior attrezzo della lista; si consuma e può rompersi
  function useTool(list) {
    const k = (list || []).find(t => owns(t));
    if (!k || !DURABILITY[k]) return null;
    if (P('martello') && /^(ascia|piccone)/.test(k) && Math.random() < 0.5) return k;
    S.dur[k] = durOf(k) - 1;
    if (S.dur[k] <= 0) {
      delete S.dur[k];
      delete S.durMax[k];
      const slot = Object.keys(S.eq).find(sl => S.eq[sl] === k);
      if (slot && !has(k)) { delete S.eq[slot]; refreshPlayer(true); }
      else { S.inv[k]--; if (S.inv[k] <= 0) delete S.inv[k]; }
      toast(`${ITEMS[k].icon} ${ITEMS[k].name} si è rotta! Creane un'altra`, 'warn');
      SFX.play('error'); HAPTIC.buzz([50, 50, 50]);
    } else if (S.dur[k] === 10) {
      toast(`${ITEMS[k].icon} ${ITEMS[k].name} è quasi rotta: riparala al banco da lavoro`, 'warn');
    }
    return k;
  }
  function repair(k) {
    if (!nearStruct('banco')) return toast('Serve un banco da lavoro 🛠️ qui vicino', 'warn');
    const cost = REPAIR[k];
    if (!canPay(cost)) return toast(`Per riparare servono ${itemsText(cost)}`, 'warn');
    pay(cost);
    S.dur[k] = maxDur(k);
    S.c.repairs++;
    addXp('arte', 3);
    SFX.play('craft');
    toast(`${ITEMS[k].name} riparata`);
    renderSheet();
  }
  function entName(e) {
    const d = defOf(e);
    if (e.look && e.name) return e.name;
    return e.name ? `${d.name} · ${e.name}` : d.name;
  }
  function weaponDmg() {
    const w = S.eq.arma ? ITEMS[S.eq.arma] : null;
    let d = w ? w.dmg : 6;
    for (const k of Object.values(S.eq)) if (k && ITEMS[k].dmgMul) d *= ITEMS[k].dmgMul;
    if (P('forza')) d *= 1.15;
    d *= 1 + (lv('lotta') - 1) * 0.02;
    return Math.round(d);
  }
  const wallMax = s => s.max || STRUCTS[s.type].hp;
  function costOf(d) {
    if (!P('ingegnere') || d.wall || d.trap || d.floor) return d.cost;
    const c = {};
    for (const k in d.cost) c[k] = Math.ceil(d.cost[k] * 0.75);
    return c;
  }
  function isGone(e) {
    if (e.kind === 'struct') return false;
    if (e.dead || e.sunk || e.hide) return true;
    const t = S.dep[e.id];
    return !!(t && t > now());
  }

  // ---------- Messaggi ----------
  // avvisi in coda: al massimo 2 a schermo, gli altri aspettano il loro turno
  const toastQ = [];
  let toastOn = 0;
  function toast(msg, cls = '') {
    if (toastQ.some(t => t.msg === msg)) return;
    toastQ.push({ msg, cls, at: Date.now() });
    if (toastQ.length > 6) toastQ.splice(0, toastQ.length - 6);
    toastNext();
  }
  function toastNext() {
    // un avviso rimasto in coda troppo a lungo non serve più (tranne premi e missioni)
    while (toastQ.length && toastQ[0].cls !== 'quest' && Date.now() - toastQ[0].at > 4000) toastQ.shift();
    if (toastOn >= 2 || !toastQ.length) return;
    const { msg, cls } = toastQ.shift();
    const el = document.createElement('div');
    el.className = 'toast ' + cls;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    toastOn++;
    const life = cls === 'quest' ? 3000 : 2400, quick = toastQ.length ? 0.6 : 1;
    setTimeout(() => el.classList.add('out'), life * quick);
    setTimeout(() => { el.remove(); toastOn--; toastNext(); }, life * quick + 500);
  }

  function floatText(txt, cls = '') {
    const el = document.createElement('div');
    el.className = 'float ' + cls;
    el.textContent = txt;
    $('#floats').appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
  function modal(html, buttons) {
    const box = $('#modal .box');
    box.innerHTML = html + '<div class="btns"></div>';
    for (const [label, fn, cls] of buttons) {
      const b = document.createElement('button');
      b.textContent = label;
      if (cls) b.className = cls;
      b.onclick = () => { $('#modal').hidden = true; fn && fn(); };
      box.querySelector('.btns').appendChild(b);
    }
    $('#modal').hidden = false;
  }

  // ---------- Entità e marker ----------
  function refreshStruct(s) {
    const e = ents.get('s' + s.id);
    if (e && e.marker) { show(e, false); show(e, true); }
  }
  // disegni grandi, che si vedono da lontano
  const BIG = { lm_torre: 112, lm_quercia: 128, lm_faro: 128, lm_faroAcceso: 128, lm_cerchio: 104, lm_mulino: 122, lm_statua: 108, miniera: 80, palma: 76 };
  function makeMarker(e) {
    if (e.kind === 'struct' && e.ref && (e.ref.g || e.ref.e || e.ref.b)) {
      const m = gridShape(e.type, e.ref.g || e.ref.b, e.ref.e, { open: e.ref.open });
      if (e.ref.e) m.on('click', ev => { if (ev.originalEvent) L.DomEvent.stop(ev.originalEvent); onEntityTap(e); });
      return m;
    }
    const d = defOf(e);
    const look = e.look ? 'lm_' + e.look : e.type, big = BIG[look];
    const px = pixelOn() && PIX.sprite(look === 'scala' && S.up ? 'scalaGiu' : look, season);
    const pic = px || art(e.type);
    const cls = `${e.remote ? 'remote ' : ''}ent k-${e.kind} t-${e.type}${d.cls ? ' ' + d.cls : ''}${e.ref && e.ref.out ? ' out' : ''}${d.wall ? ' wall' : ''}${pic ? ' has-art' : ''}${px ? ' px' : ''}${big ? ' big' : ''}${isGone(e) ? ' spent' : ''}${S.up && sameFloor(e) ? ' upent' : ''}`;
    const size = big || (px ? (e.type === 'pino' || e.type === 'albero' ? 72 : e.type === 'scala' ? 58 : e.type === 'rana' || e.type === 'fungo' || e.type === 'granchio' ? 36 : e.type === 'canne' ? 62 : d.home ? 48 : e.kind === 'struct' ? 58 : 50)
      : d.landmark ? 66 : e.type === 'orso' || e.type === 'capobranco' || e.type === 'albero' || e.type === 'pino' ? 56 : e.kind === 'struct' ? 50 : 46);
    const crop = e.type === 'orto' && e.ref.crop ? `<em class="crop">${CROPS[e.ref.crop].icon}</em>` : '';
    const m = L.marker([e.lat, e.lng], {
      icon: L.divIcon({ className: cls, html: `<span>${pic || d.icon}</span>${crop}<i class="hp"><b></b></i>`, iconSize: [size, size], iconAnchor: [size / 2, size * (px ? 0.94 : 0.8)] }),
      keyboard: false, riseOnHover: false, zIndexOffset: d.floor || d.rug ? -2000 : 0,
    });
    m.on('click', ev => { if (ev.originalEvent) L.DomEvent.stop(ev.originalEvent); onEntityTap(e); });
    return m;
  }
  function show(e, on) {
    if (on && !e.marker) { e.marker = makeMarker(e); e.marker.addTo(map); updateHpBar(e); }
    else if (!on && e.marker) { e.marker.remove(); e.marker = null; }
  }
  function updateHpBar(e) {
    if (!e.marker) return;
    let hp, max;
    if (e.kind === 'animal') { hp = e.hp; max = ANIMALS[e.type].hp; }
    else if (e.kind === 'struct' && STRUCTS[e.type].hp) { hp = e.ref.hp; max = wallMax(e.ref); }
    else return;
    if (e.ref && e.ref.e) { buildRedraw(); return; }
    const el = e.marker.getElement();
    if (!el) return;
    el.classList.toggle('hurt', hp < max);
    el.querySelector('.hp b').style.width = (100 * hp / max) + '%';
  }
  function initEnt(e) {
    if (e.kind === 'animal') {
      e.hp = ANIMALS[e.type].hp;
      e.home = { lat: e.lat, lng: e.lng };
      e.cd = 0; e.wt = null; e.wtT = 0; e.aggro = false;
    }
    return e;
  }
  function addChunk(key, list) {
    const ids = [];
    for (const e of list) {
      if (ents.has(e.id)) continue;
      ents.set(e.id, initEnt(e));
      ids.push(e.id);
    }
    chunks.set(key, ids);
  }
  function removeChunk(key) {
    for (const id of chunks.get(key) || []) {
      const e = ents.get(id);
      if (!e) continue;
      if (target === e) target = null;
      show(e, false);
      ents.delete(id);
    }
    chunks.delete(key);
  }
  function structEnt(s) {
    return { id: 's' + s.id, kind: 'struct', type: s.type, lat: s.lat, lng: s.lng, ref: s };
  }
  function loadStructs() {
    for (const s of S.structs) { const e = structEnt(s); ents.set(e.id, e); }
  }

  function updateChunks() {
    const [cx, cy] = cellOf(S.pos);
    const R = 4, need = new Set();
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) {
      const key = `c${cx + dx}_${cy + dy}`;
      need.add(key);
      if (!chunks.has(key)) addChunk(key, genCell(cx + dx, cy + dy));
    }
    for (const key of [...chunks.keys()]) if (key[0] === 'c' && !need.has(key)) removeChunk(key);

  }

  function updateVisibility() {
    const t = now();
    for (const [id, until] of Object.entries(S.dep)) if (until <= t) delete S.dep[id];
    for (const e of ents.values()) {
      if (e.kind === 'animal' && e.dead && !S.dep[e.id] && !e.wolf) {
        e.dead = false; e.hp = ANIMALS[e.type].hp; e.lat = e.home.lat; e.lng = e.home.lng; e.aggro = false;
      }
      // risorse e animali capitati in acqua: spariscono, qualcuno diventa un relitto
      if (e.wet === undefined && e.kind !== 'struct' && !e.wolf && !(NODES[e.type] && NODES[e.type].water) && dist(e, S.pos) < VIEW_RANGE) {
        const t = TERRAIN.at(e);
        if (t) {
          e.wet = t === 'acqua';
          if (e.wet) {
            if (e.kind === 'node' && rng(strHash(e.id))() < 0.12) { show(e, false); e.type = 'relitto'; }
            else e.sunk = true;
          }
        }
      }
      // niente erba o cespugli sul pavimento di casa
      if (e.kind === 'node') e.hide = !!houseAt(e);
      // i luoghi già esplorati restano al loro posto, un po' spenti
      const stays = e.kind === 'node' && NODES[e.type].explore && !e.hide && !e.sunk, gone = isGone(e);
      show(e, (!gone || stays) && dist(e, S.pos) < VIEW_RANGE && !(e.kind === 'struct' && offFloor(e)));
      if (stays && e.marker && e.marker.getElement()) e.marker.getElement().classList.toggle('spent', gone);
    }
  }

  // ---------- Input ----------
  function onEntityTap(e) {
    if (isGone(e)) return NODES[e.type] && NODES[e.type].explore ? toast(`${entName(e)}: l'hai già esplorato, torna più avanti`) : undefined;
    if (e.remote) return toast(`${STRUCTS[e.type].name} di ${e.nick}`);
    if (S.up && !sameFloor(e)) return toast('Sei al piano di sopra: scendi dalla scala 🪜', 'warn');
    if (S.gps && dist(e, S.pos) > GPS_RANGE) {
      toast(`Avvicinati: ${entName(e)} è a ${Math.round(dist(e, S.pos))} m`);
      return;
    }
    cancelGather();
    target = e; moveTo = null;
    setDest(null);
  }
  function onMapTap(ev) {
    if (placing) {
      // sposta la struttura dove hai toccato (entro la distanza massima)
      let q = { lat: ev.latlng.lat, lng: ev.latlng.lng };
      const dd = dist(S.pos, q);
      if (dd > PLACE_RANGE) { const v = vecM(S.pos, q); q = offsetM(S.pos, v.x / dd * (PLACE_RANGE - 1), v.y / dd * (PLACE_RANGE - 1)); }
      placing.p = q;
      refreshPlace();
      return;
    }
    if (!running || S.gps) return;
    cancelGather();
    target = null;
    moveTo = { lat: ev.latlng.lat, lng: ev.latlng.lng };
    setDest(moveTo);
  }
  function setDest(p) {
    if (!p) { if (destMarker) destMarker.remove(); destMarker = null; return; }
    if (!destMarker) destMarker = L.circleMarker([p.lat, p.lng], { radius: 7, className: 'dest', interactive: false }).addTo(map);
    else destMarker.setLatLng([p.lat, p.lng]);
  }
  function inputVec() {
    let x = 0, y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y += 1;
    if (keys.has('s') || keys.has('arrowdown')) y -= 1;
    x += joy.x; y += joy.y;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y, l: Math.min(1, l) };
  }
  function setupJoystick() {
    const pad = $('#joy'), knob = $('#knob');
    const R = 46;
    const upd = ev => {
      const r = pad.getBoundingClientRect();
      let dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
      const l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      joy.x = dx / R; joy.y = -dy / R;
    };
    pad.addEventListener('pointerdown', ev => {
      joy.id = ev.pointerId; pad.setPointerCapture(ev.pointerId); upd(ev); ev.preventDefault();
    });
    pad.addEventListener('pointermove', ev => { if (ev.pointerId === joy.id) upd(ev); });
    const end = ev => {
      if (ev.pointerId !== joy.id) return;
      joy.id = null; joy.x = joy.y = 0; knob.style.transform = '';
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
  }
  function setupKeys() {
    addEventListener('keydown', ev => {
      if (!running || ev.target.tagName === 'INPUT') return;
      const k = ev.key.toLowerCase();
      keys.add(k);
      if (k === 'e' || k === ' ') { ev.preventDefault(); $('#act').click(); }
      if (k === 'i') openSheet('inv');
      if (k === 'c') openSheet('craft');
      if (k === 'b') openSheet('build');
      if (k === 'm') openSheet('quest');
      if (k === 'escape') closeSheet();
    });
    addEventListener('keyup', ev => keys.delete(ev.key.toLowerCase()));
    addEventListener('blur', () => keys.clear());
  }

  // ---------- Azioni ----------
  function markWorking(e, on) {
    const el = e && e.marker && e.marker.getElement();
    if (el) el.classList.toggle('working', on);
  }
  function cancelGather() { if (gather) markWorking(gather.ent, false); gather = null; $('#progress').hidden = true; }

  function interact(e) {
    if (e.kind === 'node') {
      if (gather && gather.ent === e) return;
      const d = NODES[e.type];
      if (d.water) {
        startGather(e, 0.7, () => {
          S.water = Math.min(100, S.water + 40);
          S.c.drinks++;
          diaryAdd(e.type);
          if (e.type === 'sorgente' && Math.random() < SICK_WATER) getSick('l\'acqua della sorgente non era pulita');
          if (e.type === 'fontanella' && !S.c.fontanelle.includes(e.id)) { S.c.fontanelle.push(e.id); discover(e); }
          let msg = '+40 sete';
          if (owns('borraccia') && S.flask < FLASK_MAX) { S.flask = FLASK_MAX; msg += '  · borraccia piena 🫗'; }
          SFX.play('drink');
          floatText(msg, 'blue');
        });
        return;
      }
      if (d.cave && S.eq.accessorio !== 'lanterna') {
        toast('È buio pesto: indossa una lanterna 🏮 per entrare nella grotta', 'warn'); SFX.play('error');
        target = null; return;
      }
      const g = d.gather(toolSet());
      if (g.error) { toast(g.error, 'warn'); SFX.play('error'); target = null; return; }
      if (Object.keys(g.items).every(k => roomFor(S.inv, capacity(), k) <= 0)) {
        toast('Zaino pieno! Usa una cassa o butta qualcosa', 'warn'); SFX.play('error');
        target = null; return;
      }
      // talenti e livello dell'abilità
      const items = { ...g.items }, sk = GATHER_SKILL[e.type];
      let time = g.time;
      const tree = e.type === 'albero' || e.type === 'pino';
      if (tree && P('colpoDeciso')) items.legno += 1;
      if (tree && P('abbattitore') && Math.random() < 0.25) items.legno *= 2;
      if (tree && P('boscaiolo')) time *= 0.65;
      if (e.type === 'roccia' && P('occhio')) items.pietra = (items.pietra || 0) + 1;
      if ((e.type === 'ferro' || e.type === 'rottami') && P('venaRicca') && items.ferroGrezzo) items.ferroGrezzo += 1;
      if ((e.type === 'erba' || e.type === 'cespuglio') && P('maniSvelte')) time *= 0.6;
      if (e.type === 'cespuglio' && P('erborista') && Math.random() < 0.2) items.benda = 1;
      if (items.bacche) items.bacche = Math.max(1, items.bacche + ({ inverno: -2, estate: 1, autunno: 2 }[season] || 0));
      if (sk) time *= 1 - (lv(sk) - 1) * 0.03;
      const tool = (TOOL_FOR[e.type] || []).find(t => owns(t));
      startGather(e, time * (S.energy < 10 ? 1.6 : 1), () => {
        const lost = give(items);
        for (const k in items) inc(S.c.gather, k, items[k] - (lost[k] || 0));
        useTool(TOOL_FOR[e.type]);
        if (sk) addXp(sk, d.explore ? 12 : 4);
        if (d.explore) { S.c.explore++; discover(e); toast(`Hai esplorato: ${entName(e)}`); }
        diaryAdd(e.type);
        if (d.cave) {
          S.c.caves++;
          if (Math.random() < 0.35) { hurtPlayer(12); SFX.play('hurt'); HAPTIC.buzz(60); floatText('🦇 -12', 'red'); toast('🦇 Pipistrelli! Ti hanno graffiato', 'warn'); }
        }
        if (d.landmark) {
          S.c.landmarks++;
          addXp('vita', 30);
          SFX.play('quest');
          toast(`🏆 Hai visitato un luogo famoso: ${e.name || d.name}!`, 'quest');
        }
        SFX.play('pickup');
        S.dep[e.id] = now() + d.respawn * 1000 * (season === 'primavera' ? 0.75 : 1);
        S.energy = Math.max(0, S.energy - 2);
        gatherFx(e, items);
        if (d.explore) { const el = e.marker && e.marker.getElement(); if (el) el.classList.add('spent'); } else show(e, false);
        floatText('+' + itemsText(items));
        chapterFound(e);
      }, tool);
    } else if (e.kind === 'animal') {
      if (attackCd > 0) return;
      attackCd = P('furia') ? 0.42 : 0.6;
      const ad = ANIMALS[e.type];
      if (ad.tame) { target = null; return tameDog(e); }
      if (ad.catchable && has('corda', ropes(ad))) return catchAnimal(e);
      const dmg = weaponDmg();
      if (S.eq.arma) useTool([S.eq.arma]);
      addXp('lotta', 1);
      facing = Math.atan2(vecM(S.pos, e).y, vecM(S.pos, e).x);
      playerEl.classList.remove('atk'); void playerEl.offsetWidth; playerEl.classList.add('atk');
      e.hp -= dmg;
      e.aggro = true;
      S.energy = Math.max(0, S.energy - 1);
      floatText('-' + dmg, 'red');
      SFX.play('hit'); HAPTIC.buzz(15);
      if (e.marker) {
        const el = e.marker.getElement();
        if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
      }
      updateHpBar(e);
      if (e.hp <= 0) killAnimal(e);
    } else {
      structAction(e);
      target = null;
    }
  }
  const GATHER_SFX = { palma: 'chop', nido: 'grass', cristalli: 'metal', forziere: 'stone', canne: 'grass', fungo: 'grass', miniera: 'metal', grotta: 'stone', albero: 'chop', pino: 'chop', roccia: 'stone', ferro: 'metal', erba: 'grass', cespuglio: 'bush',
    rottami: 'metal', rovine: 'stone', magazzino: 'bush', farmacia: 'bush' };
  function startGather(e, dur, done, tool) {
    gather = { ent: e, t: 0, dur, done, sfx: GATHER_SFX[e.type], beat: -1, tool };
    facing = Math.atan2(vecM(S.pos, e).y, vecM(S.pos, e).x);
    markWorking(e, true);
    $('#progress').hidden = false;
  }
  function catchAnimal(e) {
    if (roomFor(S.inv, capacity(), e.type) <= 0) { target = null; return toast('Zaino pieno', 'warn'); }
    pay({ corda: ropes(ANIMALS[e.type]) });
    give({ [e.type]: 1 });
    S.c.caught++;
    addXp('caccia', 6);
    SFX.play('pickup');
    toast(`Hai catturato: ${ANIMALS[e.type].name} ${ANIMALS[e.type].icon}`);
    e.dead = true;
    show(e, false);
    target = null;
    S.dep[e.id] = now() + ANIMALS[e.type].respawn * 1000;
  }
  const ropes = ad => ad.catchable === true ? 1 : ad.catchable || 1;
  function tameDog(e) {
    if (S.pet) return toast(`Hai già un cane: ${S.pet.name} 🐕`);
    const food = has('carneCotta') ? 'carneCotta' : has('carne') ? 'carne' : null;
    if (!food) return toast('Il cane ha fame: portagli della carne 🍖 per farlo amico', 'warn');
    pay({ [food]: 1 });
    e.dead = true; show(e, false);
    S.dep[e.id] = now() + ANIMALS[e.type].respawn * 1000;
    S.pet = { name: 'Fido', hp: 60, max: 60 };
    addXp('caccia', 10);
    SFX.play('quest'); HAPTIC.buzz([30, 30, 60]);
    askText('🐕 Hai un nuovo amico!', 'Ti seguirà e ti difenderà dai lupi. Come lo chiami?', 'Fido', n => { S.pet.name = n.slice(0, 16) || 'Fido'; toast(`${S.pet.name} è il tuo cane 🐕`); });
  }
  function killAnimal(e) {
    const d = ANIMALS[e.type];
    const drops = { ...d.drops };
    if (P('macellaio') && drops.carne) drops.carne++;
    if (P('conciatore') && drops.pelle) drops.pelle++;
    give(drops);
    S.stats.kills++;
    inc(S.c.kill, e.type);
    const xp = Math.max(3, Math.round(d.hp / 5));
    if (d.dmg) addXp('lotta', xp);
    if (!e.wolf) addXp('caccia', xp);
    SFX.play('pickup');
    toast(`${d.name} abbattuto: ${itemsText(drops)}`);
    e.dead = true;
    show(e, false);
    if (target === e) target = null;
    if (e.wolf) {
      wolves.splice(wolves.indexOf(e), 1);
      ents.delete(e.id);
    } else {
      S.dep[e.id] = now() + d.respawn * 1000;
    }
  }
  function structAction(e) {
    const s = e.ref;
    if (s.out) {
      if (!has('legno', 2)) return toast('Il fuoco è spento: servono 2 legno per riaccenderlo', 'warn');
      if (isWet() && !covered(s)) return toast('Piove troppo: costruisci una tettoia 🛖 vicino al fuoco', 'warn');
      pay({ legno: 2 });
      s.out = false;
      refreshStruct(s);
      SFX.play('crackle', 0.4);
      return toast(`${STRUCTS[s.type].name} riacceso 🔥`);
    }
    const sd = STRUCTS[e.type];
    if (e.type === 'porta' && s.e && s.hp >= wallMax(s)) {
      s.open = !s.open;
      gridDirty();
      refreshStruct(s);
      SFX.play('build', 0.5);
      return toast(s.open ? '🚪 Porta spalancata: anche gli animali possono entrare' : '🚪 Porta chiusa: tu passi, gli animali no');
    }
    if (sd.wall) {
      if (s.hp >= wallMax(s)) return toast(`${sd.name}: integro (${Math.round(s.hp)}/${wallMax(s)})`);
      if (!canPay(sd.repair)) return toast(`Per riparare servono ${itemsText(sd.repair)}`, 'warn');
      pay(sd.repair);
      s.hp = wallMax(s);
      updateHpBar(ents.get('s' + s.id));
      SFX.play('build');
      return toast(`${sd.name} riparato`);
    }
    if (sd.trap) return toast(`Trappola: ancora ${s.uses} colpi`);
    if (sd.event) return eventAction(e);
    if (sd.chapter) return chapterAction();
    switch (s.type) {
      case 'tenda': return sleep(s);
      case 'orto': return ortoAction(s);
      case 'letto': return sleep(s);
      case 'tavolo': return openSheet('inv');
      case 'scala': return useStairs(s);
      case 'cannocchiale': return lookFar(s);
      case 'falo': case 'banco': case 'fornace': case 'camino':
        return openSheet('craft');
      case 'mercante':
        return openTrade();
      case 'cassa': case 'armadio': case 'dispensa':
        chestId = s.id;
        return openSheet('chest');
      case 'pollaio': {
        s.hens = s.hens || 0;
        if (s.hens > 0) {
          const eggs = Math.min(8, Math.floor((now() - s.t) / (P('polliceVerde') ? 100000 : 150000) * s.hens));
          if (eggs > 0) { give({ uovo: eggs }); s.t = now(); addXp('raccolta', 2); SFX.play('pickup'); floatText(`+${eggs} 🥚`); }
          else toast(`Le galline stanno covando… (${s.hens} 🐔)`);
        }
        const add = Math.min(4 - s.hens, S.inv.gallina || 0);
        if (add > 0) {
          if (!s.hens) s.t = now();
          s.hens += add;
          S.inv.gallina -= add; if (!S.inv.gallina) delete S.inv.gallina;
          toast(`Hai messo ${add} 🐔 nel pollaio (${s.hens}/4)`);
        } else if (!s.hens) toast('Il pollaio è vuoto: cattura una gallina 🐔 con una corda');
        return;
      }
      case 'stalla': return stallAction(s);
      default:
        toast(STRUCTS[s.type].name);
    }
  }
  // ---- orto: semina, annaffia, raccogli ----
  function cropTime(s) {
    const c = CROPS[s.crop];
    return c.time * 1000 * ({ inverno: 1.5, estate: 0.85 }[season] || 1) * (P('polliceVerde') ? 0.8 : 1) / (s.wet ? 1.35 : 1);
  }
  function cropLeft(s) { return s.crop ? cropTime(s) - (now() - s.t) : 0; }
  function ortoAction(s) {
    if (!s.crop) return openPlant(s);
    const c = CROPS[s.crop], left = cropLeft(s);
    if (left <= 0) {
      const out = { ...c.out };
      const k = Object.keys(out)[0];
      if (s.fert) out[k] += 2;
      if (P('polliceVerde')) out[k] += 1;
      if (c.back) out[c.seed] = c.back;
      if (!fitsAll(out)) { SFX.play('error'); return toast('Zaino pieno: fai spazio per il raccolto', 'warn'); }
      give(out);
      diaryAdd(s.crop);
      addXp('raccolta', 6);
      SFX.play('bush'); HAPTIC.buzz(20);
      floatText('+' + itemsText(out));
      s.wet = false; s.fert = false;
      if (c.regrow || !c.seed) s.t = now();
      else s.crop = null;
      refreshStruct(s);
      return;
    }
    const pct = Math.round(100 * (1 - left / cropTime(s)));
    const btns = [['Chiudi', null, 'primary']];
    if (!s.wet && has('acqua')) btns.push(['💧 Annaffia', () => { pay({ acqua: 1 }); const t = cropTime(s); s.wet = true; s.t = now() - (now() - s.t) * cropTime(s) / t; SFX.play('drink'); toast('Orto annaffiato: crescerà più in fretta 💧'); }]);
    if (!s.fert && has('marcio')) btns.push(['🪱 Concima', () => { pay({ marcio: 1 }); s.fert = true; SFX.play('bush'); toast('Concimato: il raccolto sarà più ricco'); }]);
    btns.push(['Estirpa', () => { s.crop = null; s.wet = s.fert = false; refreshStruct(s); toast('Orto svuotato'); }, 'ghost']);
    modal(`<h2>${c.icon} ${c.name}</h2><i class="qbar big"><b style="width:${pct}%"></b></i>` +
      `<p>Pronto tra <b>${fmtTime(left)}</b>${season === 'inverno' ? ' (d\'inverno cresce piano)' : ''}.</p>` +
      `<p class="note">${s.wet ? '💧 Annaffiato' : '💧 Non annaffiato: con l\'acqua (anche dalla borraccia) cresce prima'} · ${s.fert ? '🪱 Concimato' : '🪱 Il cibo marcio fa da concime'}</p>`, btns);
  }
  function openPlant(s) {
    const btns = [];
    for (const [k, c] of Object.entries(CROPS)) {
      if (c.seed && !has(c.seed)) continue;
      btns.push([`${c.icon} ${c.name}`, () => {
        if (c.seed) pay({ [c.seed]: 1 });
        else if (!has('bacche', 2)) return toast('Servono 2 bacche da piantare', 'warn');
        else pay({ bacche: 2 });
        s.crop = k; s.t = now(); s.wet = false; s.fert = false;
        S.c.planted++;
        addXp('raccolta', 3);
        SFX.play('bush');
        toast(`Hai piantato: ${c.name} ${c.icon}`);
        refreshStruct(s);
      }]);
    }
    const list = Object.values(CROPS).map(c => `<li>${c.icon} <b>${c.name}</b> · ${fmtTime(c.time * 1000)} · ${c.seed ? `${ITEMS[c.seed].icon} ${ITEMS[c.seed].name} (hai ${S.inv[c.seed] || 0})` : '2 bacche'}${c.regrow ? ' · ricresce' : ''}</li>`).join('');
    modal(`<h2>🌱 Cosa vuoi piantare?</h2><ul class="crops">${list}</ul><p class="note">I semi si trovano nei magazzini, dal mercante e tornano col raccolto.</p>`,
      [...btns, ['Annulla', null, 'ghost']]);
  }
  function fmtTime(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    return sec >= 60 ? `${Math.floor(sec / 60)} min ${sec % 60 ? (sec % 60) + ' s' : ''}`.trim() : `${sec} s`;
  }
  // ---- stalla: latte e lana ----
  function stallAction(s) {
    s.herd = s.herd || {};
    const tot = () => (s.herd.mucca || 0) + (s.herd.pecora || 0);
    if (tot()) {
      const el = now() - s.t;
      const milk = Math.min(6, Math.floor(el / 200000 * (s.herd.mucca || 0)));
      const wool = Math.min(6, Math.floor(el / 300000 * (s.herd.pecora || 0)));
      const out = {};
      if (milk) out.latte = milk;
      if (wool) out.lana = wool;
      if ((milk || wool) && !fitsAll(out)) toast('Zaino pieno: latte e lana restano nella stalla', 'warn');
      else if (milk || wool) { give(out); s.t = now(); addXp('raccolta', 3); SFX.play('pickup'); floatText('+' + itemsText(out)); }
      else toast(`Gli animali pascolano… (${s.herd.mucca || 0} 🐄 · ${s.herd.pecora || 0} 🐑)`);
    }
    let added = 0;
    for (const k of ['mucca', 'pecora']) {
      while (tot() < 4 && S.inv[k] > 0) {
        if (!tot()) s.t = now();
        s.herd[k] = (s.herd[k] || 0) + 1;
        S.inv[k]--; if (!S.inv[k]) delete S.inv[k];
        added++;
      }
    }
    if (added) toast(`Nella stalla: ${s.herd.mucca || 0} 🐄 · ${s.herd.pecora || 0} 🐑 (${tot()}/4)`);
    else if (!tot()) toast('La stalla è vuota: cattura una mucca 🐄 (2 corde) o una pecora 🐑 (1 corda)');
  }
  function sleep(s) {
    if (siegeNow()) return toast('Non puoi dormire durante un assedio! Difendi il campo', 'warn');
    S.home = { lat: s.lat, lng: s.lng };
    if (isNight()) {
      if (hour() >= 20) S.day++;
      S.time = 0;
      S.energy = 100;
      S.food = Math.max(5, S.food - 15);
      S.water = Math.max(5, S.water - 20);
      const bed = s.type === 'letto', floor = homeOk(s) || (bed && S.structs.some(x => STRUCTS[x.type].floor && dist(x, s) < 6));
      S.hp = Math.min(100, S.hp + (bed ? 50 : 30) + (floor ? 10 : 0));
      if (floor) { S.food = Math.min(100, S.food + 5); S.water = Math.min(100, S.water + 5); }
      S.c.nights++;
      const cozy = comfort(houseAt(s));
      S.rested = cozy ? { day: S.day, n: cozy } : null;
      addXp('vita', 15);
      clearWolves();
      fadeScreen();
      if (cozy) toast(`🏡 Casa accogliente (${cozy}/${COZY.length}): oggi impari il ${cozy * 5}% più in fretta`, 'quest');
      toast(`Buongiorno! Giorno ${S.day}${homeOk(s) ? ' · hai dormito a casa 🏠' : s.type === 'letto' ? ' · hai dormito benissimo 🛏️' : ''}`);
    } else {
      S.time = Math.min(S.time + 1 / 24, 0.5833); // massimo fino alle 20:00
      S.energy = Math.min(100, S.energy + 50);
      fadeScreen();
      toast('Hai riposato un\'ora. Il punto di rinascita è qui.');
    }
    save();
  }
  // quanto è accogliente la casa: conta i tipi diversi di mobili
  const COZY = ['letto', 'camino', 'tavolo', 'dispensa', 'tappeto', 'finestra', 'armadio', 'scala'];
  function comfort(h) {
    if (!h || !h.ok) return 0;
    return COZY.filter(k => S.structs.some(s => s.type === k && (s.e ? h.walls.includes(s) : houseAt(s) === h))).length;
  }
  function fadeScreen() {
    const f = $('#fade');
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  }
  function drinkFlask() {
    if (!owns('borraccia')) return toast('Crea una borraccia 🫗 per portarti dietro l\'acqua', 'warn');
    if (!S.flask) return toast('La borraccia è vuota: riempila bevendo a una fonte 💧 o fontanella ⛲', 'warn');
    if (S.water >= 97) return toast('Non hai sete');
    S.flask--;
    S.water = Math.min(100, S.water + FLASK_SIP);
    SFX.play('drink'); HAPTIC.buzz(15);
    floatText(`🫗 +${FLASK_SIP} sete · restano ${S.flask}`, 'blue');
    updateHud();
    renderSheet();
  }
  function useItem(id) {
    const it = ITEMS[id];
    if (!it.use || !(S.inv[id] > 0)) return;
    S.inv[id]--;
    if (S.inv[id] <= 0) delete S.inv[id];
    const u = it.use;
    const table = u.food && S.structs.some(s => s.type === 'tavolo' && dist(s, S.pos) < 12);
    if (u.food) S.food = clamp(S.food + u.food * (table ? 1.25 : 1), 0, 100);
    if (u.water) S.water = clamp(S.water + u.water, 0, 100);
    if (u.hp) S.hp = clamp(S.hp + u.hp, 0, 100);
    if (it.cure && S.sick > 0) { S.sick = 0; toast('💊 Stai meglio: sei guarito!', 'quest'); }
    else if (SICK_RISK[id] && Math.random() < SICK_RISK[id] * (P('pelleDura') ? 0.7 : 1)) getSick(id === 'marcio' ? 'il cibo era marcio' : `${it.name.toLowerCase()} crudo`);
    SFX.play(it.verb === 'Bevi' ? 'drink' : it.verb === 'Mangia' ? 'eat' : 'pickup');
    floatText(`${it.icon} ${it.verb.toLowerCase()}${table ? ' a tavola +25%' : ''}`);
    renderSheet();
  }
  function craft(r) {
    if (r.once && owns(Object.keys(r.out)[0])) return toast('Ce l\'hai già', 'warn');
    if (r.needs && !nearStruct(r.needs)) return toast(`Devi essere vicino a: ${STRUCTS[r.needs].name}`, 'warn');
    if (!canPay(r.in)) return toast('Materiali insufficienti', 'warn');
    const backup = { ...S.inv }, flask = S.flask;
    pay(r.in);
    if (!fitsAll(r.out)) { S.inv = backup; S.flask = flask; SFX.play('error'); return toast('Zaino pieno: fai spazio prima di creare', 'warn'); }
    addItems(r.out);
    if (r.needs === 'falo' && ITEMS[Object.keys(r.out)[0]].use && Math.random() < 0.2 && fitsAll(r.out) && S.structs.some(s => s.type === 'camino' && dist(s, S.pos) < 14)) {
      addItems(r.out);
      setTimeout(() => toast('🍽️ Il camino rende: una porzione in più!', 'quest'), 350);
    }
    S.stats.crafted++;
    const id = Object.keys(r.out)[0];
    inc(S.c.craft, id);
    diaryAdd(id);
    if (DURABILITY[id]) {
      if (P('maniOro')) S.durMax[id] = Math.round(DURABILITY[id] * 1.5); else delete S.durMax[id];
      S.dur[id] = maxDur(id);
    }
    addXp('arte', ITEMS[id].tier ? 8 : 4);
    SFX.play('craft'); HAPTIC.buzz(20);
    toast(`Creato: ${ITEMS[id].name} ${ITEMS[id].icon}`);
    // si indossa da solo se quel posto è libero
    const sl = ITEMS[id].slot;
    if (sl && !S.eq[sl] && equip(id, true)) setTimeout(() => toast(`${sl === 'arma' ? 'Impugni' : sl === 'zaino' ? 'Usi' : 'Indossi'}: ${ITEMS[id].name}`), 300);
    renderSheet();
  }

  // ---------- Casa: pavimento a griglia, muri sui bordi, porte ----------
  // Griglia di celle da CELL metri. Coordinate "raddoppiate": centro cella (2x,2y), bordi (2x±1,2y) e (2x,2y±1).
  const CELL = 16, KM = 111320, DIRS = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  const cosZ = z => Math.cos(z * Math.PI / 180);
  const toG = (p, z) => ({ X: p.lng * KM * cosZ(z) / (CELL / 2), Y: p.lat * KM / (CELL / 2) });
  const fromG = (X, Y, z) => ({ lat: Y * (CELL / 2) / KM, lng: X * (CELL / 2) / (KM * cosZ(z)) });
  const gk = (z, x, y) => z + '|' + x + ':' + y;
  // banda di latitudine della griglia: quella dei pavimenti vicini, così tutto combacia
  function gridZ(p) {
    const f = S.structs.find(t => (t.g || t.b) && dist(t, p) < 120);
    return f ? (f.g || f.b).z : Math.round(p.lat * 100) / 100;
  }
  function cellOfP(p, z) { const g = toG(p, z); return { x: 2 * Math.round(g.X / 2), y: 2 * Math.round(g.Y / 2), z }; }
  let gridCache = null;
  const gridDirty = () => { gridCache = null; buildRedraw(); };
  function grid() {
    if (gridCache) return gridCache;
    const floors = new Map(), edges = new Map();
    const bridges = new Map();
    for (const t of S.structs) {
      if (t.b) bridges.set(gk(t.b.z, t.b.x, t.b.y), t);
      if (t.g) floors.set(gk(t.g.z, t.g.x, t.g.y), t);
      if (t.e && t.hp > 0) edges.set(gk(t.e.z, t.e.x, t.e.y), t);
    }
    // stanze: gruppi di pavimenti che si toccano
    const houses = [], seen = new Set();
    for (const [k, f] of floors) {
      if (seen.has(k)) continue;
      const z = f.g.z, cells = [], stack = [f.g];
      seen.add(k);
      while (stack.length) {
        const c = stack.pop();
        cells.push(c);
        for (const [dx, dy] of DIRS) {
          const nk = gk(z, c.x + dx, c.y + dy);
          if (floors.has(nk) && !seen.has(nk)) { seen.add(nk); stack.push(floors.get(nk).g); }
        }
      }
      const set = new Set(cells.map(c => c.x + ':' + c.y));
      const walls = [], doors = [], gaps = [];
      let missing = 0;
      for (const c of cells) for (const [dx, dy] of DIRS) {
        if (set.has((c.x + dx) + ':' + (c.y + dy))) continue;
        const w = edges.get(gk(z, c.x + dx / 2, c.y + dy / 2));
        if (!w) { missing++; gaps.push({ x: c.x + dx / 2, y: c.y + dy / 2, z }); continue; }
        walls.push(w);
        if (w.type === 'porta') doors.push(w);
      }
      const h = { z, cells: set, walls, doors, gaps, missing, size: cells.length };
      h.ok = !missing && doors.length > 0;              // casa vera
      h.sealed = h.ok && doors.every(d => !d.open);     // porte chiuse: i nemici restano fuori
      houses.push(h);
    }
    return (gridCache = { floors, edges, houses, bridges });
  }
  function houseAt(p) {
    if (!S.structs.length) return null;
    for (const h of grid().houses) {
      const c = cellOfP(p, h.z);
      if (h.cells.has(c.x + ':' + c.y)) return h;
    }
    return null;
  }
  // sei su un ponte?
  function onBridge(p) {
    const B = grid().bridges;
    if (!B.size) return false;
    for (const t of B.values()) { if (dist(t, p) > CELL) continue; const c = cellOfP(p, t.b.z); if (c.x === t.b.x && c.y === t.b.y) return true; }
    return false;
  }
  // ---- piano di sopra ----
  const stairsOf = h => h && S.structs.find(s => s.type === 'scala' && houseAt(s) === h);
  // la struttura è sul piano in cui ti trovi? (la scala si usa da tutti e due)
  const sameFloor = e => !!(e.ref && !e.ref.npc && (e.type === 'scala' ? houseAt(e) === houseAt(S.pos) : !!e.ref.u === !!S.up && (!S.up || houseAt(e) === houseAt(S.pos))));
  // da nascondere: mobili dell'altro piano
  function offFloor(e) {
    const r = e.ref;
    if (!r || r.g || r.e || r.b || r.npc || e.type === 'scala') return false;
    if (!S.up) return !!r.u;
    return r.u ? houseAt(e) !== houseAt(S.pos) : !!houseAt(e) && houseAt(e) === houseAt(S.pos);
  }
  let floorShown = 0;
  function setFloor(up, msg) {
    S.up = up ? 1 : 0;
    floorShown = S.up;
    target = null; moveTo = null; setDest(null); cancelGather();
    if (placing) cancelPlace();
    document.body.classList.toggle('upstairs', !!S.up);
    for (const e of ents.values()) if (e.marker && e.kind === 'struct' && !(e.ref && (e.ref.g || e.ref.e || e.ref.b))) show(e, false);
    updateVisibility(); buildRedraw(); roofTick();
    if (msg) toast(msg[0], msg[1] || '');
  }
  function useStairs(s) {
    const h = houseAt(s);
    if (!h || !h.ok) return toast('La casa non è completa: chiudi i lati con muri e una porta', 'warn');
    const first = !S.up && !S.c.upstairs;
    S.pos = offsetM(s, 0, -2.2);
    if (houseAt(S.pos) !== h) S.pos = { lat: s.lat, lng: s.lng };
    if (!S.up) S.c.upstairs = 1;
    SFX.play('build', 0.5); HAPTIC.buzz([12, 50, 12]);
    fadeScreen();
    setFloor(!S.up, first ? ['🪜 Piano di sopra: apri Costruisci e arredalo come vuoi. Qui i lupi non arrivano finché la casa regge', 'quest'] : null);
  }
  // se la casa cede, o ti sposti altrove, torni al piano terra
  function floorTick() {
    if (S.up) {
      const h = houseAt(S.pos);
      if (!h || !h.ok || !stairsOf(h)) setFloor(0, h ? ['💥 La casa è aperta: sei sceso al piano terra!', 'warn'] : null);
    }
    if (floorShown !== S.up) setFloor(S.up);
  }
  // cannocchiale: una volta al giorno rivela un'isola e un punto di riferimento
  function lookFar(s) {
    if (s.day === S.day) return toast('🔭 Hai già guardato oggi: riprova domani');
    if (isNight()) return toast('🔭 Di notte non si vede nulla: riprova di giorno', 'warn');
    const isl = GEN.islandsNear(S.pos, 3000).find(l => !S.isl[l.id] && !S.spot[l.id]);
    const lm = landmarksNear(S.pos, 3000).find(l => !S.spot[l.id] && !S.found.some(f => f.id === l.id));
    if (!isl && !lm) return toast('🔭 Conosci già tutto quello che si vede da qui');
    s.day = S.day;
    const line = l => { S.spot[l.id] = 1; const v = vecM(S.pos, l); return `<b>${esc(l.name)}</b><br>${Math.round(l.d / 10) * 10} m verso ${COMPASS[(Math.round(Math.atan2(v.y, v.x) / (Math.PI / 4)) + 8) % 8]}`; };
    addXp('vita', 10); SFX.play('quest');
    modal(`<div class="chart">${PIX.sprite('cannocchiale')}</div><h2>All'orizzonte…</h2>${isl ? `<p>🏝️ ${line(isl)}</p>` : ''}${lm ? `<p>🏆 ${line(lm)}</p>` : ''}<p class="note">Li trovi segnati sulla mappa 🗺️</p>`, [['Bene', null, 'primary']]);
    save();
  }
  const homeOk = p => { const h = houseAt(p); return !!(h && h.ok); };
  // dove si aggancia un pavimento o un muro
  function snapFor(type, p) {
    const d = STRUCTS[type];
    if (d.floor) { const c = cellOfP(p, gridZ(p)); return { p: fromG(c.x, c.y, c.z), g: c }; }
    if (d.bridge) { const c = cellOfP(p, gridZ(p)); return { p: fromG(c.x, c.y, c.z), b: c }; }
    if (d.wall) {
      const G = grid(), z = gridZ(p), g = toG(p, z);
      let best = null, bd = 3.2;   // circa una cella e mezza
      for (const f of G.floors.values()) {
        if (f.g.z !== z || Math.abs(f.g.x - g.X) > 5 || Math.abs(f.g.y - g.Y) > 5) continue;
        for (const [dx, dy] of DIRS) {
          const ex = f.g.x + dx / 2, ey = f.g.y + dy / 2;
          if (G.edges.has(gk(z, ex, ey))) continue;
          const outer = !G.floors.has(gk(z, f.g.x + dx, f.g.y + dy));
          const raw = Math.hypot(ex - g.X, ey - g.Y);
          if (!outer && raw > 0.6) continue;    // muri interni solo se li indichi proprio
          const dd = raw;
          if (dd < bd) { bd = dd; best = { x: ex, y: ey, z }; }
        }
      }
      if (best) return { p: fromG(best.x, best.y, z), e: best };
    }
    return { p };
  }
  // il lato ancora aperto più vicino di una casa in costruzione
  function nearestGap(p, max = 1e9) {
    let best = null, bd = max;
    for (const h of grid().houses) for (const gp of h.gaps) { const q = fromG(gp.x, gp.y, gp.z), dd = dist(q, p); if (dd < bd) { bd = dd; best = q; } }
    return best;
  }
  function edgeEnds(e) {
    return e.x % 2 ? [fromG(e.x, e.y - 1, e.z), fromG(e.x, e.y + 1, e.z)] : [fromG(e.x - 1, e.y, e.z), fromG(e.x + 1, e.y, e.z)];
  }
  const WALL_COLOR = { muro: '#4e2f19', muroPietra: '#5f5b55', porta: '#d9662e' };
  // ---- disegno in pixel di pavimenti, muri e porte (sopra il terreno, sotto gli oggetti) ----
  let buildLayer = null, buildT = 0;
  const buildRedraw = () => {
    if (!buildLayer || buildT) return;
    buildT = setTimeout(() => {
      buildT = 0;
      if (!buildLayer) return;
      // ridisegna le piastrelle già a schermo, senza farle sparire
      for (const t of Object.values(buildLayer._tiles || {})) {
        t.el.getContext('2d').clearRect(0, 0, 256, 256);
        try { drawBuildTile(t.el, t.coords); } catch (e) { console.warn(e); }
      }
      drawRoofs();
    }, 60);
  };
  const PLANK_UP = ['#a8734a', '#9c6942', '#b47e54'];
  const PLANK = ['#d4a970', '#c89c64', '#ddb47c'], SEAM = '#8a6038';
  const WALLC = {
    muro: { face: '#6d4527', hi: '#8f5f36', line: '#3f2614', cap: '#a8743f', capD: '#7f5530', end: '#c99a62' },
    muroPietra: { face: '#7f7c74', hi: '#9c9990', line: '#4c4a45', cap: '#bdbab0', capD: '#94918a', end: '#aaa79e' },
    porta: { face: '#6d4527', hi: '#8f5f36', line: '#3f2614', cap: '#a8743f', capD: '#7f5530', end: '#c99a62', door: '#9a4a2c', doorL: '#b7623b', doorD: '#5e2a17' },
  };
  function drawBuildTile(cv, coords) {
    const g = cv.getContext('2d'), z = coords.z, ox = coords.x * 256, oy = coords.y * 256;
    const P = ll => { const q = map.project([ll.lat, ll.lng], z); return { x: q.x - ox, y: q.y - oy }; };
    const B = 4, px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const sn = v => Math.round(v / B) * B;
    const G = grid();
    // sentieri: dove passi spesso l'erba si consuma
    for (const [k, n] of Object.entries(S.trail)) {
      if (n < TRAIL_MIN) continue;
      const [tx, ty] = k.split(':').map(Number), q = P(trailLL(tx, ty));
      if (q.x < -30 || q.x > 286 || q.y < -30 || q.y > 286) continue;
      const w = Math.abs(P(trailLL(tx + 1, ty)).x - q.x), r = Math.max(B, w * (n >= TRAIL_MIN + 3 ? 0.72 : 0.5));
      for (let y = sn(q.y - r); y < q.y + r; y += B) for (let x = sn(q.x - r); x < q.x + r; x += B) {
        const dd = Math.hypot(x + B / 2 - q.x, y + B / 2 - q.y) / r, h = hash(x + ox, y + oy) % 100;
        if (dd > 1 || (dd > 0.6 && h < 45)) continue;
        px(x, y, B, B, season === 'inverno' ? (h < 30 ? '#a58f6c' : '#b7a27e') : (h < 25 ? '#84703c' : h < 60 ? '#8f7a45' : '#98834c'));
      }
    }
    // ponti: assi sull'acqua, con i corrimano sui lati liberi
    for (const t of G.bridges.values()) {
      const { x: bx, y: by, z: bz } = t.b, a = P(fromG(bx - 1, by + 1, bz)), b = P(fromG(bx + 1, by - 1, bz));
      if (b.x < -8 || a.x > 264 || b.y < -8 || a.y > 270) continue;
      const near = (dx, dy) => G.bridges.has(gk(bz, bx + dx, by + dy));
      const land = (dx, dy) => near(dx, dy) || !TERRAIN.isWater(fromG(bx + dx * 0.75, by + dy * 0.75, bz));
      const across = (land(2, 0) ? 1 : 0) + (land(-2, 0) ? 1 : 0) >= (land(0, 2) ? 1 : 0) + (land(0, -2) ? 1 : 0);   // direzione del cammino
      const x0 = sn(a.x), y0 = sn(a.y), x1 = sn(b.x), y1 = sn(b.y);
      g.fillStyle = 'rgba(10,30,50,.35)'; g.fillRect(x0, y1, x1 - x0, 2 * B);
      for (let y = y0; y < y1; y += B) for (let x = x0; x < x1; x += B) {
        const i = Math.floor((across ? x + ox : y + oy) / B);
        px(x, y, B, B, i % 3 === 0 ? '#7a5233' : PLANK[hash(Math.floor(i / 3), bx) % 3]);
      }
      const rail = '#5a3b22';
      if (!near(0, 2) && across) px(x0, y0, x1 - x0, B, rail);
      if (!near(0, -2) && across) px(x0, y1 - B, x1 - x0, B, rail);
      if (!near(-2, 0) && !across) px(x0, y0, B, y1 - y0, rail);
      if (!near(2, 0) && !across) px(x1 - B, y0, B, y1 - y0, rail);
    }
    // pavimenti: tavole di legno chiaro sfalsate (più scure al piano di sopra)
    const upH = S.up ? houseAt(S.pos) : null;
    for (const f of G.floors.values()) {
      const isUp = upH && upH.z === f.g.z && upH.cells.has(f.g.x + ':' + f.g.y), PK = isUp ? PLANK_UP : PLANK;
      const a = P(fromG(f.g.x - 1, f.g.y + 1, f.g.z)), b = P(fromG(f.g.x + 1, f.g.y - 1, f.g.z));
      if (b.x < -8 || a.x > 264 || b.y < -8 || a.y > 264) continue;
      const x0 = sn(a.x), y0 = sn(a.y), x1 = sn(b.x), y1 = sn(b.y);
      for (let y = y0, row = 0; y < y1; y += B, row++) {
        const plankRow = Math.floor(row / 2), off = (plankRow % 2) * 5;
        for (let x = x0, col = 0; x < x1; x += B, col++) {
          const seamV = (col + off) % 10 === 0, seamH = row % 2 === 1;
          px(x, y, B, B, seamV ? (isUp ? '#5c3820' : SEAM) : seamH ? (isUp ? '#8a5a38' : '#b8895a') : PK[(plankRow + Math.floor((col + off) / 10)) % 3]);
        }
      }
    }
    // altezza dei muri proporzionale alla cella (si vedono come pareti vere)
    const c0 = P(fromG(0, 0, 0)), c1 = P(fromG(2, 0, 0)), cellPx = Math.abs(c1.x - c0.x);
    const H = Math.max(3 * B, sn(cellPx * 0.55)), T = Math.max(2 * B, sn(cellPx * 0.22));
    // faccia di un muro (orizzontale) fra x0..x1, y0..y1
    const face = (w, c, x0, y0, x1, y1) => {
      px(x0, y0, x1 - x0, y1 - y0, c.face);
      if (w.type === 'muroPietra') {
        for (let y = y0, r = 0; y < y1; y += 2 * B, r++) {
          px(x0, y, x1 - x0, B / 2, c.hi);
          px(x0, y + 2 * B - 1, x1 - x0, 1, c.line);
          for (let x = x0 + (r % 2) * 3 * B; x < x1; x += 6 * B) px(x, y, 1, 2 * B, c.line);
        }
      } else {
        // tronchi orizzontali con riflesso e solco
        for (let y = y0; y < y1; y += 2 * B) { px(x0, y, x1 - x0, B / 2, c.hi); px(x0, y + 2 * B - 1, x1 - x0, 1, c.line); }
        // teste dei tronchi alle estremità
        for (let y = y0; y + B <= y1; y += 2 * B) { px(x0, y + B / 2, B, B, c.end); px(x1 - B, y + B / 2, B, B, c.end); }
      }
    };
    const walls = [...G.edges.values()].sort((u, v) => v.e.y - u.e.y || (u.e.x % 2) - (v.e.x % 2));
    for (const w0 of walls) {
      // di sopra al posto della porta c'è una finestra
      const w = upH && w0.type === 'porta' && upH.walls.includes(w0) ? { type: 'finestra', e: w0.e, hp: w0.hp, max: wallMax(w0) } : w0;
      const [e1, e2] = edgeEnds(w.e).map(P);
      let c = WALLC[w.type] || WALLC.muro; const hpR = w.hp / wallMax(w);
      const vertical = w.e.x % 2 !== 0;
      let x0, x1, y0, y1;
      if (vertical) { x0 = sn((e1.x + e2.x) / 2 - T / 2); x1 = x0 + T; y0 = sn(Math.min(e1.y, e2.y) - H); y1 = sn(Math.max(e1.y, e2.y)); }
      else { x0 = sn(Math.min(e1.x, e2.x) - T / 2); x1 = sn(Math.max(e1.x, e2.x) + T / 2); y0 = sn(e1.y - H - T / 2); y1 = sn(e1.y + T / 2); }
      if (x1 < -8 || x0 > 264 || y1 < -8 || y0 > 264) continue;
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 + B, y1, x1 - x0, B);   // ombra a terra
      if (vertical) {
        // dall'alto si vede la cima del muro; in fondo (a sud) la sua faccia
        const fy = y1 - H;
        const isDoor = w.type === 'porta';
        if (w.type === 'finestra') c = { ...c, cap: '#a9d6ea', capD: '#c99a62' };
        px(x0, y0, x1 - x0, fy - y0, isDoor ? (w.open ? 'rgba(30,20,12,.5)' : c.door) : c.cap);
        px(x0, y0, B / 2, fy - y0, isDoor ? c.doorL : c.capD);
        if (isDoor) {
          // porta su un muro laterale: telaio, assi e pomello visti dall'alto
          const m = sn((fy - y0) * 0.22);
          px(x0, y0, x1 - x0, m, c.cap); px(x0, fy - m, x1 - x0, m, c.cap);
          px(x0, y0 + m, x1 - x0, B / 2, c.line); px(x0, fy - m - B / 2, x1 - x0, B / 2, c.line);
          if (!w.open) { for (let y = y0 + m + 2 * B; y < fy - m; y += 2 * B) px(x0, y, x1 - x0, 1, c.doorD); px(x1 - B - 1, (y0 + fy) / 2, B, B, '#f0c24b'); }
        }
        face(w, c, x0, fy, x1, y1);
      } else {
        px(x0, y0, x1 - x0, T, c.cap); px(x0, y0 + T - B / 2, x1 - x0, B / 2, c.capD);
        face(w, c, x0, y0 + T, x1, y1);
        if (w.type === 'finestra') {
          const ww = sn((x1 - x0) * 0.5), wx = sn((x0 + x1) / 2 - ww / 2), wy = y0 + T + B, wh = Math.max(2 * B, y1 - wy - 2 * B);
          px(wx - B, wy - B / 2, ww + 2 * B, wh + B, c.end);
          px(wx, wy, ww, wh, isNight() ? '#ffd98a' : '#8cc4e0');
          px(wx, wy, B, B, '#e4f4fb'); px(wx + ww / 2 - 1, wy, 2, wh, c.end); px(wx, wy + wh / 2 - 1, ww, 2, c.end);
        }
        if (w.type === 'porta') {
          // battente in mezzo al muro, con cornice e pomello
          const dw = sn((x1 - x0) * 0.42), dx = sn((x0 + x1) / 2 - dw / 2), dy = y0 + T + B;
          px(dx - B, dy - B, dw + 2 * B, y1 - dy + B, c.line);
          if (w.open) px(dx, dy, dw, y1 - dy, '#2a1d12');
          else {
            px(dx, dy, dw, y1 - dy, c.door);
            for (let x = dx + 2 * B; x < dx + dw; x += 2 * B) px(x, dy, 1, y1 - dy, c.doorD);
            px(dx, dy, dw, B / 2, c.doorL);
            px(dx + dw - 2 * B, (dy + y1) / 2, B, B, '#f0c24b');
          }
        }
      }
      // crepe se il muro è danneggiato
      if (hpR < 0.66) for (let k = 0; k < (hpR < 0.33 ? 7 : 4); k++) {
        const rr = rng(hash(w.id, k)), cx = x0 + rr() * (x1 - x0 - B), cy = y0 + T + rr() * (y1 - y0 - T - 2 * B);
        px(cx, cy, B / 2, B, '#1f1712'); px(cx + B / 2, cy + B, B / 2, B, '#1f1712');
      }
      g.fillStyle = 'rgba(31,23,18,.95)';
      g.fillRect(x0, y0, x1 - x0, 1); g.fillRect(x0, y1 - 1, x1 - x0, 1); g.fillRect(x0, y0, 1, y1 - y0); g.fillRect(x1 - 1, y0, 1, y1 - y0);
    }
  }
  // ---- tetto: da fuori si vede la casa chiusa, quando entri sparisce ----
  const roofs = new Map();
  const ROOFC = { hi: '#c4663e', a: '#a94f2f', b: '#944227', dk: '#74321d', ridge: '#d98a5a' };
  function drawRoofs() {
    if (!map) return;
    const z = map.getZoom(), seen = new Set();
    if (z >= 17) for (const h of grid().houses) {
      if (!h.ok) continue;
      const cells = [...h.cells].map(k => k.split(':').map(Number));
      const fire = S.structs.find(s => s.type === 'camino' && houseAt(s) === h);
      const key = h.z + '|' + [...h.cells].sort().join(',');
      const two = !!stairsOf(h);
      const sig = [z, season, fire ? fire.id : 0, two ? 2 : 1, two && isNight() ? 1 : 0].join('/');
      seen.add(key);
      const old = roofs.get(key);
      if (old && old.sig === sig) { old.h = h; continue; }
      if (old) old.m.remove();
      const P = (x, y) => map.project(Object.values(fromG(x, y, h.z)), z);
      const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
      const nw = P(Math.min(...xs) - 1, Math.max(...ys) + 1), se = P(Math.max(...xs) + 1, Math.min(...ys) - 1);
      const B = 4, cp = P(2, 0).x - P(0, 0).x, sn = v => Math.round(v / B) * B;
      const H = Math.max(3 * B, sn(cp * 0.55)), pad = 3 * B, lift = two ? H + B : 0, top = H + lift + 6 * B;
      const cv = document.createElement('canvas');
      cv.width = sn(se.x - nw.x) + pad * 2; cv.height = sn(se.y - nw.y) + top + B;
      const g = cv.getContext('2d');
      const px = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(x, y, w, hh); };
      const has = (x, y) => h.cells.has(x + ':' + y), snow = season === 'inverno';
      for (const [x, y] of cells) {
        if (has(x, y + 2)) continue;                  // parti dalla cella più a nord di ogni colonna
        let yb = y; while (has(x, yb - 2)) yb -= 2;
        const a = P(x - 1, y + 1), b = P(x + 1, yb - 1);
        const x0 = sn(a.x - nw.x) + pad - (has(x - 2, y) ? 0 : 2 * B), x1 = sn(b.x - nw.x) + pad + (has(x + 2, y) ? 0 : 2 * B);
        const y0 = sn(a.y - nw.y) + top - H - lift - 2 * B, y1 = sn(b.y - nw.y) + top - H - lift + 2 * B, mid = sn((y0 + y1) / 2 - B);
        for (let yy = y0, r = 0; yy < y1; yy += B, r++) for (let xx = x0; xx < x1; xx += B) {
          const row = Math.floor(r / 2), i = Math.floor((xx + (row % 2) * 2 * B) / B), north = yy < mid;
          let c = r % 2 ? (north ? ROOFC.dk : ROOFC.b) : north ? ROOFC.b : i % 4 === 0 ? ROOFC.b : hash(row, Math.floor(i / 4)) % 5 === 0 ? ROOFC.hi : ROOFC.a;
          if (snow && hash(xx, yy, 7) % 100 < (north ? 92 : 78 - 60 * (yy - mid) / (y1 - mid))) c = r % 2 && !north ? '#d6e2e8' : '#f3f8fa';
          px(xx, yy, B, B, c);
        }
        px(x0, mid, x1 - x0, B, snow ? '#ffffff' : ROOFC.ridge);
        if (two) {
          // facciata del piano di sopra, con la sua finestra
          const fx0 = sn(a.x - nw.x) + pad, fx1 = sn(b.x - nw.x) + pad, fy1 = y1 + lift, ew = grid().edges.get(gk(h.z, x, yb - 1));
          const c = ew && ew.type === 'muroPietra' ? WALLC.muroPietra : WALLC.muro;
          px(fx0, y1, fx1 - fx0, lift, c.face);
          for (let yy = y1; yy < fy1; yy += 2 * B) { px(fx0, yy, fx1 - fx0, B / 2, c.hi); px(fx0, yy + 2 * B - 1, fx1 - fx0, 1, c.line); }
          px(fx0, y1, fx1 - fx0, B, 'rgba(0,0,0,.35)');
          px(fx0 - B / 2, fy1 - B, fx1 - fx0 + B, B, c.cap); px(fx0 - B / 2, fy1 - 1, fx1 - fx0 + B, 1, c.line);
          const ww = Math.max(2 * B, sn((fx1 - fx0) * 0.36)), wx = sn((fx0 + fx1) / 2 - ww / 2), wy = y1 + 2 * B, wh = Math.max(B, lift - 4 * B);
          px(wx - B / 2, wy - B / 2, ww + B, wh + B, c.end); px(wx, wy, ww, wh, isNight() ? '#ffd98a' : '#8cc4e0'); px(wx + ww / 2 - 1, wy, 2, wh, c.end);
        }
        px(x0, y1 - B, x1 - x0, B, '#5a2a18');
        px(x0, y0, x1 - x0, 1, '#2a1a12'); px(x0, y1 - 1, x1 - x0, 1, '#2a1a12');
        if (!has(x - 2, y)) px(x0, y0, 1, y1 - y0, '#2a1a12');
        if (!has(x + 2, y)) px(x1 - 1, y0, 1, y1 - y0, '#2a1a12');
      }
      let smoke = '';
      if (fire) {
        const q = map.project([fire.lat, fire.lng], z), cx = sn(q.x - nw.x) + pad, cy = Math.max(2 * B, sn(q.y - nw.y) + top - H - lift - 7 * B);
        px(cx - 2 * B, cy, 4 * B, 6 * B, '#7f7c74'); px(cx, cy, 2 * B, 6 * B, '#9c9990'); px(cx - 2 * B, cy, 4 * B, B, '#4c4a45');
        smoke = `<i class="smoke" style="left:${cx}px;top:${cy}px"><b></b><b></b><b></b></i>`;
      }
      const m = L.marker(Object.values(fromG(Math.min(...xs) - 1, Math.min(...ys) - 1, h.z)), {
        icon: L.divIcon({ className: 'roof', html: smoke, iconSize: [cv.width, cv.height], iconAnchor: [pad, cv.height - B] }), interactive: false, keyboard: false,
      }).addTo(map);
      m.getElement().prepend(cv);
      roofs.set(key, { m, sig, h });
    }
    for (const [k, r] of roofs) if (!seen.has(k)) { r.m.remove(); roofs.delete(k); }
    roofTick();
  }
  // il tetto sparisce quando sei dentro o stai costruendo lì
  function roofTick() {
    const inside = houseAt(S.pos), b = placing && houseAt(placing.p);
    for (const r of roofs.values()) {
      const el = r.m.getElement();
      if (el) el.classList.toggle('open', (inside && inside.cells.has([...r.h.cells][0])) || !!b || !!placing);
    }
  }
  // ---- sentieri che si formano camminando ----
  const TRAIL_MIN = 3, TRAIL_M = 5, TRAIL_ON = ['isola', 'prato', 'bosco', 'fitto', 'campi', 'palude'];
  const trailZ = lat => Math.round(lat * 100) / 100;
  const trailKey = p => Math.floor(p.lng * KM * cosZ(trailZ(p.lat)) / TRAIL_M) + ':' + Math.floor(p.lat * KM / TRAIL_M);
  const trailLL = (x, y) => { const lat = (y + 0.5) * TRAIL_M / KM; return { lat, lng: (x + 0.5) * TRAIL_M / (KM * cosZ(trailZ(lat))) }; };
  let trailLast = '', onTrail = false;
  function trailStep() {
    const k = trailKey(S.pos);
    if (k === trailLast) return;
    trailLast = k;
    if (!TRAIL_ON.includes(terr) || atHome) { onTrail = false; return; }
    const n = Math.min(9, (S.trail[k] || 0) + 1);
    S.trail[k] = n;
    onTrail = n >= TRAIL_MIN;
    if (n === TRAIL_MIN || n === TRAIL_MIN + 3) buildRedraw();
    const ks = Object.keys(S.trail);
    if (ks.length > 1600) for (const q of ks.sort((a, b) => S.trail[a] - S.trail[b]).slice(0, 300)) if (q !== k) delete S.trail[q];
  }
  function addBuildLayer() {
    if (!map.getPane('build')) { map.createPane('build'); map.getPane('build').style.zIndex = 350; map.getPane('build').style.pointerEvents = 'none'; }
    const Lyr = L.GridLayer.extend({ createTile(coords) { const c = document.createElement('canvas'); c.width = c.height = 256; c.className = 'gentile'; try { drawBuildTile(c, coords); } catch (e) { console.warn(e); } return c; } });
    buildLayer = new Lyr({ pane: 'build', maxZoom: 19, minZoom: 15, keepBuffer: 2, updateWhenZooming: false }).addTo(map);
    map.on('zoomend', drawRoofs);
    drawRoofs();
  }
  function gridShape(type, g, e, o = {}) {
    if (g) {
      const a = fromG(g.x - 1, g.y - 1, g.z), b = fromG(g.x + 1, g.y + 1, g.z);
      return L.rectangle([[a.lat, a.lng], [b.lat, b.lng]], {
        className: 'floor' + (o.ghost ? ' gghost' : ''), interactive: false, weight: o.ghost ? 1 : 0,
        color: o.bad ? '#e74c3c' : '#7a5233', fillColor: o.bad ? '#f2a79a' : '#c99a62', fillOpacity: o.ghost ? 0.55 : 0, opacity: o.ghost ? 1 : 0,
      });
    }
    const [a, b] = edgeEnds(e);
    return L.polyline([[a.lat, a.lng], [b.lat, b.lng]], {
      className: `gwall t-${type}${o.ghost ? ' gghost' : ''}${o.open ? ' open' : ''}`, weight: o.ghost ? (type === 'porta' ? 7 : 8) : 16, lineCap: 'square',
      color: o.bad ? '#e74c3c' : WALL_COLOR[type] || '#8a5a35', opacity: o.ghost ? 0.6 : 0,
      dashArray: o.open ? '3 6' : null, interactive: !o.ghost, bubblingMouseEvents: false,
    });
  }
  // il giocatore non passa attraverso i muri (le porte sì: si aprono da sole)
  function crossesWall(a, b, doors) {
    const m = vecM(a, b);
    for (const w of grid().edges.values()) {
      if ((w.type === 'porta') !== doors || dist(w, a) > CELL * 1.5) continue;
      if (w.type === 'porta' && w.open) continue;
      const [p1, p2] = edgeEnds(w.e).map(q => vecM(a, q));
      const ex = p2.x - p1.x, ey = p2.y - p1.y, len = Math.hypot(ex, ey) || 1;
      const side = (x, y) => (ex * (y - p1.y) - ey * (x - p1.x)) / len;
      const sa = side(0, 0), sb = side(m.x, m.y);
      if (!(sa * sb < 0 || (sb === 0 && sa !== 0))) continue;
      const t = sa / (sa - sb), ix = m.x * t, iy = m.y * t;
      const u = ((ix - p1.x) * ex + (iy - p1.y) * ey) / (len * len);
      if (u >= -0.05 && u <= 1.05) return w;
    }
    return null;
  }
  function wallBlock(a, b) {
    if (S.up) {
      // di sopra si cammina solo sul pavimento, senza sporgersi
      const h = houseAt(a), m = 1.6;
      const ok = q => [[m, 0], [-m, 0], [0, m * 2.4], [0, -m]].every(([x, y]) => houseAt(offsetM(q, x, y)) === h);
      if (!h || ok(b) || !ok(a)) return h && houseAt(b) !== h ? a : b;
      const bx = { lat: a.lat, lng: b.lng }, by = { lat: b.lat, lng: a.lng };
      return ok(bx) ? bx : ok(by) ? by : a;
    }
    if (!S.structs.length || !grid().edges.size) return b;
    if (!crossesWall(a, b, false)) {
      const door = crossesWall(a, b, true);
      if (door) doorFlash(door);
      return b;
    }
    // scivola lungo il muro
    const bx = { lat: a.lat, lng: b.lng }, by = { lat: b.lat, lng: a.lng };
    if (!crossesWall(a, bx, false)) return bx;
    if (!crossesWall(a, by, false)) return by;
    return a;
  }
  function doorFlash(w) {
    const e = ents.get('s' + w.id);
    const el = e && e.marker && e.marker.getElement && e.marker.getElement();
    if (el) { el.classList.remove('pass'); void el.getBBox(); el.classList.add('pass'); }
    SFX.play('pickup', 0.25);
  }
  // un animale non entra in una casa chiusa
  function houseBlocks(a, b) {
    if (!S.structs.length || !grid().houses.length) return false;
    const h = houseAt(b);
    return !!(h && h.sealed && houseAt(a) !== h);
  }
  function houseNote(sn) {
    const z = (sn.g || sn.e).z;
    const near = grid().houses.filter(h => h.z === z);
    const p = sn.p;
    let best = null, bd = 1e9;
    for (const h of near) for (const k of h.cells) {
      const [x, y] = k.split(':').map(Number), c = fromG(x, y, z), dd = dist(c, p);
      if (dd < bd) { bd = dd; best = h; }
    }
    if (!best || bd > CELL * 2) return null;
    if (best.ok) return `🏠 Casa completa (${best.size} stanz${best.size > 1 ? 'e' : 'a'})${best.sealed ? '' : ' · porta aperta'}`;
    return `🏠 Mancano ${best.missing} lat${best.missing > 1 ? 'i' : 'o'} da chiudere${best.doors.length ? '' : ' e serve una porta'}`;
  }

  // ---- costruzione: scegli tu dove mettere la struttura ----
  const PLACE_RANGE = 60;
  let placing = null, lastBridge = null;
  function placeBlocked(type, q) {
    const d = STRUCTS[type], small = x => x.wall || x.trap || x.store || x === STRUCTS.letto || x === STRUCTS.torcia;
    return S.structs.some(s => {
      const o = STRUCTS[s.type];
      if (!s.g && !s.e && !s.b && s.type !== 'scala' && type !== 'scala' && !!s.u !== !!S.up) return false;   // sull'altro piano
      if (!!o.floor !== !!d.floor) return false;   // sul pavimento si può costruire
      return dist(s, q) < (d.floor || (small(d) && small(o)) ? 2.6 : 4.5);
    });
  }
  // posto suggerito: davanti a te (i muri in fila, perpendicolari a dove guardi)
  function suggestSpot(type) {
    const d = STRUCTS[type];
    if (d.wall || d.trap) {
      const px = -Math.sin(facing), py = Math.cos(facing);
      const base = offsetM(S.pos, Math.cos(facing) * 4, Math.sin(facing) * 4);
      for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
        const q = offsetM(base, px * k * 2.8, py * k * 2.8);
        if (!placeBlocked(type, q)) return q;
      }
    }
    for (const r of [6, 9, 12]) {
      for (const da of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI]) {
        const q = offsetM(S.pos, Math.cos(facing + da) * r, Math.sin(facing + da) * r);
        if (!placeBlocked(type, q)) return q;
      }
    }
    return offsetM(S.pos, Math.cos(facing) * 6, Math.sin(facing) * 6);
  }
  // primo punto buono per un pezzo di ponte: l'acqua più vicina attaccata alla riva
  function nearestBridgeSpot(from = S.pos, dir = null) {
    const z = gridZ(from), c = cellOfP(from, z), B = grid().bridges;
    let best = null, bs = 1e9;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const x = c.x + i * 2, y = c.y + j * 2, q = fromG(x, y, z);
      if (B.has(gk(z, x, y)) || !TERRAIN.isWater(q) || dist(q, S.pos) > PLACE_RANGE) continue;
      const land = DIRS.some(([dx, dy]) => !TERRAIN.isWater(fromG(x + dx * 0.75, y + dy * 0.75, z)));
      const link = DIRS.some(([dx, dy]) => B.has(gk(z, x + dx, y + dy)));
      if (!land && !link) continue;
      let sc = dist(q, from);
      if (dir) sc += 14 * (1 - (i * dir.x + j * dir.y) / (Math.hypot(i, j) || 1));   // continua nella stessa direzione
      if (sc < bs) { bs = sc; best = q; }
    }
    return best;
  }
  // un posto libero sul pavimento di casa
  function indoorSpot(type) {
    let best = null, bd = PLACE_RANGE;
    for (const f of grid().floors.values()) for (const [dx, dy] of [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) {
      const q = fromG(f.g.x + dx, f.g.y + dy, f.g.z), d = dist(q, S.pos);
      if (d < bd && !placeBlocked(type, q)) { bd = d; best = q; }
    }
    return best;
  }
  const UPSTAIRS_OK = t => { const d = STRUCTS[t]; return (d.home && t !== 'scala' && t !== 'camino') || !!d.store || t === 'letto' || t === 'torcia' || t === 'banco'; };
  function placeProblem() {
    if (!placing) return null;
    const sn = placing.snap || (placing.snap = snapFor(placing.type, placing.p));
    const q = sn.p;
    if (dist(q, S.pos) > PLACE_RANGE) return 'Troppo lontano da te';
    if (sn.b) {
      const { x, y, z } = sn.b, B = grid().bridges;
      if (B.has(gk(z, x, y))) return 'Qui c\'è già un ponte';
      const wet = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([a, b]) => TERRAIN.isWater(fromG(x + a, y + b, z)));
      if (!wet) return 'Il ponte va messo sull\'acqua';
      const linked = DIRS.some(([dx, dy]) => B.has(gk(z, x + dx, y + dy)) || !TERRAIN.isWater(fromG(x + dx * 0.75, y + dy * 0.75, z)));
      if (!linked) return 'Parti dalla riva o da un altro pezzo di ponte';
      return canPay(costOf(STRUCTS[placing.type])) ? null : 'Materiali insufficienti';
    }
    if (TERRAIN.isWater(q)) return 'Non si costruisce in acqua';
    const def = STRUCTS[placing.type], hq = houseAt(q);
    if (S.up) {
      if (!UPSTAIRS_OK(placing.type)) return 'Questo si costruisce al piano terra';
      if (!hq || hq !== houseAt(S.pos)) return 'Va messo sul pavimento di casa';
    } else if (def.upOnly) return 'Va messo al piano di sopra: sali dalla scala 🪜';
    if (placing.type === 'scala') {
      if (!hq || !hq.ok) return 'La scala va in una casa chiusa: muri e porta su tutti i lati';
      if (hq.size < 2) return 'Serve una casa di almeno 2 quadrati';
      if (stairsOf(hq)) return 'Questa casa ha già una scala';
    }
    if (STRUCTS[placing.type].home && !houseAt(q)) return 'Va messo sul pavimento di casa';
    if (sn.g) { if (grid().floors.has(gk(sn.g.z, sn.g.x, sn.g.y))) return 'Qui c\'è già un pavimento'; }
    else if (!sn.e && placeBlocked(placing.type, q)) return 'Troppo vicino a un\'altra struttura';
    if (!canPay(costOf(STRUCTS[placing.type]))) return 'Materiali insufficienti';
    return null;
  }
  function refreshPlace() {
    if (!placing) return;
    const sn = placing.snap = snapFor(placing.type, placing.p);
    if (!placing.drag) placing.ghost.setLatLng([sn.p.lat, sn.p.lng]);
    const err = placeProblem();
    const el = placing.ghost.getElement();
    if (el) { el.classList.toggle('bad', !!err); el.classList.toggle('gridded', !!(sn.g || sn.e || sn.b)); }
    if (placing.shape) { placing.shape.remove(); placing.shape = null; }
    if (sn.g || sn.e || sn.b) placing.shape = gridShape(placing.type, sn.g || sn.b, sn.e, { ghost: true, bad: !!err }).addTo(map);
    const note = (sn.g || sn.e) ? houseNote(sn) : null;
    $('#placeMsg').textContent = err ? `⚠️ ${err}` : note || (sn.b ? '🌉 Ponte: aggiungi pezzi fino all\'altra riva' : null) || (sn.g ? '🟫 Pavimento: si aggancia alla griglia, metti i quadrati vicini'
      : sn.e ? `${STRUCTS[placing.type].icon} Si aggancia al bordo del pavimento` : `${STRUCTS[placing.type].icon} ${STRUCTS[placing.type].name}: tocca la mappa o trascina per spostarla`);
    $('#placeOk').disabled = !!err;
  }
  function build(type) {
    const d = STRUCTS[type];
    if (!canPay(costOf(d))) return toast('Materiali insufficienti', 'warn');
    cancelPlace();
    closeSheet();
    target = null; moveTo = null; setDest(null); cancelGather();
    const p = (d.wall && nearestGap(S.pos, PLACE_RANGE - 5)) || (d.bridge && nearestBridgeSpot()) || ((d.home || S.up) && indoorSpot(type)) || suggestSpot(type);
    const ghost = L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: `ghost ent k-struct t-${type}${d.wall ? ' wall' : ''} has-art`, html: `<span>${art(type) || d.icon}</span>`, iconSize: [50, 50], iconAnchor: [25, 40] }),
      draggable: true, keyboard: false, zIndexOffset: 1000,
    }).addTo(map);
    ghost.on('dragstart', () => { placing.drag = true; });
    ghost.on('drag', () => { const ll = ghost.getLatLng(); placing.p = { lat: ll.lat, lng: ll.lng }; refreshPlace(); });
    ghost.on('dragend', () => { placing.drag = false; refreshPlace(); });
    placing = { type, p, ghost };
    document.body.classList.add('placing');
    $('#placebar').hidden = false;
    refreshPlace();
  }
  function cancelPlace() {
    if (!placing) return;
    placing.ghost.remove();
    if (placing.shape) placing.shape.remove();
    placing = null;
    document.body.classList.remove('placing');
    $('#placebar').hidden = true;
  }
  function confirmPlace() {
    if (placing) placing.snap = snapFor(placing.type, placing.p);
    if (!placing || placeProblem()) return;
    const { type } = placing, d = STRUCTS[type], sn = placing.snap = snapFor(type, placing.p);
    const p = sn.p, before = grid().houses.filter(h => h.ok).length;
    doBuild(type, p, sn);
    if (grid().houses.filter(h => h.ok).length > before) {
      S.c.houses = (S.c.houses || 0) + 1;
      addXp('arte', 25);
      SFX.play('quest'); HAPTIC.buzz([40, 30, 40, 30, 80]);
      toast('🏠 Casa completa! Dentro niente freddo né pioggia, e a porta chiusa i lupi restano fuori', 'quest');
    }
    // pavimenti a griglia: il prossimo nella cella accanto; muri sul bordo: il prossimo bordo libero
    if (sn.b && canPay(costOf(d))) {
      const v = lastBridge && dist(lastBridge, p) < CELL * 1.6 ? vecM(lastBridge, p) : vecM(S.pos, p), l = Math.hypot(v.x, v.y) || 1;
      lastBridge = p;
      const nx = nearestBridgeSpot(p, { x: v.x / l, y: v.y / l });
      if (!nx) { cancelPlace(); return; }
      placing.p = nx;
      refreshPlace();
      $('#placeNo').textContent = 'Fine';
      return;
    }
    if ((sn.g || sn.e) && canPay(costOf(d))) {
      if (sn.g) {
        const fc = Math.cos(facing), fs = Math.sin(facing);
        const order = [Math.abs(fc) > Math.abs(fs) ? [Math.sign(fc) * 2, 0] : [0, Math.sign(fs) * 2], ...DIRS];
        let next = null;
        for (const [dx, dy] of order) {
          if (!dx && !dy) continue;
          if (!grid().floors.has(gk(sn.g.z, sn.g.x + dx, sn.g.y + dy))) { next = fromG(sn.g.x + dx, sn.g.y + dy, sn.g.z); break; }
        }
        placing.p = next || offsetM(p, CELL, 0);
      } else {
        // il prossimo lato ancora aperto della casa più vicina
        const best = nearestGap(p);
        if (!best) { cancelPlace(); return toast('Tutti i lati sono chiusi 👍'); }
        placing.p = best;
      }
      refreshPlace();
      if (!placing.snap.e && !placing.snap.g) { cancelPlace(); return; }
      $('#placeNo').textContent = 'Fine';
    } else if ((d.wall || d.trap || d.floor) && canPay(costOf(d))) {
      const px = -Math.sin(facing), py = Math.cos(facing);
      let q = offsetM(p, px * 2.8, py * 2.8);
      if (placeBlocked(type, q)) q = offsetM(p, -px * 2.8, -py * 2.8);
      placing.p = q;
      refreshPlace();
      toast('Metti il prossimo, oppure premi Fine');
      $('#placeNo').textContent = 'Fine';
    } else cancelPlace();
  }
  function doBuild(type, p, sn = {}) {
    const d = STRUCTS[type], cost = costOf(d);
    pay(cost);
    const s = { id: S.nextId++, type, lat: p.lat, lng: p.lng, t: now() };
    if (sn.g) s.g = { ...sn.g };
    if (sn.e) s.e = { ...sn.e };
    if (sn.b) s.b = { ...sn.b };
    if (S.up) s.u = 1;
    gridDirty();
    if (d.store) s.items = {};
    if (type === 'orto') s.crop = null;
    if (type === 'stalla') s.herd = {};
    if (d.hp) { s.hp = d.hp; if (d.wall && P('costruttore')) s.hp = s.max = Math.round(d.hp * 1.5); }
    addXp('arte', 8);
    inc(S.c.build, type);
    SFX.play('build'); HAPTIC.buzz([30, 40, 30]);
    S.structs.push(s);
    const e = structEnt(s);
    ents.set(e.id, e);
    show(e, true);
    S.stats.built++;
    if (ONLINE.user) ONLINE.shareStruct(s).catch(() => {});
    if (type === 'tenda') S.home = { lat: s.lat, lng: s.lng };
    toast(`Costruito: ${d.name} ${d.icon}`);
    save();
  }
  function demolish(id) {
    const i = S.structs.findIndex(s => s.id === id);
    if (i < 0) return;
    const s = S.structs[i];
    if (s.items && Object.keys(s.items).length) return toast('Svuota la cassa prima di smontarla', 'warn');
    if ((s.type === 'scala' || s.g) && S.structs.some(t => t.u && houseAt(t) === houseAt(s))) return toast('Prima smonta i mobili del piano di sopra', 'warn');
    S.structs.splice(i, 1); gridDirty();
    if (ONLINE.user) ONLINE.unshareStruct(s).catch(() => {});
    const e = ents.get('s' + id);
    if (e) { show(e, false); ents.delete(e.id); if (target === e) target = null; }
    const refund = {};
    for (const [k, n] of Object.entries(STRUCTS[s.type].cost)) { const r = Math.floor(n / 2); if (r) refund[k] = r; }
    give(refund);
    toast(`Smontato: ${STRUCTS[s.type].name}` + (Object.keys(refund).length ? ` (recuperi ${itemsText(refund)})` : ''));
    renderSheet();
    save();
  }

  // ---------- Assedi ----------
  const isSiegeDay = d => d > 0 && d % SIEGE_EVERY === 0;
  const siegeNow = () => isNight() && isSiegeDay(S.day);
  function nextSiegeDay() { return Math.ceil(S.day / SIEGE_EVERY) * SIEGE_EVERY || SIEGE_EVERY; }
  function dayNightEvents() {
    const night = isNight();
    if (wasNight === null) { wasNight = night; return; }
    if (night && !wasNight) {
      if (isSiegeDay(S.day)) {
        S.siege = { day: S.day, alpha: false };
        toast('⚠️ ASSEDIO! Un branco guidato dal capobranco sta arrivando. Non teme il fuoco!', 'warn');
        SFX.play('howl', 0.3); setTimeout(() => SFX.play('howl', 0.25), 900);
        HAPTIC.buzz([100, 80, 100, 80, 200]);
      } else toast(atHome ? '🌙 Scende la notte. In casa sei al sicuro' : '🌙 Scende la notte… attento ai lupi 🐺');
    }
    if (!night && wasNight && S.siege) {
      S.c.sieges++;
      addXp('lotta', 40);
      give(SIEGE_REWARD);
      SFX.play('quest');
      toast(`🏆 Hai resistito all'assedio! Ricompensa: ${itemsText(SIEGE_REWARD)}`, 'quest');
      S.siege = null;
    }
    // un'ora e mezza prima del buio: il tempo di tornare al sicuro
    if (!night && hour() >= 18.5 && S.duskDay !== S.day) {
      S.duskDay = S.day;
      if (!isSiegeDay(S.day) && !atHome) toast(S.structs.some(s => STRUCTS[s.type].floor) ? '🌇 Tra poco fa buio: torna a casa (segui la 🏠 sul bordo)' : nearStruct('falo', S.pos, 60) ? '🌇 Tra poco fa buio: resta vicino al fuoco' : '🌇 Tra poco fa buio: prepara un falò 🔥', 'warn');
    }
    // avviso al tramonto del giorno d'assedio
    if (isSiegeDay(S.day) && !night && hour() >= 17 && !S.siegeWarned) {
      S.siegeWarned = S.day;
      toast('⚠️ Stanotte ci sarà un assedio: costruisci muri 🪵 e trappole 🪤!', 'warn');
    }
    if (S.siegeWarned && S.siegeWarned !== S.day && !isSiegeDay(S.day)) S.siegeWarned = 0;
    wasNight = night;
  }

  // muro che si trova tra il nemico e il giocatore
  function blockingWall(e, dp) {
    let best = null, bd = 7;
    const toP = vecM(e, S.pos);
    for (const s of S.structs) {
      if (!STRUCTS[s.type].wall) continue;
      const d = dist(e, s);
      if (d > bd || dist(s, S.pos) > dp - 0.5) continue;
      const toW = vecM(e, s);
      const cos = (toP.x * toW.x + toP.y * toW.y) / ((Math.hypot(toP.x, toP.y) * Math.hypot(toW.x, toW.y)) || 1);
      if (cos > 0.6) { bd = d; best = s; }
    }
    return best;
  }
  let scratchT = 0;
  function damageStruct(s, dmg) {
    s.hp -= dmg;
    const e = ents.get('s' + s.id);
    if (e && e.marker) {
      updateHpBar(e);
      const el = e.marker.getElement();
      if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    }
    if (dist(s, S.pos) < 40) SFX.play(atHome ? 'bang' : 'chop');
    if (atHome && houseAt(S.pos) && houseAt(S.pos).walls.includes(s)) {
      HAPTIC.buzz(25);
      const mp = $('#map'); mp.classList.remove('quake'); void mp.offsetWidth; mp.classList.add('quake');
      if (now() - scratchT > 25000) { scratchT = now(); toast(`🐺 Colpiscono ${s.type === 'porta' ? 'la porta' : 'un muro'}! Resistenza ${Math.max(0, Math.round(100 * s.hp / wallMax(s)))}%`, 'warn'); }
    }
    if (s.hp <= 0) {
      S.structs.splice(S.structs.indexOf(s), 1); gridDirty();
      if (ONLINE.user) ONLINE.unshareStruct(s).catch(() => {});
      if (e) { show(e, false); ents.delete(e.id); }
      toast(`${STRUCTS[s.type].name} è stato distrutto!`, 'warn');
    }
  }
  function trapTick(e, d) {
    for (const s of S.structs) {
      if (!STRUCTS[s.type].trap || dist(s, e) > 2.5) continue;
      if ((s.cd || 0) > now()) continue;
      s.cd = now() + 1500;
      e.hp -= 25;
      e.aggro = e.aggro || !d.shy;
      s.uses--;
      if (dist(e, S.pos) < 60) { SFX.play('hit'); floatText(`🪤 -25 ${d.icon}`, 'red'); }
      updateHpBar(e);
      if (s.uses <= 0) {
        S.structs.splice(S.structs.indexOf(s), 1); gridDirty();
        const se = ents.get('s' + s.id);
        if (se) { show(se, false); ents.delete(se.id); }
      }
      if (e.hp <= 0) { killAnimal(e); return true; }
    }
    return false;
  }

  // ---------- Animali e lupi ----------
  function clearWolves() {
    for (const w of wolves) { show(w, false); ents.delete(w.id); if (target === w) target = null; }
    wolves.length = 0;
  }
  let wolfN = 0;
  function spawnWolf(siege) {
    const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 50;
    const p = offsetM(S.pos, Math.cos(a) * r, Math.sin(a) * r);
    if (!siege && nearLight(p)) return;
    if (TERRAIN.isWater(p) || GEN.islandAt(S.pos)) {
      // su un'isola di notte si sta tranquilli; solo gli assedi arrivano, a nuoto, sulla spiaggia
      const isl = siege && GEN.islandAt(S.pos);
      if (!isl) return;
      let rr = isl.rad; while (rr > 6 && TERRAIN.isWater(offsetM(isl, Math.cos(a) * rr, Math.sin(a) * rr))) rr -= 2;
      Object.assign(p, offsetM(isl, Math.cos(a) * rr, Math.sin(a) * rr));
    }
    let type = 'lupo';
    if (siege && !S.siege.alpha && Math.random() < 0.35) { type = 'capobranco'; S.siege.alpha = true; }
    const w = initEnt({ id: 'w' + (wolfN++), kind: 'animal', type, lat: p.lat, lng: p.lng, wolf: true, fearless: !!siege });
    wolves.push(w);
    ents.set(w.id, w);
    SFX.play('howl', 0.12);
  }
  function updateWolves(dt) {
    wolfTimer -= dt;
    if (wolfTimer > 0) return;
    if (siegeNow() && S.siege) {
      wolfTimer = 3;
      if (wolves.length < 8 && Math.random() < 0.8) spawnWolf(true);
    } else if (isNight()) {
      wolfTimer = 5;
      const max = 1 + Math.min(3, Math.floor(S.day / 2));
      if (wolves.length < max && Math.random() < 0.55 && !nearLight(S.pos)) spawnWolf(false);
    } else {
      wolfTimer = 5;
      // nel bosco fitto i lupi girano anche di giorno
      if (terr === 'fitto' && S.day >= 2 && !wolves.length && Math.random() < 0.1 && !nearLight(S.pos)) {
        spawnWolf(false);
        const w = wolves[wolves.length - 1];
        if (w) { w.deep = true; toast('🐺 Qualcosa si muove tra gli alberi…', 'warn'); }
      }
    }
    for (const w of [...wolves]) {
      if (dist(w, S.pos) > 260) { show(w, false); ents.delete(w.id); wolves.splice(wolves.indexOf(w), 1); }
    }
  }
  function updateAnimals(dt) {
    const night = isNight();
    for (const e of ents.values()) {
      if (e.kind !== 'animal' || e.dead || isGone(e)) continue;
      const d = ANIMALS[e.type];
      const dp = dist(e, S.pos);
      if (dp > VIEW_RANGE + 50) continue;
      if (dp < 25 && !S.diary[e.type]) diaryAdd(e.type);
      e.cd = Math.max(0, e.cd - dt);
      let dir = null, spd = d.speed * ANIMAL_SPEED;
      if (d.territorial && dp < d.territorial && !e.aggro) { e.aggro = true; SFX.play('hurt'); toast(`${d.icon} ${d.name} ti attacca!`, 'warn'); }
      const prowl = night || (e.deep && TERRAIN.at(e) === 'fitto');
      const hunting = (d.hostile && prowl) || e.aggro;
      if (trapTick(e, d)) continue;
      if (e.wolf && (!prowl || (!e.fearless && nearLight(e)))) {
        // di giorno o vicino al fuoco i lupi scappano
        const v = vecM(S.pos, e);
        const l = Math.hypot(v.x, v.y) || 1;
        dir = { x: v.x / l, y: v.y / l };
        e.aggro = false;
      } else if (hunting && dp < (d.hostile ? 180 : 70)) {
        let wall = dp > 1.6 && d.dmg ? blockingWall(e, dp) : null;
        if (d.dmg && atHome) {
          // sei chiuso in casa: per raggiungerti devono abbattere un muro o la porta
          const h = houseAt(S.pos);
          if (h && h.sealed && houseAt(e) !== h) {
            wall = null;
            let bw = 1e9;
            for (const w of h.walls) { const dw = dist(e, w); if (dw < bw) { bw = dw; wall = w; } }
          }
        }
        if (wall) {
          // un muro blocca la strada: il nemico deve abbatterlo
          const dw = dist(e, wall);
          if (dw > 1.4) { const v = vecM(e, wall); dir = { x: v.x / dw, y: v.y / dw }; }
          else if (e.cd <= 0) { e.cd = 1.1; damageStruct(wall, d.dmg); }
        } else if (dp > 1.6) {
          const v = vecM(e, S.pos);
          dir = { x: v.x / dp, y: v.y / dp };
        } else if (e.cd <= 0 && d.dmg && !S.up) {
          e.cd = 1.1;
          hurtPlayer(d.dmg);
          $('#hurt').classList.remove('on'); void $('#hurt').offsetWidth; $('#hurt').classList.add('on');
          SFX.play('hurt'); HAPTIC.buzz(70);
        }
        if (dp > 45 && !d.hostile) e.aggro = false;
      } else if (d.shy && dp < (d.shyRange || 10) * (P('passoFelpato') ? 0.45 : 1)) {
        const v = vecM(S.pos, e);
        const l = Math.hypot(v.x, v.y) || 1;
        dir = { x: v.x / l, y: v.y / l };
      } else {
        // vagabonda vicino a casa
        e.wtT -= dt;
        if (!e.wt || e.wtT <= 0 || dist(e, e.wt) < 1) {
          e.wtT = 3 + Math.random() * 5;
          e.wt = Math.random() < 0.4 ? null : offsetM(e.home, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50);
        }
        if (e.wt) {
          const v = vecM(e, e.wt), l = Math.hypot(v.x, v.y) || 1;
          dir = { x: v.x / l, y: v.y / l };
          spd *= 0.3;
        }
      }
      if (dir) {
        const p = offsetM(e, dir.x * spd * dt, dir.y * spd * dt);
        // gli animali non nuotano: si fermano sulla riva
        if (TERRAIN.isWater(p) && !TERRAIN.isWater(e)) { e.wt = null; continue; }
        if (houseBlocks(e, p)) { e.wt = null; continue; }
        e.lat = p.lat; e.lng = p.lng;
        if (e.marker) {
          e.marker.setLatLng([e.lat, e.lng]);
          const el = e.marker.getElement();
          if (el) el.classList.toggle('flip', dir.x > 0);
        }
      }
    }
  }

  // ---------- Ciclo principale ----------
  function update(dt) {
    // tempo
    S.time += dt / DAY_LENGTH;
    if (S.time >= 1) { S.time -= 1; S.day++; S.c.nights++; addXp('vita', 15); toast(`Alba del giorno ${S.day}`); SFX.play('bird'); }

    // terreno sotto i piedi
    terrT -= dt;
    if (terrT <= 0) {
      terrT = 0.25;
      terr = onBridge(S.pos) ? 'ponte' : TERRAIN.at(S.pos);
      rel = TERRAIN.relief(S.pos);
      const sw = terr === 'acqua';
      if (sw && !swimming) {
        if (owns('barca')) toast('⛵ Sali sulla barca');
        else if (owns('zattera')) toast('🛶 Sali sulla zattera');
        else toast('🏊 Stai nuotando: ti stanchi in fretta! Costruisci una zattera', 'warn');
        SFX.play('splash');
      }
      if (!sw) swimM = 0;
      const isl = !sw && (terr === 'isola' || terr === 'sabbia') && GEN.islandAt(S.pos);
      if (isl && !S.isl[isl.id]) {
        S.isl[isl.id] = 1; S.c.isles++;
        addXp('vita', 30); SFX.play('quest'); HAPTIC.buzz([30, 40, 60]);
        toast(`🏝️ Hai scoperto: ${isl.name}! Da qualche parte c'è un forziere`, 'quest');
        save();
      }
      swimming = sw;
      sailing = sw && (owns('zattera') || owns('barca'));
    }

    // bisogni (il meteo li modifica)
    const fx = weatherEffects();
    const sickMul = S.sick > 0 ? 1.4 : 1;
    homeT -= dt;
    if (homeT <= 0) { homeT = 0.3; atHome = homeOk(S.pos); floorTick(); homeView(); roofTick(); }
    S.food -= dt / 5 * fx.food * (P('resistente') ? 0.85 : 1) * (season === 'inverno' ? 1.1 : 1) * sickMul;
    S.water -= dt / 3.5 * fx.water * (P('cammello') ? 0.85 : 1) * (terr === 'sabbia' ? 1.2 : 1) * (season === 'estate' ? 1.15 : 1) * sickMul;
    if (S.sick > 0) {
      S.sick -= dt;
      S.hp -= dt / 15;
      if (S.sick <= 0) { S.sick = 0; toast('Ti sei ripreso dalla malattia 💪', 'quest'); }
    }
    S.hp -= dt * fx.cold;
    if (S.food <= 0 || S.water <= 0) S.hp -= dt * 1.2;
    else if (S.food > 40 && S.water > 40 && !(S.sick > 0)) S.hp += dt / 3 * (atHome ? 2 : 1);
    S.food = clamp(S.food, 0, 100);
    S.water = clamp(S.water, 0, 100);
    S.hp = Math.min(100, S.hp);

    // movimento
    attackCd = Math.max(0, attackCd - dt);
    const inp = S.gps ? { l: 0 } : inputVec();
    let dir = null;
    if (inp.l > 0.12 && fish) endFishing();
    if (inp.l > 0.12) {
      if (target || moveTo || gather) { target = null; moveTo = null; cancelGather(); setDest(null); }
      dir = { x: inp.x, y: inp.y, l: inp.l };
    } else if (target) {
      if (isGone(target) || !ents.has(target.id)) { target = null; cancelGather(); }
      else {
        const d = dist(S.pos, target);
        const range = S.gps ? GPS_RANGE : target.kind === 'animal' ? 3 : INTERACT_RANGE;
        if (d > range) {
          if (S.gps) { target = null; }
          else { const v = vecM(S.pos, target); dir = { x: v.x / d, y: v.y / d, l: 1 }; }
        } else interact(target);
      }
    } else if (moveTo) {
      const d = dist(S.pos, moveTo);
      if (d < 1) { moveTo = null; setDest(null); }
      else { const v = vecM(S.pos, moveTo); dir = { x: v.x / d, y: v.y / d, l: 1 }; }
    }
    moving = !!dir;
    if (dir) {
      // pendenza in salita/discesa (dati di altitudine reali)
      const grade = rel ? rel.slope.x * dir.x + rel.slope.y * dir.y : 0;
      const climb = Object.values(S.eq).some(k => k && ITEMS[k].climb);
      const slopeMul = grade > 0 ? Math.max(climb ? 0.75 : 0.45, 1 - grade * (climb ? 1.1 : 2.5)) : Math.min(1.15, 1 - grade);
      const deep = swimming && !sailing && swimM > 30;   // acqua alta: senza zattera la corrente ti ferma
      const ground = swimming ? (sailing ? (owns('barca') ? 2 : 1.3) : deep ? 0.25 : 0.45) : (TERRAINS[terr] || TERRAINS.prato).speed * (onTrail ? 1.12 : 1);
      const sp = SPEED * dir.l * (S.energy < 10 ? 0.55 : 1) * Math.max(0.6, 1 + gear('speed')) *
        (P('maratoneta') ? 1.1 : 1) * ground * (swimming ? 1 : slopeMul);
      const step = sp * dt;
      const np = wallBlock(S.pos, offsetM(S.pos, dir.x * step, dir.y * step));
      // di sopra non si può uscire: se sei fermo contro il bordo, smetti di camminare
      if (S.up && moveTo && dist(np, S.pos) < step * 0.2) { moveTo = null; setDest(null); }
      S.pos = np;
      facing = Math.atan2(dir.y, dir.x);
      let drain = 0.3 * fx.energy * (P('maratoneta') ? 0.7 : 1) * (1 + Math.max(0, grade) * 6);
      if (swimming && !sailing) {
        drain = deep ? 6 : 2.2;
        const was = swimM;
        if (GEN.deep(S.pos)) swimM += step;
        if (was <= 30 && swimM > 30) toast('🌊 Acqua alta! A nuoto non ce la fai: torna a riva e costruisci una zattera 🛶', 'warn');
      }
      S.energy = Math.max(0, S.energy - dt * drain);
      if (sailing) {
        S.c.sailed += step; wakeM += step;
        if (wakeM > 5) { wakeM = 0; fxMarker('wake', '<i></i><i></i>', 1300, offsetM(S.pos, -dir.x * 2.5, -dir.y * 2.5)); if (Math.random() < 0.25) SFX.play('splash', 0.12); }
      }
      else if (!swimming) {
        S.c.walked += step;
        trailStep();
        // impronte sulla sabbia e sulla neve
        if (terr === 'sabbia' || terr === 'ghiaccio' || (season === 'inverno' && W.kind === 'neve' && terr !== 'strada')) {
          footAcc += step;
          if (footAcc > 1.4) { footAcc = 0; addFoot(); }
        }
        walkAcc += step;
        if (walkAcc >= 100) { walkAcc -= 100; addXp('vita', 2); }
      }
    } else if (!gather) {
      S.energy = Math.min(100, S.energy + dt * (swimming && !sailing ? -0.6 : atHome ? 3 : 2));
      S.energy = Math.max(0, S.energy);
    }
    // senza energia in acqua si rischia di annegare
    if (swimming && !sailing && S.energy <= 0) {
      S.hp -= dt * 4;
      drownT -= dt;
      if (drownT <= 0) { drownT = 4; toast('🌊 Stai annegando! Torna a riva', 'warn'); SFX.play('hurt'); HAPTIC.buzz(60); }
    }

    // raccolta
    if (gather) {
      gather.t += dt;
      const beat = Math.floor(gather.t / 0.45);
      if (gather.sfx && beat !== gather.beat && gather.t < gather.dur - 0.1) {
        gather.beat = beat; SFX.play(gather.sfx);
        HAPTIC.buzz(8);
        hitFx(gather.ent);
      }
      $('#progress b').style.width = Math.min(100, 100 * gather.t / gather.dur) + '%';
      if (gather.t >= gather.dur) {
        const g = gather;
        cancelGather();
        target = null;
        g.done();
      }
    }

    if (swimming) {
      rippleT -= dt;
      if (rippleT <= 0) { rippleT = moving ? 0.45 : 1.3; addRipple(); }
    }
    updateAnimals(dt);
    updatePet(dt);
    updateWolves(dt);
    ambience(dt);
    weatherTick(dt);
    fishTick(dt);
    dayNightEvents();
    onlineTick(dt);

    if (S.hp <= 0) die();
  }

  // in casa la vista si avvicina, così si vedono bene i mobili
  let outZoom = 0, wasHome = false;
  function homeView() {
    if (atHome === wasHome) return;
    wasHome = atHome;
    if (S.opt.homeZoom === false) return;
    if (atHome) { outZoom = map.getZoom(); if (outZoom < 19) map.setView([S.pos.lat, S.pos.lng], 19, { animate: false }); }
    else if (outZoom && map.getZoom() !== outZoom) map.setView([S.pos.lat, S.pos.lng], outZoom, { animate: false });
  }
  function die() {
    running = false;
    cancelPlace();
    S.hp = 0;
    if (S.siege) { S.siege = null; toast('L\'assedio è fallito…', 'warn'); }
    clearWolves();
    target = null; moveTo = null; cancelGather(); setDest(null);
    SFX.play('die'); HAPTIC.buzz([100, 60, 200]);
    modal(`<h2>Sei svenuto</h2><p>Hai resistito fino al giorno ${S.day}. Rinascerai al tuo punto di riposo e perderai metà delle risorse che avevi con te.</p>`,
      [['Rinasci', respawn, 'primary']]);
  }
  function respawn() {
    for (const k of Object.keys(S.inv)) {
      if (ITEMS[k].tool) continue;
      S.inv[k] = Math.floor(S.inv[k] / 2);
      if (!S.inv[k]) delete S.inv[k];
    }
    S.hp = 60; S.food = 60; S.water = 60; S.energy = 60;
    if (!S.gps) S.pos = { ...S.home };
    map.setView([S.pos.lat, S.pos.lng], map.getZoom(), { animate: false });
    lastChunkPos = null;
    save();
    resume();
  }

  // ---- il cibo va a male, ci si può ammalare ----
  let spoilT = 10, spoilMsgT = 0;
  function spoilIn(inv, dt, mul) {
    let n = 0;
    for (const k of Object.keys(inv)) {
      if (!SPOIL[k] || !(inv[k] > 0)) continue;
      const p = dt / SPOIL[k] * mul;
      let bad = 0;
      for (let i = 0; i < inv[k]; i++) if (Math.random() < p) bad++;
      if (!bad) continue;
      inv[k] -= bad; if (inv[k] <= 0) delete inv[k];
      inv.marcio = (inv.marcio || 0) + bad;
      n += bad;
    }
    return n;
  }
  function spoilTick(dt) {
    const cold = season === 'inverno' ? 0.6 : season === 'estate' ? 1.2 : 1;
    const n = spoilIn(S.inv, dt, cold);
    for (const st of S.structs) if (st.items) spoilIn(st.items, dt, cold * (st.type === 'dispensa' ? 0.25 : 0.5));
    if (n && now() > spoilMsgT) { spoilMsgT = now() + 60000; toast(`🤢 ${n} cib${n > 1 ? 'i sono andati' : 'o è andato'} a male (cucinalo o mettilo in una cassa)`, 'warn'); }
    if (n && !$('#sheet').hidden) renderSheet();
  }
  function getSick(why) {
    if (S.sick > 0) return;
    S.sick = SICK_TIME;
    SFX.play('hurt'); HAPTIC.buzz([60, 40, 60]);
    toast(`🤒 Ti sei ammalato: ${why}. Bevi una tisana 🍵 o prendi una medicina 💊`, 'warn');
  }

  function followCamera() {
    const c = map.getCenter();
    const z = map.getZoom();
    const a = map.project([S.pos.lat, S.pos.lng], z), b = map.project(c, z);
    const dx = a.x - b.x, dy = a.y - b.y;
    if (Math.abs(dx) > 60 || Math.abs(dy) > 60) map.setView([S.pos.lat, S.pos.lng], z, { animate: false });
    else if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) map.panBy([Math.round(dx), Math.round(dy)], { animate: false, noMoveStart: true });
    playerEl.style.setProperty('--fx', facing > -Math.PI / 2 && facing < Math.PI / 2 ? '1' : '-1');
    playerEl.classList.toggle('walk', moving && !swimming);
    playerEl.classList.toggle('swim', swimming);
    playerEl.classList.toggle('work', !!gather && !gather.ent.ref && !NODES[gather.ent.type]?.water);
    refreshPlayer();
    document.body.classList.toggle('leaves', !swimming && (terr === 'bosco' || terr === 'fitto' || (season === 'autunno' && terr !== 'citta' && terr !== 'strada')));
  }

  // un errore non deve mai bloccare il gioco: lo si segnala e si va avanti
  let errShown = 0;
  function frame(t) {
    if (!running) return;
    try { step(t); } catch (err) {
      console.error(err);
      if (now() - errShown > 30000) { errShown = now(); toast('⚠️ Piccolo errore, il gioco continua. Se si ripete, avvisaci', 'warn'); }
      target = null; cancelGather();
    }
    requestAnimationFrame(frame);
  }
  function step(t) {
    const dt = Math.min(0.1, (t - lastT) / 1000 || 0);
    lastT = t;
    update(dt);
    followCamera();
    eyesTick();
    if (!lastChunkPos || dist(lastChunkPos, S.pos) > 40) { lastChunkPos = { ...S.pos }; updateChunks(); visTimer = 0; }
    visTimer -= dt;
    if (visTimer <= 0) { visTimer = 0.6; updateVisibility(); }
    uiTimer -= dt;
    if (uiTimer <= 0) { uiTimer = 0.2; updateHud(); }
    saveTimer -= dt;
    if (saveTimer <= 0) { saveTimer = 5; save(); }
    spoilT -= dt;
    if (spoilT <= 0) { spoilT = 10; spoilTick(10); }
  }
  function resume() {
    if (running) return;
    running = true;
    lastT = performance.now();
    requestAnimationFrame(frame);
  }

  // ---------- Pesca ----------
  function nearestFishWater() {
    let best = null, bd = 25;
    for (const e of ents.values()) {
      if (e.type !== 'sorgente' || !e.marker) continue;
      const d = dist(e, S.pos);
      if (d < bd) { bd = d; best = e; }
    }
    if (best) return best;
    // mare, laghi e fiumi della mappa: basta essere sulla riva (o in barca)
    if (swimming) return { terrain: true, lat: S.pos.lat, lng: S.pos.lng };
    for (let a = 0; a < 8; a++) {
      const q = offsetM(S.pos, Math.cos(a * Math.PI / 4) * 9, Math.sin(a * Math.PI / 4) * 9);
      if (TERRAIN.isWater(q)) return { terrain: true, lat: q.lat, lng: q.lng };
    }
    return null;
  }
  function startFishing(w) {
    if (!has('canna')) return toast('Ti serve una canna da pesca 🎣', 'warn');
    if (roomFor(S.inv, capacity(), 'pesce') <= 0) return toast('Zaino pieno', 'warn');
    target = null; moveTo = null; setDest(null); cancelGather();
    fish = { ent: w, phase: 'wait', t: 0, biteAt: P('pazienza') ? 1 + Math.random() * 3 : 2 + Math.random() * 5 };
    facing = Math.atan2(vecM(S.pos, w).y, vecM(S.pos, w).x) || facing;
    SFX.play('splash');
    const b = $('#fishbox');
    b.hidden = false;
    b.querySelector('p').textContent = 'Lancio fatto… aspetta che abbocchi';
    b.classList.remove('bite');
  }
  function endFishing(msg, cls) {
    fish = null;
    $('#fishbox').hidden = true;
    if (msg) toast(msg, cls);
  }
  function pullFish() {
    if (!fish) return;
    if (fish.phase === 'wait') { SFX.play('error'); return endFishing('Troppo presto! Il pesce è scappato', 'warn'); }
    const n = Math.random() < (P('pescatore') ? 0.4 : 0.25) ? 2 : 1;
    give({ pesce: n });
    S.c.fish += n;
    addXp('pesca', 8 * n);
    useTool(TOOL_FOR.pesca);
    SFX.play('splash'); SFX.play('pickup'); HAPTIC.buzz(30);
    endFishing(`Hai pescato ${n} 🐟`);
  }
  function fishTick(dt) {
    if (!fish) return;
    fish.t += dt;
    if (fish.phase === 'wait' && fish.t >= fish.biteAt) {
      fish.phase = 'bite'; fish.t = 0;
      $('#fishbox').classList.add('bite');
      $('#fishbox p').textContent = 'Abbocca! TIRA ORA!';
      SFX.play('splash'); HAPTIC.buzz([40, 30, 40]);
    } else if (fish.phase === 'bite' && fish.t > (P('riflessi') ? 2.2 : 1.4)) {
      endFishing('Troppo tardi, il pesce è scappato', 'warn');
    }
  }

  // ---------- Missioni ----------
  function activeQuests() {
    return QUESTS.filter(q => !S.q.done.includes(q.id)).slice(0, 3);
  }
  function checkQuests() {
    for (const q of activeQuests()) {
      if (q.p(S.c, S) < q.n) continue;
      S.q.done.push(q.id);
      addXp('vita', 6);
      const lost = give(q.r);
      SFX.play('quest'); HAPTIC.buzz([40, 60, 40]);
      toast(`✅ Missione completata: ${q.t}`, 'quest');
      if (!Object.keys(lost).length) setTimeout(() => toast(`Ricompensa: ${itemsText(q.r)}`, 'quest'), 400);
      if (!$('#sheet').hidden) renderSheet();
    }
    const q = activeQuests()[0], chip = $('#quest');
    if (S.tut < TUTORIAL.length) { chip.hidden = true; return; }
    const dl = S.daily && S.daily.day === S.day ? S.daily.list : [];
    const dd = dl.filter(x => x.done).length;
    const badge = dl.length ? `<em>☀️ ${dd}/${dl.length}</em>` : '';
    chip.hidden = false;
    if (q) {
      const cur = Math.min(q.n, q.p(S.c, S));
      chip.innerHTML = `<b>📜</b> ${q.t} <span>${cur}/${q.n}</span>${badge}`;
    } else {
      // tutte le missioni fatte: in alto va la prossima sfida del giorno
      const x = dl.find(y => !y.done);
      chip.innerHTML = x ? `<b>☀️</b> ${dailyText(x)} <span>${dailyCur(x)}/${x.n}</span>${badge}` : `<b>☀️</b> Sfide di oggi completate! Torna domani <span>🔥 ${S.streak ? S.streak.n : 1}</span>`;
    }
  }

  // ---------- Sfide del giorno, serie di giorni ed eventi ----------
  const todayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function dailyNew() {
    const r = rng(hash(S.day, 777, S.q.done.length));
    const pool = DAILY.filter(d => d.id !== 'evento' && (!d.need || d.need(S, season, owns)));
    const list = [];
    while (list.length < 2 && pool.length) list.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    list.push(DAILY.find(d => d.id === 'evento'));   // la terza è sempre l'evento sulla mappa
    const lvl = Math.min(1, (S.day - 1) / 12);        // più giorni, obiettivi un po' più grandi
    S.daily = {
      day: S.day, bonus: false,
      list: list.map(d => {
        let n = Math.round(d.n[0] + (d.n[1] - d.n[0]) * Math.min(1, lvl * 0.7 + r() * 0.5));
        if (d.step) n = Math.round(n / d.step) * d.step;
        return { id: d.id, n, base: d.p(S.c, S), done: false };
      }),
    };
  }
  const dailyDef = id => DAILY.find(d => d.id === id);
  const dailyCur = x => Math.min(x.n, Math.max(0, dailyDef(x.id).p(S.c, S) - x.base));
  const dailyText = x => (x.n === 1 && dailyDef(x.id).t1 || dailyDef(x.id).t).replace('{n}', x.n);
  function checkDaily() {
    if (S.tut < TUTORIAL.length) return;
    if (!S.daily || S.daily.day !== S.day) { dailyNew(); evNew(); if (S.day > 1) toast('☀️ Nuove sfide del giorno! Le trovi in 📜 Missioni', 'quest'); }
    for (const x of S.daily.list) {
      if (x.done || dailyCur(x) < x.n) continue;
      x.done = true;
      const d = dailyDef(x.id);
      addXp(d.sk, 25); addXp('vita', 5);
      give(d.r);
      SFX.play('quest'); HAPTIC.buzz([30, 40, 60]);
      toast(`☀️ Sfida completata: ${dailyText(x)} · ${itemsText(d.r)}`, 'quest');
      if (!$('#sheet').hidden && $('#sheet').dataset.tab === 'quest') renderSheet();
    }
    if (!S.daily.bonus && S.daily.list.every(x => x.done)) {
      S.daily.bonus = true;
      S.c.dailyAll = (S.c.dailyAll || 0) + 1;
      give(DAILY_BONUS);
      setTimeout(() => { SFX.play('quest'); toast(`🎁 Tutte le sfide di oggi! Premio extra: ${itemsText(DAILY_BONUS)}`, 'quest'); floatText('🎁 Bonus', 'gold'); }, 900);
    }
    checkStreak();
  }
  // giorni veri di fila in cui giochi: regalo al ritorno
  function checkStreak() {
    const t = todayStr();
    const st = S.streak || (S.streak = { last: '', n: 0, best: 0 });
    if (st.last === t) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    st.n = st.last === todayStr(y) ? st.n + 1 : 1;
    st.last = t;
    st.best = Math.max(st.best, st.n);
    const g = STREAK_GIFTS[Math.min(st.n, STREAK_GIFTS.length) - 1];
    const gift = { ...g.r };
    setTimeout(() => {
      give(gift);
      SFX.play('quest');
      toast(st.n > 1 ? `🔥 ${st.n} giorni di fila! Regalo del ritorno: ${itemsText(gift)}` : `🎁 Regalo di oggi: ${itemsText(gift)} · torna domani per un regalo più grande`, 'quest');
    }, 1800);
  }
  // l'evento del giorno: compare a 120-260 m, resta mezza giornata
  let evE = null;
  const canSail = () => owns('zattera') || owns('barca');
  function evNew() {
    const r = rng(hash(S.day, 991, Math.round(S.pos.lat * 100), Math.round(S.pos.lng * 100)));
    const kinds = Object.keys(EVENTS).filter(k => !EVENTS[k].tool || owns(EVENTS[k].tool));
    const kind = kinds[Math.floor(r() * kinds.length)];
    for (let i = 0; i < 12; i++) {
      const a = r() * Math.PI * 2, d = 120 + r() * 140;
      const p = offsetM(S.pos, Math.cos(a) * d, Math.sin(a) * d);
      if ((TERRAIN.isWater(p) || (GEN.islandAt(p) && !canSail())) && i < 11) continue;
      const t0 = EVENTS[kind].night ? Math.max(S.time, 14 / 24) : S.time;   // il meteorite cade la sera
      S.ev = { kind, lat: p.lat, lng: p.lng, day: S.day, from: t0, to: Math.min(0.999, t0 + EVENT_LIFE), done: false };
      break;
    }
    evSync();
  }
  function evLive() {
    const v = S.ev;
    return v && !v.done && v.day === S.day && S.time >= v.from && S.time < v.to;
  }
  function evSync() {
    const live = evLive();
    if (evE && (!S.ev || evE.type !== 'ev_' + S.ev.kind || evE.lat !== S.ev.lat || evE.lng !== S.ev.lng)) {
      show(evE, false); ents.delete(evE.id);
      if (target === evE) target = null;
      evE = null;
    }
    if (live && !evE) {
      const v = S.ev;
      evE = { id: 'npc_ev', kind: 'struct', type: 'ev_' + v.kind, lat: v.lat, lng: v.lng, ref: { type: 'ev_' + v.kind, npc: true } };
      ents.set(evE.id, evE);
      visTimer = 0;
      if (!v.told) {
        v.told = true;
        toast(`📍 ${EVENTS[v.kind].icon} ${EVENTS[v.kind].name} a ${Math.round(dist(v, S.pos))} m! Tocca il segnale in alto per andarci`, 'quest');
      }
    } else if (!live && evE) {
      show(evE, false); ents.delete(evE.id);
      if (target === evE) target = null;
      evE = null;
    }
    // stavi camminando verso l'evento: appena lo vedi, il personaggio ci va da solo
    if (evE && evE.marker && moveTo && !target && dist(moveTo, evE) < 3) { target = evE; moveTo = null; setDest(null); }
    const chip = $('#evchip');
    const soon = S.ev && !S.ev.done && S.ev.day === S.day && S.time < S.ev.from;
    if (soon && S.tut >= TUTORIAL.length) {
      const h = (S.ev.from - S.time) * 24;
      chip.hidden = false;
      chip.innerHTML = `<b>${EVENTS[S.ev.kind].icon}</b> Stasera: ${EVENTS[S.ev.kind].name.toLowerCase()} <span>tra ${h >= 1 ? Math.floor(h) + ' h' : Math.round(h * 60) + ' min'}</span>`;
      return;
    }
    if (!live) { chip.hidden = true; return; }
    const v = S.ev, d = dist(v, S.pos), vv = vecM(S.pos, v);
    const arrows = ['➡️', '↗️', '⬆️', '↖️', '⬅️', '↙️', '⬇️', '↘️'];
    const ar = arrows[(Math.round(Math.atan2(vv.y, vv.x) / (Math.PI / 4)) + 8) % 8];
    const left = (v.to - S.time) * 24;
    chip.hidden = false;
    chip.innerHTML = `<b>${EVENTS[v.kind].icon}</b> ${EVENTS[v.kind].name} <span>${d < 15 ? 'qui!' : `${Math.round(d)} m ${ar}`} · ⏳ ${left >= 1 ? Math.floor(left) + ' h' : Math.round(left * 60) + ' min'}</span>`;
  }
  function evGo() {
    if (!evLive()) return S.ev && !S.ev.done ? toast(`${EVENTS[S.ev.kind].icon} Arriverà stasera: tieni pronto il piccone ⛏️`) : null;
    if (S.gps) return toast(`Cammina verso ${EVENTS[S.ev.kind].name}: è a ${Math.round(dist(S.ev, S.pos))} m`);
    cancelGather();
    target = evE && evE.marker ? evE : null;
    moveTo = target ? null : { lat: S.ev.lat, lng: S.ev.lng };
    setDest(moveTo);
    if (!target) map.panTo([S.ev.lat, S.ev.lng]);
  }
  function eventAction(e) {
    const v = S.ev, ed = EVENTS[v.kind];
    const r = rng(hash(S.day, 313));
    const loot = { ...ed.loot[Math.floor(r() * ed.loot.length)] };
    if (ed.tool && !owns(ed.tool) && !owns(ed.tool + 'Ferro')) return toast(`${ed.desc}`, 'warn');
    if (ed.want) {
      const food = ed.want.find(k => has(k));
      if (!food) return toast(`🧙 «Ho tanta fame…» Portagli qualcosa da mangiare: ${ed.want.slice(0, 4).map(k => ITEMS[k].icon).join(' ')}`, 'warn');
      pay({ [food]: 1 });
      toast(`🧙 «Grazie per ${ITEMS[food].name.toLowerCase()}! Prendi questo.»`, 'quest');
    }
    if (v.kind === 'alveare' && !(S.eq.corpo === 'mantello')) { hurtPlayer(8); floatText('🐝 -8', 'red'); SFX.play('hurt'); }
    v.done = true;
    S.c.events = (S.c.events || 0) + 1;
    give(loot);
    addXp('vita', 20);
    diaryAdd('ev_' + v.kind);
    SFX.play('quest'); SFX.play('pickup'); HAPTIC.buzz([30, 30, 60]);
    floatText('+' + itemsText(loot), 'gold');
    toast(`${ed.icon} ${ed.name}: ${itemsText(loot)}`, 'quest');
    fadeEvent();
  }
  function fadeEvent() { setDest(null); evSync(); }

  // ---------- Capitolo: il vecchio faro ----------
  let chE = null, chCave = null;
  const chLit = () => !!(S.ch && S.ch.stage >= CHAPTER.length);
  function chapterLight(p) { return chLit() && dist(S.ch, p) < 90; }
  function chapterStart() {
    const r = rng(hash(S.home.lat * 1e4, S.home.lng * 1e4, 77));
    let spot = null, dry = null;
    for (let i = 0; i < 260 && !spot; i++) {
      const a = r() * Math.PI * 2, p = offsetM(S.home, Math.cos(a) * (260 + i * 3), Math.sin(a) * (260 + i * 3)), t = TERRAIN.at(p);
      if (t === 'acqua' || t === 'strada' || GEN.islandAt(p)) continue;
      if (S.structs.some(s => dist(s, p) < 40) || landmarksNear(p, 120).length) continue;
      dry = dry || p;
      if ([[30, 0], [-30, 0], [0, 30], [0, -30]].some(([x, y]) => TERRAIN.isWater(offsetM(p, x, y)))) spot = p;
    }
    spot = spot || dry || offsetM(S.home, 200, 0);
    // la grotta della lente: tra le rocce se ce ne sono, dalla parte opposta
    let cave = null, any = null;
    for (let i = 0; i < 260 && !cave; i++) {
      const a = r() * Math.PI * 2, p = offsetM(S.home, Math.cos(a) * (220 + i * 3), Math.sin(a) * (220 + i * 3)), t = TERRAIN.at(p);
      if (t === 'acqua' || GEN.islandAt(p) || dist(p, spot) < 200) continue;
      any = any || p;
      if (t === 'roccia') cave = p;
    }
    cave = cave || any || offsetM(S.home, -200, 0);
    S.ch = { id: 'faro', stage: 0, lat: spot.lat, lng: spot.lng, cave: { lat: cave.lat, lng: cave.lng }, got: {} };
    SFX.play('quest');
    toast('📖 Nuovo capitolo: Il vecchio faro. Lo trovi in 📜 Missioni', 'quest');
  }
  function chapterSync() {
    if (!S.ch) { if (S.tut >= TUTORIAL.length && S.day >= 2 && !isNight()) chapterStart(); else return; }
    const type = chLit() ? 'lm_faroAcceso' : 'lm_faro';
    if (chE && chE.type !== type) { show(chE, false); ents.delete(chE.id); chE = null; }
    if (!chE) { chE = { id: 'npc_ch', kind: 'struct', type, lat: S.ch.lat, lng: S.ch.lng, ref: { type, npc: true } }; ents.set(chE.id, chE); visTimer = 0; }
    if (S.ch.stage === 2 && !chCave) {
      delete S.dep.ch_cave;
      chCave = { id: 'ch_cave', kind: 'node', type: 'grotta', name: 'della lente', lat: S.ch.cave.lat, lng: S.ch.cave.lng, wet: false };
      ents.set(chCave.id, chCave); visTimer = 0;
    } else if (S.ch.stage !== 2 && chCave) { show(chCave, false); ents.delete(chCave.id); if (target === chCave) target = null; chCave = null; }
    if (S.ch.stage === 0 && dist(S.ch, S.pos) < 25) {
      S.ch.stage = 1;
      addXp('vita', 20); SFX.play('quest');
      modal(`<div class="chart">${PIX.sprite('lm_faro')}</div><h2>Il vecchio faro</h2><p>È spento da anni, e di notte la costa è nera. Se lo ripari, la sua luce terrà lontani i lupi tutt'intorno e potrai viaggiarci dalla mappa.</p>`, [['Lo riparo io', null, 'primary']]);
    }
  }
  function chapterFound(e) {
    if (e.id !== 'ch_cave' || !S.ch || S.ch.stage !== 2) return;
    S.ch.stage = 3; S.ch.got = {};
    SFX.play('quest'); HAPTIC.buzz([40, 40, 80]);
    modal(`<div class="chart">${PIX.sprite('lente')}</div><h2>La lente del faro!</h2><p>Era avvolta in una vecchia coperta, in fondo alla grotta. Riportala al faro.</p>`, [['Andiamo', null, 'primary']]);
  }
  const chNeed = () => { const st = CHAPTER[S.ch.stage]; return st && st.need ? Object.entries(st.need).map(([k, n]) => [k, n, S.ch.got[k] || 0]) : []; };
  function chapterAction() {
    if (chLit()) return toast('🗼 Il faro è acceso: qui intorno i lupi non si avvicinano');
    const need = chNeed();
    if (!need.length) return toast(`📖 ${CHAPTER[S.ch.stage].t}`);
    const put = {};
    for (const [k, n, g] of need) { const q = Math.min(n - g, count(k)); if (q > 0) { put[k] = q; S.ch.got[k] = g + q; } }
    if (!Object.keys(put).length) return toast(`Al faro servono ancora: ${need.filter(x => x[2] < x[1]).map(([k, n, g]) => `${n - g} ${ITEMS[k].icon}`).join('  ')}`, 'warn');
    pay(put);
    SFX.play('build'); HAPTIC.buzz([30, 40, 30]);
    burst(chE, 10, true);
    if (chNeed().some(x => x[2] < x[1])) { toast(`🔨 Hai consegnato ${itemsText(put)}`); return save(); }
    S.ch.stage++; S.ch.got = {};
    addXp('arte', 40);
    if (!chLit()) { SFX.play('quest'); toast('🔨 Muri e scala riparati! Ora manca la lente: cercala nella grotta', 'quest'); return save(); }
    give(CHAPTER_REWARD); addXp('vita', 60);
    SFX.play('quest'); setTimeout(() => SFX.play('quest'), 700);
    chapterSync(); save();
    modal(`<div class="chart">${PIX.sprite('lm_faroAcceso')}</div><h2>Il faro è acceso!</h2><p>La sua luce gira sulla costa ogni notte. I lupi non si avvicinano a meno di 90 metri e dalla mappa 🗺️ puoi viaggiare fin qui.</p><p>Ricompensa: ${itemsText(CHAPTER_REWARD)}</p>`, [['Che meraviglia', null, 'primary']]);
  }
  const chapterVerb = () => chLit() ? '🗼 Il tuo faro' : chNeed().length ? '🔨 Ripara il faro' : '🗼 Vecchio faro';
  const chTarget = () => S.ch.stage === 2 ? S.ch.cave : S.ch;
  function chapterCard() {
    if (!S.ch) return '';
    const n = S.ch.stage, st = CHAPTER[n], lit = chLit();
    return `<div class="chapter"><div class="chart">${PIX.sprite(lit ? 'lm_faroAcceso' : 'lm_faro')}</div><div class="mid"><small>📖 Capitolo 1</small><b>Il vecchio faro</b>` +
      `<i class="qbar"><b style="width:${100 * n / CHAPTER.length}%"></b></i><p>${lit ? 'Completato: il faro illumina la costa.' : st.t}</p>` +
      (lit ? '' : `<div class="cost">${chNeed().map(([k, q, g]) => `<span class="${g >= q ? 'ok' : has(k, q - g) ? 'ok' : 'no'}">${itemArt(k)} ${g}/${q} <small>(hai ${count(k)})</small></span>`).join('')}</div>` +
        (n === 2 && S.eq.accessorio !== 'lanterna' ? '<p class="note">Per entrare serve la lanterna 🏮: creala al banco da lavoro.</p>' : '') +
        `<button class="chgo">🚶 Vai (${Math.round(dist(chTarget(), S.pos))} m)</button>`) + '</div></div>';
  }
  function chapterGo() { const t = chTarget(); walkTo(t.lat, t.lng); }
  function walkTo(lat, lng) {
    if (S.gps) return toast('In modalità GPS ci devi andare a piedi davvero!');
    cancelGather(); target = null; moveTo = { lat, lng }; setDest(moveTo);
    toast(`In cammino: ${Math.round(dist(S.pos, moveTo))} m`);
  }

  // ---------- Bussola: casa, capitolo, punti di riferimento e pericoli sul bordo dello schermo ----------
  let cmpT = 0, cmpLm = null, cmpIsl = null, cmpNext = 0;
  const cmpEls = new Map();
  function compassTick() {
    if (performance.now() < cmpNext) return;
    cmpNext = performance.now() + 160;
    const box = $('#cmp'), list = [];
    if (S.tut < TUTORIAL.length || S.opt.compass === false) { box.innerHTML = ''; cmpEls.clear(); return; }
    if (now() > cmpT) { cmpT = now() + 1500; cmpLm = landmarksNear(S.pos, 700)[0] || null; cmpIsl = canSail() ? GEN.islandsNear(S.pos, 900).find(l => !S.isl[l.id]) || null : null; }
    if (S.structs.length) list.push(['home', S.home, '🏠', 60]);
    if (S.ch && !chLit()) list.push(['ch', chTarget(), '📖', 30]);
    if (cmpLm) list.push(['lm' + (S.found.some(f => f.id === cmpLm.id) ? '' : ' unk'), cmpLm, PIX.sprite('lm_' + cmpLm.look, season), 40]);
    if (cmpIsl) list.push(['isl', cmpIsl, '🏝️', 40]);
    let w = null, wd = S.up ? 260 : 150;   // dall'alto si vede più lontano
    if (isNight()) for (const x of wolves) { const d = dist(x, S.pos); if (!x.dead && d < wd) { wd = d; w = x; } }
    if (w) list.push(['foe', w, '🐺', 0]);
    const sz = map.getSize(), W2 = sz.x, H2 = sz.y, x0 = 24, x1 = W2 - 24, y0 = 226, y1 = H2 - 212, cx = W2 / 2, cy = H2 / 2;
    const used = [], seen = new Set();
    for (const [cls, p, ic, min] of list) {
      const d = dist(p, S.pos), q = map.latLngToContainerPoint([p.lat, p.lng]);
      if (d < min || (q.x > x0 && q.x < x1 && q.y > y0 - 60 && q.y < y1 + 60)) continue;
      const dx = q.x - cx, dy = q.y - cy, k = Math.min(dx ? (dx > 0 ? x1 - cx : cx - x0) / Math.abs(dx) : 1e9, dy ? (dy > 0 ? y1 - cy : cy - y0) / Math.abs(dy) : 1e9);
      let x = cx + dx * k, y = cy + dy * k;
      for (const u of used) if (Math.hypot(u[0] - x, u[1] - y) < 42) { if (x <= x0 + 1 || x >= x1 - 1) y = u[1] + (y >= u[1] ? 44 : -44); else x = u[0] + (x >= u[0] ? 44 : -44); }
      used.push([x, y]);
      // si riusano gli stessi pulsanti: ricrearli farebbe perdere i tocchi
      const id = cls.split(' ')[0];
      let b = cmpEls.get(id);
      if (!b) { b = document.createElement('button'); b.innerHTML = '<span></span><small></small><i></i>'; box.appendChild(b); cmpEls.set(id, b); }
      seen.add(id);
      b.className = 'c-' + cls;
      if (b._ic !== ic) { b._ic = ic; b.children[0].innerHTML = ic; }
      const txt = d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km';
      if (b._txt !== txt) { b._txt = txt; b.children[1].textContent = txt; b.setAttribute('aria-label', `${id === 'home' ? 'Casa' : id === 'ch' ? 'Capitolo' : id === 'foe' ? 'Lupi' : id === 'isl' ? 'Isola' : 'Punto di riferimento'} a ${txt}`); }
      b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      b.children[2].style.transform = `rotate(${Math.atan2(dy, dx).toFixed(2)}rad)`;
      if (cls === 'foe') delete b.dataset.ll; else b.dataset.ll = `${p.lat},${p.lng}`;
    }
    for (const [k, b] of cmpEls) if (!seen.has(k)) { b.remove(); cmpEls.delete(k); }
  }
  // occhi che brillano nel buio e fascio di luce del faro
  function eyesTick() {
    const box = $('#eyes'), night = isNight();
    const show2 = night ? wolves.filter(w => w.marker && !w.dead) : [];
    while (box.children.length < show2.length) { const d = document.createElement('div'); d.className = 'eye'; d.innerHTML = '<i></i><i></i>'; box.appendChild(d); }
    [...box.children].forEach((d, i) => {
      const w = show2[i];
      d.hidden = !w;
      if (!w) return;
      const q = map.latLngToContainerPoint([w.lat, w.lng]);
      d.style.transform = `translate(${Math.round(q.x)}px,${Math.round(q.y - 26)}px)`;
      d.classList.toggle('alpha', w.type === 'capobranco');
    });
    const beam = $('#beam'), on = night && chLit() && dist(S.ch, S.pos) < 260;
    beam.hidden = !on;
    if (on) { const q = map.latLngToContainerPoint([S.ch.lat, S.ch.lng]); beam.style.transform = `translate(${Math.round(q.x)}px,${Math.round(q.y - 105)}px)`; }
  }

  // ---------- Meteo ----------
  const isWet = () => W.kind === 'pioggia' || W.kind === 'temporale' || W.kind === 'neve';
  const covered = s => S.structs.some(t => t.type === 'tettoia' && dist(t, s) <= 8) || homeOk(s);
  function simWeather() {
    // meteo simulato, uguale per tutto il giorno di gioco
    const r = rng(hash(S.day, Math.round(S.pos.lat * 10), Math.round(S.pos.lng * 10)));
    const winter = season === 'inverno', summer = season === 'estate';
    const kind = pick(r, { sereno: summer ? 60 : 45, nuvoloso: 25, pioggia: 15, nebbia: winter ? 12 : 7, temporale: summer ? 7 : 4, neve: winter ? 18 : 0 });
    const base = { inverno: -2, primavera: 10, estate: 20, autunno: 8 }[season];
    const temp = kind === 'neve' ? -2 - Math.round(r() * 4) : Math.round(base + r() * 12);
    return { kind, temp, wind: Math.round(r() * 25), real: false, day: S.day };
  }
  async function updateWeather(force) {
    if (!S.opt.realWeather) {
      if (force || W.real || W.day !== S.day) setWeather(simWeather());
      return;
    }
    const moved = !weatherPos || dist(weatherPos, S.pos) > 20000;
    if (weatherBusy || (!force && !moved && now() - weatherAt < 15 * 60000)) return;
    weatherBusy = true;
    try {
      const w = await fetchWeather(S.pos.lat, S.pos.lng);
      weatherPos = { ...S.pos };
      setWeather(w);
    } catch (e) {
      if (W.real || W.day !== S.day || force) setWeather(simWeather());
    }
    weatherAt = now();
    weatherBusy = false;
  }
  function setWeather(w) {
    const changed = w.kind !== W.kind;
    W = w;
    S.w = w;
    document.body.dataset.weather = w.kind;
    if (changed && running) toast(`Meteo: ${WEATHER[w.kind].name}, ${w.temp}°C${w.real ? ' (meteo reale)' : ''}`);
  }
  function weatherEffects() {
    const fx = { water: 1, food: 1, energy: 1, cold: 0, notes: [] };
    if (W.kind === 'pioggia' || W.kind === 'temporale') { fx.water = 0.6; fx.notes.push('la sete cala più piano'); fx.notes.push('la pioggia può spegnere i fuochi scoperti'); }
    if (W.kind === 'temporale') { fx.energy = 1.5; fx.notes.push('ti stanchi di più'); }
    if (W.kind === 'nebbia') fx.notes.push('vedi meno lontano');
    if (atHome) { fx.notes.push('🏠 sei in casa: al riparo da freddo e pioggia, guarisci più in fretta'); return fx; }
    const sun = Object.values(S.eq).some(k => k && ITEMS[k].sun);
    if (W.temp >= 28) { fx.water *= sun ? 1.2 : 1.6; fx.notes.push(sun ? 'fa caldo, ma il cappello ti ripara' : 'fa caldo: hai più sete (un cappello aiuta)'); }
    // il freddo percepito: in alta quota, sui ghiacciai e in acqua fa più freddo
    let temp = W.temp;
    if (terr === 'ghiaccio') temp -= 8;
    if (swimming && !sailing) temp -= 6;
    const warmth = gear('warm');
    if (temp <= 5) {
      const warm = warmth >= (temp <= -5 ? 2 : 1) || nearLight(S.pos, 6);
      if (!warm) { fx.food = 1.5; fx.cold = temp <= 0 ? 0.15 : 0; fx.notes.push(temp <= 0 ? 'gela: perdi salute senza vestiti caldi o fuoco' : 'fa freddo: hai più fame senza vestiti caldi o fuoco'); }
      else fx.notes.push('fa freddo, ma sei al caldo');
    }
    if (swimming && !sailing) fx.notes.push('stai nuotando: ti stanchi in fretta');
    return fx;
  }
  function weatherTick(dt) {
    fireT -= dt;
    if (fireT <= 0) {
      fireT = 10;
      updateSeason();
      if (W.kind === 'pioggia' || W.kind === 'temporale') {
        for (const s of S.structs) {
          if ((s.type === 'falo' || s.type === 'torcia') && !s.out && !covered(s) && Math.random() < 0.12) {
            s.out = true;
            refreshStruct(s);
            if (dist(s, S.pos) < 200) toast(`La pioggia ha spento: ${STRUCTS[s.type].name}`, 'warn');
          }
        }
      }
      updateWeather(false);
    }
    if (W.kind === 'temporale') {
      boltT -= dt;
      if (boltT <= 0) {
        boltT = 12 + Math.random() * 25;
        const f = $('#bolt');
        f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
        setTimeout(() => SFX.play('thunder'), 400 + Math.random() * 1500);
      }
    }
    if (isWet() && W.kind !== 'neve' && Math.random() < dt * 2) SFX.play('rain', W.kind === 'temporale' ? 0.07 : 0.04);
  }
  function weatherInfo() {
    const fx = weatherEffects();
    modal(`<h2>${WEATHER[W.kind].icon} ${WEATHER[W.kind].name} · ${W.temp}°C</h2>
      <p>${W.real ? 'Meteo reale della tua zona in questo momento.' : 'Meteo simulato (attiva il meteo reale dal menu).'} Vento ${W.wind} km/h.</p>
      <p><b>${SEASONS[season].icon} ${SEASONS[season].name}</b>: ${SEASONS[season].note}.</p>
      <p class="note">${siegeNow() ? '⚠️ Assedio in corso: resisti fino all\'alba!' : `Prossimo assedio: notte del giorno ${nextSiegeDay()}.`}</p>
      ${fx.notes.length ? '<ul class="howto">' + fx.notes.map(n => `<li>${n}</li>`).join('') + '</ul>' : '<p class="note">Nessun effetto particolare.</p>'}`,
      [['Ok', null, 'primary']]);
  }

  // ---------- Suoni d'ambiente ----------
  function ambience(dt) {
    ambT -= dt;
    if (ambT > 0) return;
    ambT = 0.12;
    const fire = S.structs.find(s => (s.type === 'falo' || s.type === 'camino') && dist(s, S.pos) < 30);
    if (fire && Math.random() < 0.45) SFX.play('crackle', 0.12 * (1 - dist(fire, S.pos) / 30));
    if (Math.random() < 0.02) SFX.play(isNight() ? 'cricket' : 'bird');
  }

  // ---------- HUD ----------
  function nearestInteractable() {
    // priorità: animali che ti attaccano, poi risorse e strutture, poi prede
    let best = null, bs = Infinity;
    const range = S.gps ? GPS_RANGE : 25;
    for (const e of ents.values()) {
      if (!e.marker || isGone(e) || e.remote || (S.up && !sameFloor(e))) continue;
      const d = dist(e, S.pos);
      if (d > range) continue;
      let score = d;
      if (e.kind === 'animal') {
        const threat = e.aggro || (ANIMALS[e.type].hostile && (isNight() || e.deep));
        const ad = ANIMALS[e.type];
        const friendly = (ad.catchable && has('corda', ropes(ad))) || (ad.tame && !S.pet && (has('carne') || has('carneCotta')));
        score += threat ? -100 : friendly ? 0 : 30;
      }
      if (e.kind === 'struct') {
        const sd = STRUCTS[e.type];
        if (sd.floor || sd.rug || sd.bridge || (sd.wall && e.type !== 'porta' && e.ref.e && e.ref.hp >= wallMax(e.ref))) continue;
        score -= sd.event ? 20 : 6;
      }
      if (score < bs) { bs = score; best = e; }
    }
    return best;
  }
  function actLabel(e) {
    const d = defOf(e);
    if (e.kind === 'node') return d.water ? `💧 Bevi` : d.explore ? `🔎 Esplora · ${entName(e)}` : `✋ Raccogli · ${d.name}`;
    if (e.kind === 'animal' && d.tame) return S.pet ? `🐕 ${d.name}` : `🍖 Addomestica · ${d.name}`;
    if (e.kind === 'animal') return d.catchable && has('corda', ropes(d)) ? `🪢 Cattura · ${d.name}${ropes(d) > 1 ? ` (${ropes(d)} corde)` : ''}` : `⚔️ Attacca · ${d.name}`;
    if (e.ref && e.ref.out) return `🔥 Riaccendi · ${d.name}`;
    if (e.type === 'porta' && e.ref.e && e.ref.hp >= wallMax(e.ref)) return e.ref.open ? '🚪 Chiudi la porta' : '🚪 Spalanca la porta';
    if (d.event) return EVENTS[d.event].verb;
    if (d.chapter) return chapterVerb();
    if (d.wall) return e.ref.hp < wallMax(e.ref) ? `🔨 Ripara · ${d.name}` : `${d.icon} ${d.name}`;
    switch (e.type) {
      case 'tenda': return isNight() ? '😴 Dormi' : '😴 Riposa';
      case 'mercante': return '🤝 Commercia';
      case 'orto': {
        const s = e.ref;
        if (!s.crop) return '🌱 Pianta';
        const left = cropLeft(s);
        return left <= 0 ? `🧺 Raccogli · ${CROPS[s.crop].name}` : `${CROPS[s.crop].icon} ${CROPS[s.crop].name} ${Math.round(100 * (1 - left / cropTime(s)))}%`;
      }
      case 'letto': return isNight() ? '🛏️ Dormi' : '🛏️ Riposa';
      case 'armadio': return '🗄️ Armadio';
      case 'cassa': return '📦 Cassa';
      case 'dispensa': return '🧺 Dispensa';
      case 'scala': return S.up ? '⬇️ Scendi' : '⬆️ Sali al piano di sopra';
      case 'cannocchiale': return '🔭 Guarda lontano';
      case 'tavolo': return '🍽️ Mangia a tavola';
      case 'camino': return '🍖 Cucina al camino';
      case 'stalla': return '🐄 Stalla';
      case 'pollaio': return '🐔 Pollaio';
      case 'falo': return '🍖 Cucina';
      case 'banco': return '🛠️ Banco';
      case 'fornace': return '🔥 Fornace';
      default: return `${d.icon} ${d.name}`;
    }
  }
  let actEnt = null, fishEnt = null;
  function updateHud() {
    const bars = [['hp', S.hp], ['food', S.food], ['water', S.water], ['energy', S.energy]];
    for (const [k, v] of bars) {
      const el = $(`#st-${k}`);
      el.querySelector('b').style.width = v + '%';
      el.classList.toggle('low', v < 25);
    }
    const fl = $('#flaskN');
    if (owns('borraccia')) { fl.hidden = false; fl.textContent = S.flask; fl.classList.toggle('empty', !S.flask); }
    else fl.hidden = true;
    const h = hour();
    const hh = String(Math.floor(h)).padStart(2, '0'), mm = String(Math.floor((h % 1) * 60 / 10) * 10).padStart(2, '0');
    const wi = W.kind === 'sereno' && isNight() ? '🌙' : WEATHER[W.kind].icon;
    $('#clock').textContent = `${siegeNow() ? '⚠️ ' : ''}${hh}:${mm} · G${S.day} · ${SEASONS[season].icon} ${wi} ${W.temp}°`;

    // buio: rampa 19–21 e 5–7
    let dark;
    if (h >= 21 || h < 5) dark = 1;
    else if (h >= 19) dark = (h - 19) / 2;
    else if (h < 7) dark = 1 - (h - 5) / 2;
    else dark = 0;
    if (terr === 'fitto') dark = Math.max(dark, 0.42);   // sotto le chiome c'è sempre penombra
    const lit = nearLight(S.pos, 6);
    nightLight += ((lit ? 1 : 0) - nightLight) * 0.3;
    const fog = W.kind === 'nebbia' ? 0.6 : 1;
    const lamp = S.eq.accessorio === 'lanterna' ? 1 : 0;
    const flick = nightLight > 0.4 ? (Math.random() - 0.5) * 14 : 0;   // il fuoco tremola
    const r0 = (60 + lamp * 45 + nightLight * 90 + flick) * fog, r1 = (170 + lamp * 80 + nightLight * 140) * fog;
    const n = $('#night');
    n.style.opacity = (dark * 0.8).toFixed(2);
    n.style.background = `radial-gradient(circle at 50% 50%, rgba(8,14,30,0) ${r0}px, rgba(8,14,30,.96) ${r1}px)`;

    // terreno e altitudine
    const tc = $('#terrain');
    const T = TERRAINS[terr];
    if (T || rel || atHome) {
      tc.hidden = false;
      const g = rel ? Math.hypot(rel.slope.x, rel.slope.y) : 0;
      tc.textContent = (S.up ? '🪜 Piano di sopra · ' : atHome ? '🏠 In casa · ' : '') + (swimming ? (sailing ? (owns('barca') ? '⛵ In barca' : '🛶 In zattera') : '🏊 Nuoti') : T ? `${T.icon} ${T.name}` : '') +
        (rel ? ` · ⛰️ ${Math.round(rel.alt)} m${g > 0.15 ? ' · ripido' : g > 0.06 ? ' · pendio' : ''}` : '');
      tc.classList.toggle('warn', swimming && !sailing);
    } else tc.hidden = true;

    const sc = $('#sick');
    sc.hidden = !(S.sick > 0);
    if (S.sick > 0) sc.textContent = `🤒 Malato · ${fmtTime(S.sick * 1000)}`;
    actEnt = nearestInteractable();
    const act = $('#act');
    if (actEnt && !gather && !fish) { act.hidden = false; act.textContent = actLabel(actEnt); }
    else act.hidden = true;
    fishEnt = has('canna') && !fish && !gather ? nearestFishWater() : null;
    $('#act2').hidden = !fishEnt;
    if (!$('#sheet').hidden && $('#sheet').dataset.tab === 'craft') refreshCraftNeeds();
    checkQuests();
    checkDaily();
    evSync();
    chapterSync();
    compassTick();
    tutorialTick();
    merchantTick();
    if (placing) refreshPlace();
  }

  // ---------- Pannelli ----------
  function openSheet(tab) {
    const sh = $('#sheet');
    if (sh.hidden || sh.dataset.tab !== tab) $('#sheet .body').scrollTop = 0;
    sh.hidden = false;
    document.body.classList.add('sheeton');
    sh.dataset.tab = tab;
    for (const b of document.querySelectorAll('#sheet .tabs button')) b.classList.toggle('on', b.dataset.tab === tab);
    $('#sheet .tabs [data-tab=chest]').hidden = tab !== 'chest';
    if (tab !== 'skill') delete $('#sheet .body').dataset.scrolled;
    renderSheet();
  }
  function closeSheet() { $('#sheet').hidden = true; document.body.classList.remove('sheeton'); }
  function costHtml(cost) {
    return Object.entries(cost).map(([k, n]) =>
      `<span class="${has(k, n) ? 'ok' : 'no'}">${itemArt(k)} ${n} <small>(hai ${count(k)})</small></span>`).join('');
  }
  function renderSheet() {
    const sh = $('#sheet');
    if (sh.hidden) return;
    const body = $('#sheet .body');
    const tab = sh.dataset.tab;
    sh.classList.toggle('pts', S.pts > 0);
    if (tab === 'eq') {
      const slotBtn = sl => {
        const k = S.eq[sl];
        return `<button class="eqslot ${k ? 'full' : ''}" data-uneq="${k ? sl : ''}"><span class="ic">${k ? itemArt(k) : `<i>${SLOTS[sl].icon}</i>`}</span>` +
          `<small>${SLOTS[sl].name}</small><b>${k ? ITEMS[k].name : 'vuoto'}${k === 'borraccia' ? ` · ${S.flask}/${FLASK_MAX}` : ''}</b>` +
          (k && DURABILITY[k] ? `<i class="dur ${durOf(k) <= 10 ? 'low' : ''}"><b style="width:${Math.min(100, 100 * durOf(k) / maxDur(k))}%"></b></i>` : '') + '</button>';
      };
      const wear = Object.keys(ITEMS).filter(k => S.inv[k] > 0 && ITEMS[k].slot);
      const spd = Math.round((Math.max(0.6, 1 + gear('speed')) * (P('maratoneta') ? 1.1 : 1) - 1) * 100);
      body.innerHTML = (S.pts > 0 ? `<button class="ptsbanner" data-tab="skill">⭐ Hai ${S.pts} punt${S.pts > 1 ? 'i' : 'o'} talento: usal${S.pts > 1 ? 'i' : 'o'} in Abilità ›</button>` : '') +
        `<div class="who"><b>${esc(S.name || 'Il tuo personaggio')}</b><button class="ghost" data-look="1">✏️ Personalizza</button></div><div class="doll"><div class="col">${['testa', 'corpo', 'cintura', 'piedi'].map(slotBtn).join('')}</div>` +
        `<div class="fig">${pArt(S.eq, { look: S.look, dye: S.dye })}</div><div class="col">${['arma', 'accessorio', 'zaino'].map(slotBtn).join('')}</div></div>` +
        `<div class="stats4"><span>⚔️ Danno <b>${weaponDmg()}</b></span><span>🛡️ Difesa <b>${Math.round(armorCut() * 100 + (P('pelleDura') ? 15 : 0))}%</b></span>` +
        `<span>🔥 Calore <b>${gear('warm')}</b></span><span>👟 Velocità <b>${spd >= 0 ? '+' : ''}${spd}%</b></span></div>` +
        '<p class="note">Tocca un oggetto che indossi per toglierlo. Quello che indossi non occupa spazio nello zaino.</p>' +
        dyeHtml() +
        (S.pet ? `<div class="row small petrow"><span class="ic">${art('cane')}</span><div class="mid"><b>${esc(S.pet.name)}</b>` +
          `<div class="desc">${S.pet.down && S.pet.down > now() ? `Si sta riprendendo a casa (${Math.ceil((S.pet.down - now()) / 60000)} min)` : `Salute ${Math.round(S.pet.hp)}/${S.pet.max} · ti difende, avvisa se arrivano lupi e porta ${PET_SLOTS} spazi`}</div></div>` +
          `<button class="ghost" data-petname="1">Nome</button></div>` : '') +
        (wear.length ? '<h3>Nello zaino</h3>' + wear.map(k => {
          const it = ITEMS[k];
          return `<div class="row small"><span class="ic">${itemArt(k)}</span><div class="mid"><b>${it.name}</b><div class="desc">${SLOTS[it.slot].name} · ${itemInfo(k)}</div></div>` +
            `<button data-equip="${k}">${equipVerb(it)}</button></div>`;
        }).join('') : '<p class="empty">Crea vestiti, armi e accessori nella scheda Crea 🔨</p>');
    } else if (tab === 'skill') {
      const ready = perksReady();
      const tip = !S.pts ? 'Ne guadagni uno a ogni livello: fai le cose per migliorare.'
        : ready.length ? `Tocca <b>Sblocca</b> su un talento con la ⭐ qui sotto (${ready.length} disponibil${ready.length > 1 ? 'i' : 'e'}).`
        : 'Per ora nessun talento è disponibile: sali di livello in un\'abilità per sbloccarne di nuovi (il livello richiesto è scritto sotto ogni talento).';
      body.innerHTML = `<div class="pts ${S.pts ? 'on' : ''}">⭐ Punti talento: <b>${S.pts}</b><small>${tip}</small></div>` +
        Object.entries(SKILLS).map(([sk, d]) => {
          const pr = levelProgress(S.xp[sk] || 0);
          const perks = PERKS.filter(x => x.skill === sk).map(x => {
            const own = P(x.id), can = !own && pr.level >= x.lv && S.pts > 0;
            return `<div class="perk ${own ? 'own' : pr.level >= x.lv ? 'open' : 'lock'}"><div><b>${own ? '✅' : pr.level >= x.lv ? '⭐' : '🔒'} ${x.name}</b>` +
              `<small>${x.desc}${!own && pr.level < x.lv ? ` · livello ${x.lv}` : ''}</small></div>` +
              (can ? `<button data-perk="${x.id}">Sblocca</button>` : '') + '</div>';
          }).join('');
          return `<div class="skill"><div class="sh"><span class="ic">${d.icon}</span><div class="mid"><b>${d.name} · liv. ${pr.level}</b><small>${d.desc}</small>` +
            `<i class="qbar"><b style="width:${Math.min(100, 100 * pr.cur / pr.need)}%"></b></i></div></div>${perks}</div>`;
        }).join('');
      const first = body.querySelector('[data-perk]');
      if (first && !body.dataset.scrolled) { body.dataset.scrolled = 1; first.closest('.skill').scrollIntoView({ block: 'center' }); }
    } else if (tab === 'inv') {
      const ids = Object.keys(ITEMS).filter(k => S.inv[k] > 0);
      const used = slotsUsed(S.inv), cap = capacity();
      const head = `<div class="cap ${used >= cap ? 'full' : ''}"><span>Spazi usati ${used}/${cap}</span><i><b style="width:${Math.min(100, 100 * used / cap)}%"></b></i></div>` +
        (owns('borraccia') ? `<div class="row small flaskrow"><span class="ic">${itemArt('borraccia')}</span><div class="mid"><b>Borraccia · ${S.flask}/${FLASK_MAX} sorsi</b>` +
          `<div class="sips">${Array.from({ length: FLASK_MAX }, (_, i) => `<i class="${i < S.flask ? 'on' : ''}"></i>`).join('')}</div>` +
          `<div class="desc">${S.flask ? 'Tocca Bevi o la barra blu in alto' : 'Vuota: si riempie quando bevi a una fonte'}</div></div>` +
          `<button data-flask="1" ${S.flask ? '' : 'disabled'}>Bevi</button></div>` : '');
      if (!ids.length) { body.innerHTML = head + '<p class="empty">Lo zaino è vuoto. Tocca alberi, rocce e cespugli sulla mappa per raccogliere.</p>'; return; }
      body.innerHTML = head + '<div class="grid">' + ids.map(k => {
        const it = ITEMS[k];
        return `<div class="slot"><button class="drop" data-drop="${k}" aria-label="Butta ${it.name}">✕</button>` +
          `<span class="ic">${itemArt(k)}</span><span class="nm">${it.name}</span>` +
          (DURABILITY[k] ? `<i class="dur ${durOf(k) <= 10 ? 'low' : ''}"><b style="width:${Math.min(100, 100 * durOf(k) / maxDur(k))}%"></b></i>` : '') +
          `<span class="ct">${it.tool ? (DURABILITY[k] ? `${durOf(k)}/${maxDur(k)} usi` : 'attrezzo') : '×' + S.inv[k]}${Math.ceil(S.inv[k] / stackOf(k)) > 1 ? ` · ${Math.ceil(S.inv[k] / stackOf(k))} spazi` : ''}</span>` +
          (it.use ? `<button data-use="${k}">${it.verb}</button>` : '') +
          (it.slot ? `<button data-equip="${k}">${equipVerb(it)}</button>` : '') +
          (DURABILITY[k] && durOf(k) < maxDur(k) && nearStruct('banco') ? `<button data-repair="${k}">Ripara</button>` : '') + '</div>';
      }).join('') + '</div>' +
      eqRepair() +
      `<p class="note">Ogni spazio contiene fino a 20 materiali o 10 cibi. Danno in attacco: ${weaponDmg()} · Animali abbattuti: ${S.stats.kills}</p>`;
    } else if (tab === 'quest') {
      const act = activeQuests().map(q => q.id);
      const st = S.streak || { n: 1, best: 1 };
      const nextGift = STREAK_GIFTS[Math.min(st.n + 1, STREAK_GIFTS.length) - 1].r;
      const daily = S.daily && S.daily.day === S.day ? '<h3 class="dhead">☀️ Sfide di oggi <small>giorno ' + S.day + '</small></h3>' +
        S.daily.list.map(x => {
          const d = dailyDef(x.id), cur = dailyCur(x);
          return `<div class="row quest daily ${x.done ? 'done' : ''}"><span class="ic">${x.done ? '✅' : '☀️'}</span><div class="mid"><b>${dailyText(x)}</b>` +
            `<div class="cost"><span>${x.done ? 'Fatta' : `${cur}/${x.n}`}</span><span>Premio: ${itemsText(d.r)} · ✨ ${SKILLS[d.sk].icon}</span></div>` +
            (x.done ? '' : `<i class="qbar"><b style="width:${100 * cur / x.n}%"></b></i>`) + '</div></div>';
        }).join('') +
        `<p class="note">${S.daily.bonus ? '🎁 Premio extra già preso: nuove sfide all\'alba.' : `Completale tutte e 3 per un premio extra: ${itemsText(DAILY_BONUS)}`}</p>` +
        `<div class="streak">🔥 <b>${st.n} ${st.n === 1 ? 'giorno' : 'giorni'} di fila</b><span>Torna domani: ${itemsText(nextGift)} · record ${st.best || st.n}</span></div>` +
        (evLive() ? `<button class="wide evgo">${EVENTS[S.ev.kind].icon} Vai a: ${EVENTS[S.ev.kind].name} (${Math.round(dist(S.ev, S.pos))} m)</button>` : '') +
        '' : '';
      body.innerHTML = chapterCard() + daily + '<h3 class="dhead">📜 Missioni</h3>' + '<p class="note">Completa le missioni per ottenere ricompense. Ne hai fino a 3 attive alla volta.</p>' +
        QUESTS.map(q => {
          const done = S.q.done.includes(q.id), on = act.includes(q.id);
          if (!done && !on) return '';
          const cur = Math.min(q.n, q.p(S.c, S));
          return `<div class="row quest ${done ? 'done' : ''}"><span class="ic">${done ? '✅' : '📜'}</span><div class="mid"><b>${q.t}</b>` +
            `<div class="cost"><span>${done ? 'Completata' : `${cur}/${q.n}`}</span><span>Premio: ${itemsText(q.r)}</span></div>` +
            (done ? '' : `<i class="qbar"><b style="width:${100 * cur / q.n}%"></b></i>`) + '</div></div>';
        }).join('') +
        `<p class="note">Missioni completate: ${S.q.done.length}/${QUESTS.length}</p>`;
    } else if (tab === 'chest') {
      const ch = S.structs.find(x => x.id === chestId);
      if (!ch || dist(ch, S.pos) > STATION_RANGE) { body.innerHTML = '<p class="empty">Avvicinati a una cassa o a un armadio per usarli.</p>'; return; }
      const list = (inv, act) => {
        const ids = Object.keys(ITEMS).filter(k => inv[k] > 0);
        if (!ids.length) return '<p class="empty">Vuoto</p>';
        return '<div class="grid">' + ids.map(k => `<div class="slot"><span class="ic">${itemArt(k)}</span>` +
          `<span class="nm">${ITEMS[k].name}</span><span class="ct">×${inv[k]}</span>` +
          `<button data-${act}="${k}">${act === 'put' ? 'Metti' : 'Prendi'}</button></div>`).join('') + '</div>';
      };
      const cd = STRUCTS[ch.type];
      body.innerHTML = `<h3>${cd.icon} ${cd.name} · ${slotsUsed(ch.items)}/${cd.store} spazi</h3>` + list(ch.items, 'take') +
        `<h3>🎒 Zaino · ${slotsUsed(S.inv)}/${capacity()} spazi</h3>` +
        `<button class="ghost wide" data-putall="1">Metti tutti i materiali qui</button>` + list(S.inv, 'put');
    } else if (tab === 'craft') {
      const only = !!S.opt.onlyCraftable;
      const rowOf = r => {
        const id = Object.keys(r.out)[0], it = ITEMS[id], info = itemInfo(id);
        return `<div class="row" data-r="${r.id}"><span class="ic">${itemArt(id)}</span><div class="mid"><b>${it.name}${r.out[id] > 1 ? ` ×${r.out[id]}` : ''}</b>` +
          (info ? `<div class="desc">${info}</div>` : '') +
          `<div class="cost">${costHtml(r.in)}</div>` +
          (r.needs ? `<div class="need" data-need="${r.needs}">Vicino a: ${STRUCTS[r.needs].icon} ${STRUCTS[r.needs].name}</div>` : '') +
          `</div><button data-craft="${r.id}" ${!canPay(r.in) ? 'disabled' : ''}>Crea</button></div>`;
      };
      const todo = RECIPES.filter(r => !(r.once && owns(Object.keys(r.out)[0])));
      const done = RECIPES.filter(r => r.once && owns(Object.keys(r.out)[0]));
      const shown = todo.filter(r => !only || (canPay(r.in) && (!r.needs || nearStruct(r.needs))));
      let html = `<div class="filters"><button class="chip ${only ? '' : 'on'}" data-only="0">Tutto</button><button class="chip ${only ? 'on' : ''}" data-only="1">Solo quello che posso creare</button></div>`;
      for (const cat of CRAFT_CATS) {
        const list = shown.filter(r => craftCat(Object.keys(r.out)[0]) === cat[0]);
        if (list.length) html += `<h3>${cat[1]}</h3>` + list.map(rowOf).join('');
      }
      if (!shown.length) html += '<p class="empty">Per ora non puoi creare niente qui: raccogli altri materiali o avvicinati a un falò, banco o fornace.</p>';
      if (done.length) html += `<details class="owned"><summary>Già creati (${done.length})</summary><div class="ownedlist">${done.map(r => itemArt(Object.keys(r.out)[0])).join('')}</div></details>`;
      body.innerHTML = html;
      refreshCraftNeeds();
    } else if (tab === 'build') {
      const near = S.structs.filter(s => dist(s, S.pos) < 30);
      body.innerHTML = (S.up ? '<p class="note">🪜 Sei al piano di sopra: vedi solo quello che si può mettere qui.</p>' : '') + Object.entries(STRUCTS).filter(([k, d]) => !d.npc && (!S.up || UPSTAIRS_OK(k))).map(([k, d]) =>
        `<div class="row"><span class="ic">${art(k) || d.icon}</span><div class="mid"><b>${d.name}</b><div class="desc">${d.desc}</div>` +
        `<div class="cost">${costHtml(costOf(d))}</div></div><button data-build="${k}" ${canPay(costOf(d)) ? '' : 'disabled'}>Costruisci</button></div>`
      ).join('') + (near.length ? '<h3>Strutture qui vicino</h3>' + near.map(s =>
        `<div class="row small"><span class="ic">${art(s.type) || STRUCTS[s.type].icon}</span><div class="mid">${STRUCTS[s.type].name}${s.u ? ' (sopra)' : ''} · ${Math.round(dist(s, S.pos))} m</div>` +
        `<button class="ghost" data-demo="${s.id}">Smonta</button></div>`).join('') : '');
    }
  }
  // tinture: cambiano il colore di quello che indossi
  const DYEABLE = ['testa', 'corpo', 'piedi'];
  function dyeHtml() {
    const dyes = Object.keys(ITEMS).filter(k => ITEMS[k].dye && S.inv[k] > 0);
    const worn = DYEABLE.map(sl => S.eq[sl]).filter(Boolean);
    if (!worn.length) return '';
    if (!dyes.length) return '<p class="note">🎨 Con le tinture (si fanno sul falò) puoi cambiare colore ai vestiti.</p>';
    return '<h3>🎨 Tingi i vestiti</h3>' + worn.map(k => `<div class="row small dyerow"><span class="ic">${itemArt(k)}</span><div class="mid"><b>${ITEMS[k].name}</b>` +
      `<div class="dyes">${dyes.map(d => `<button class="dye" data-dye="${k}|${d}" style="background:${ITEMS[d].dye}" aria-label="${ITEMS[d].name}"></button>`).join('')}` +
      (S.dye[k] ? `<button class="dye none" data-dye="${k}|" aria-label="Colore originale">↺</button>` : '') + '</div></div></div>').join('');
  }
  function dyeItem(k, d) {
    if (d && !has(d)) return;
    if (d) { pay({ [d]: 1 }); S.dye[k] = ITEMS[d].dye; S.c.dyed++; toast(`🎨 ${ITEMS[k].name} tinto di ${ITEMS[d].name.replace(/^Tintura /i, '')}`); }
    else delete S.dye[k];
    SFX.play('craft');
    playerKey = '';
    refreshPlayer(true);
    renderSheet();
  }
  function equipVerb(it) { return it.slot === 'arma' ? 'Impugna' : it.slot === 'zaino' ? 'Usa' : it.slot === 'cintura' ? 'Aggancia' : 'Indossa'; }
  // descrizione breve di cosa fa un oggetto
  function itemInfo(k) {
    const it = ITEMS[k], info = [];
    if (it.dmg) info.push(`⚔️ danno ${it.dmg}`);
    if (it.armor) info.push(`🛡️ difesa ${it.armor}`);
    if (it.warm) info.push(`🔥 calore ${it.warm}`);
    if (it.speed) info.push(`👟 ${it.speed > 0 ? '+' : ''}${Math.round(it.speed * 100)}% velocità`);
    if (it.slots) info.push(`🎒 +${it.slots} spazi`);
    if (it.sun) info.push('☀️ ripara dal caldo');
    if (it.light) info.push('💡 vedi di notte');
    if (it.dmgMul) info.push(`+${Math.round((it.dmgMul - 1) * 100)}% danno`);
    if (k === 'borraccia') info.push(`💧 ${FLASK_MAX} sorsi d'acqua senza occupare spazio`);
    if (k === 'zattera' || k === 'barca') info.push(k === 'barca' ? '⛵ veloce sull\'acqua' : '🛶 naviga sull\'acqua');
    if (k === 'canna') info.push('🎣 pesca in fiumi, laghi e mare');
    if (it.cure) info.push('💊 cura la malattia');
    if (it.xpMul) info.push(`⭐ +${Math.round((it.xpMul - 1) * 100)}% esperienza`);
    if (it.climb) info.push('⛰️ salite più facili');
    if (it.seed) info.push('🌱 si pianta nell\'orto');
    if (it.dye) info.push('🎨 tinge un vestito');
    if (SICK_RISK[k] && k !== 'marcio') info.push('⚠️ crudo: puoi ammalarti');
    if (k === 'marcio') info.push('🪱 concime per l\'orto');
    if (SPOIL[k]) info.push('⏳ va a male');
    if (it.use) for (const [s, v] of Object.entries(it.use)) info.push(`${{ food: '🍖 fame', water: '💧 sete', hp: '❤️ salute' }[s]} ${v > 0 ? '+' : ''}${v}`);
    return info.join(' · ');
  }
  const CRAFT_CATS = [['tool', '🪓 Attrezzi e armi'], ['wear', '🧥 Vestiti e accessori'], ['food', '🍖 Cibo e cure'], ['mat', '🧱 Materiali']];
  function craftCat(k) {
    const it = ITEMS[k];
    if (it.use) return 'food';
    if (it.slot && it.slot !== 'arma') return 'wear';
    if (it.tool) return 'tool';
    return 'mat';
  }
  // attrezzi indossati da riparare (stanno addosso, non nello zaino)
  function eqRepair() {
    if (!nearStruct('banco')) return '';
    const list = Object.values(S.eq).filter(k => k && DURABILITY[k] && durOf(k) < maxDur(k));
    if (!list.length) return '';
    return '<h3>Addosso, da riparare</h3>' + list.map(k => `<div class="row small"><span class="ic">${itemArt(k)}</span><div class="mid">${ITEMS[k].name} · ${durOf(k)}/${maxDur(k)} usi</div>` +
      `<button data-repair="${k}">Ripara</button></div>`).join('');
  }
  function dropItem(k) {
    const it = ITEMS[k];
    modal(`<h2>Buttare ${it.icon} ${it.name}?</h2><p>Butti via ${S.inv[k]} pezzi. Non potrai recuperarli.</p>`,
      [['Annulla'], ['Butta', () => { delete S.inv[k]; renderSheet(); }, 'danger']]);
  }
  function moveChest(k, put, quiet) {
    const ch = S.structs.find(x => x.id === chestId);
    if (!ch || dist(ch, S.pos) > STATION_RANGE) return toast('Sei troppo lontano dalla cassa', 'warn');
    const from = put ? S.inv : ch.items, to = put ? ch.items : S.inv;
    const n = Math.min(from[k] || 0, roomFor(to, put ? STRUCTS[ch.type].store : capacity(), k));
    if (n <= 0) { if (!quiet) toast(put ? `${STRUCTS[ch.type].name}: è pieno` : 'Zaino pieno', 'warn'); return; }
    from[k] -= n; if (from[k] <= 0) delete from[k];
    to[k] = (to[k] || 0) + n;
    if (!quiet) { SFX.play('pickup'); renderSheet(); }
  }
  function refreshCraftNeeds() {
    for (const el of document.querySelectorAll('#sheet [data-need]')) el.classList.toggle('ok', nearStruct(el.dataset.need));
  }
  function setupSheet() {
    $('#sheet').addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.tab) openSheet(b.dataset.tab);
      else if (b.classList.contains('chgo')) { closeSheet(); chapterGo(); }
      else if (b.classList.contains('evgo')) { closeSheet(); evGo(); }
      else if (b.dataset.use) useItem(b.dataset.use);
      else if (b.dataset.craft) craft(RECIPES.find(r => r.id === b.dataset.craft));
      else if (b.dataset.build) build(b.dataset.build);
      else if (b.dataset.demo) demolish(+b.dataset.demo);
      else if (b.dataset.drop) dropItem(b.dataset.drop);
      else if (b.dataset.repair) repair(b.dataset.repair);
      else if (b.dataset.equip) equip(b.dataset.equip);
      else if (b.dataset.uneq) unequip(b.dataset.uneq);
      else if (b.dataset.perk) unlockPerk(b.dataset.perk);
      else if (b.dataset.flask) drinkFlask();
      else if (b.dataset.look) openLook();
      else if (b.dataset.dye !== undefined) { const [k, d] = b.dataset.dye.split('|'); dyeItem(k, d); }
      else if (b.dataset.only) { S.opt.onlyCraftable = b.dataset.only === '1'; renderSheet(); }
      else if (b.dataset.petname) askText('Nome del cane', '', S.pet.name, n => { if (n) S.pet.name = n.slice(0, 16); renderSheet(); });
      else if (b.dataset.put) moveChest(b.dataset.put, true);
      else if (b.dataset.take) moveChest(b.dataset.take, false);
      else if (b.dataset.putall) {
        for (const k of Object.keys(S.inv)) if (!ITEMS[k].tool && !ITEMS[k].use) moveChest(k, true, true);
        renderSheet();
      }
      else if (b.classList.contains('close')) closeSheet();
    });
    for (const b of document.querySelectorAll('#bar button[data-open]')) {
      b.addEventListener('click', () => {
        const sh = $('#sheet');
        if (!sh.hidden && sh.dataset.tab === b.dataset.open) closeSheet();
        // la stella porta dritta ai talenti da sbloccare
        else if (b.dataset.open === 'eq' && S.pts > 0 && perksReady().length && sh.hidden) openSheet('skill');
        else openSheet(b.dataset.open);
      });
    }
    $('#act').addEventListener('click', () => { if (actEnt) onEntityTap(actEnt); });
    $('#act2').addEventListener('click', () => { if (fishEnt) startFishing(fishEnt); });
    $('#fishbox button').addEventListener('click', pullFish);
  }

  // ---------- Online ----------
  const others = new Map();   // id -> { marker, data }
  let onlineInit = false, remoteT = 0, giftT = 5, posT = 0;
  function initOnline() {
    if (onlineInit) return;
    onlineInit = true;
    ONLINE.init({
      onLogin: async p => {
        document.body.classList.add('online');
        toast(`☁️ Collegato come ${p.nick}`);
        if (!S) return showCloudOnStart();
        await cloudCheck();
        ONLINE.syncStructs(S.structs).catch(() => {});
        ONLINE.autoSave(() => S);
        remoteT = 0;
      },
      onLogout: () => {
        document.body.classList.remove('online');
        renderOthers([]);
        clearRemote();
        toast('Sei uscito dal gioco online');
      },
      onOthers: list => renderOthers(list),
    });
  }
  async function cloudCheck() {
    try {
      const c = await ONLINE.fetchSave();
      if (!c || !c.data) { await ONLINE.pushSave(S, true); return; }
      const cloudAt = c.data.savedAt || 0, localAt = S.savedAt || 0;
      if (Math.abs(cloudAt - localAt) < 5000) return;
      modal(`<h2>Quale partita vuoi usare?</h2>
        <p>Nel cloud c'è una partita al <b>giorno ${c.day}</b>${cloudAt > localAt ? ' (più recente)' : ''}.
        Su questo telefono sei al <b>giorno ${S.day}</b>${localAt > cloudAt ? ' (più recente)' : ''}.</p>
        <p class="note">Quella che non scegli verrà sostituita.</p>`,
        [['Questo telefono', () => ONLINE.pushSave(S, true)], ['Cloud', () => {
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(c.data)); } catch (e) { /* */ }
          location.reload();
        }, 'primary']]);
    } catch (e) { toast('Salvataggio online non disponibile', 'warn'); }
  }
  async function showCloudOnStart() {
    try {
      const c = await ONLINE.fetchSave();
      if (!c || !c.data) return;
      const b = $('#cloudContinue');
      b.hidden = false;
      b.textContent = `☁️ Continua la partita online · Giorno ${c.day}`;
      b.onclick = () => startGame(c.data, false);
    } catch (e) { /* */ }
  }
  function renderOthers(list) {
    const seen = new Set();
    for (const o of list) {
      seen.add(o.id);
      let r = others.get(o.id);
      if (!r) {
        const m = L.marker([o.lat, o.lng], {
          icon: L.divIcon({ className: 'other', html: `<span>${pArt(o.eq || {}, { look: o.look })}</span><b>${esc(o.nick)}</b>`, iconSize: [50, 50], iconAnchor: [25, 40] }),
          keyboard: false,
        });
        m.on('click', ev => { if (ev.originalEvent) L.DomEvent.stop(ev.originalEvent); openPlayer(o.id); });
        if (map) m.addTo(map);
        r = { marker: m, eqKey: JSON.stringify(o.eq || {}) + JSON.stringify(o.look || {}) };
        others.set(o.id, r);
      } else {
        r.marker.setLatLng([o.lat, o.lng]);
        const k = JSON.stringify(o.eq || {}) + JSON.stringify(o.look || {});
        if (k !== r.eqKey) {
          r.eqKey = k;
          const el = r.marker.getElement();
          if (el) el.querySelector('span').innerHTML = pArt(o.eq || {}, { look: o.look });
        }
      }
      r.data = o;
    }
    for (const [id, r] of others) if (!seen.has(id)) { r.marker.remove(); others.delete(id); }
    $('#onlineCount').textContent = list.length ? `👥 ${list.length}` : '';
  }
  function openPlayer(id) {
    const r = others.get(id);
    if (!r) return;
    const o = r.data;
    const d = Math.round(dist(o, S.pos));
    const ids = Object.keys(S.inv).filter(k => S.inv[k] > 0 && !ITEMS[k].tool);
    modal(`<h2>${esc(o.nick)}</h2><p class="note">Giorno ${o.day} · a ${d} m da te</p>
      ${d > 40 ? '<p>Avvicinati (meno di 40 m) per fargli un regalo.</p>' : ids.length ? `<h3>Fai un regalo</h3>
      <div class="giftform"><select id="giftItem">${ids.map(k => `<option value="${k}">${ITEMS[k].name} (hai ${S.inv[k]})</option>`).join('')}</select>
      <input id="giftQty" type="number" min="1" value="1" inputmode="numeric"></div>` : '<p>Non hai niente da regalare.</p>'}`,
      d <= 40 && ids.length ? [['Chiudi'], ['Regala', () => sendGift(o), 'primary']] : [['Chiudi', null, 'primary']]);
  }
  async function sendGift(o) {
    const k = $('#giftItem').value;
    const n = Math.max(1, Math.min(S.inv[k] || 0, Math.floor(+$('#giftQty').value || 1)));
    if (!ITEMS[k] || !has(k, n)) return;
    pay({ [k]: n });
    try {
      await ONLINE.sendGift(o.id, { [k]: n });
      toast(`🎁 Hai regalato ${n} ${ITEMS[k].icon} a ${o.nick}`);
      SFX.play('craft');
    } catch (e) {
      addItems({ [k]: n });
      toast('Regalo non inviato: riprova', 'warn');
    }
  }
  function clearRemote() {
    for (const e of [...ents.values()]) if (e.remote) { show(e, false); ents.delete(e.id); }
  }
  async function refreshRemote() {
    try {
      const list = await ONLINE.areaStructs(S.pos);
      clearRemote();
      for (const r of list) {
        if (!STRUCTS[r.type]) continue;
        const e = { id: 'r' + r.id, kind: 'struct', type: r.type, lat: r.lat, lng: r.lng, remote: true, nick: r.nick, ref: {} };
        ents.set(e.id, e);
      }
      visTimer = 0;
    } catch (e) { /* riprova più tardi */ }
  }
  async function checkGifts() {
    const list = await ONLINE.claimGifts().catch(() => []);
    for (const g of list) {
      const items = {};
      for (const [k, n] of Object.entries(g.items || {})) if (ITEMS[k] && Number.isInteger(n) && n > 0 && n <= 200) items[k] = n;
      if (!Object.keys(items).length) continue;
      give(items);
      SFX.play('quest');
      toast(`🎁 ${g.from} ti ha regalato ${itemsText(items)}`, 'quest');
    }
  }
  function onlineTick(dt) {
    if (!ONLINE.user) return;
    posT -= dt;
    if (posT <= 0) { posT = 1; ONLINE.updatePos(S.pos, { day: S.day, eq: S.eq, look: S.look }); }
    remoteT -= dt;
    if (remoteT <= 0) { remoteT = 60; refreshRemote(); }
    giftT -= dt;
    if (giftT <= 0) { giftT = 20; checkGifts(); }
    scoreT -= dt;
    if (scoreT <= 0) {
      scoreT = 120;
      ONLINE.pushScore({ best_day: Math.max(S.rec.bestDay || 1, S.day), level: totalLevel(), sieges: S.c.sieges, kills: S.stats.kills }).catch(() => {});
    }
  }
  function openAccount() {
    const box = $('#modal .box');
    if (!ONLINE.configured()) {
      return modal('<h2>Gioco online</h2><p>Il gioco online non è ancora attivo su questo sito. Per ora la partita resta salvata su questo telefono.</p>', [['Ok', null, 'primary']]);
    }
    if (!ONLINE.ready) return modal('<h2>Gioco online</h2><p>Connessione al server non riuscita. Controlla internet e riprova.</p>', [['Ok', null, 'primary']]);
    if (ONLINE.user) {
      return modal(`<h2>☁️ Online</h2><p>Sei collegato come <b>${esc(ONLINE.nick)}</b>. La partita si salva nel cloud ogni 30 secondi: puoi continuarla da un altro telefono.</p>
        <p class="note">Gli altri giocatori vicini compaiono sulla mappa: toccali per fargli un regalo.</p>`,
        [['Esci', () => ONLINE.signOut()], ['Salva ora', async () => { if (S) { save(); toast(await ONLINE.pushSave(S, true) ? 'Salvato nel cloud ☁️' : 'Salvataggio non riuscito', ''); } }], ['Ok', null, 'primary']]);
    }
    box.innerHTML = `<h2>☁️ Gioca online</h2>
      <p class="note">Con un account salvi la partita nel cloud, vedi gli altri giocatori vicini e puoi scambiare regali.</p>
      <label class="field">Email<input id="acEmail" type="email" autocomplete="email"></label>
      <label class="field">Password (almeno 6 caratteri)<input id="acPass" type="password" autocomplete="current-password"></label>
      <label class="field">Nome da giocatore (solo per registrarti)<input id="acNick" type="text" maxlength="20" autocomplete="nickname"></label>
      <p id="acMsg" class="note"></p>
      <div class="btns"><button id="acClose">Chiudi</button><button id="acUp">Registrati</button><button id="acIn" class="primary">Accedi</button></div>`;
    $('#modal').hidden = false;
    const msg = t => { $('#acMsg').textContent = t; };
    const val = id => $(id).value.trim();
    $('#acClose').onclick = () => { $('#modal').hidden = true; };
    $('#acIn').onclick = async () => {
      msg('Accesso in corso…');
      try { await ONLINE.signIn(val('#acEmail'), $('#acPass').value); $('#modal').hidden = true; }
      catch (e) { msg('Accesso non riuscito: controlla email e password.'); }
    };
    $('#acUp').onclick = async () => {
      const nick = val('#acNick');
      if (nick.length < 3) return msg('Scegli un nome da giocatore di almeno 3 lettere.');
      if ($('#acPass').value.length < 6) return msg('La password deve avere almeno 6 caratteri.');
      msg('Registrazione in corso…');
      try {
        const r = await ONLINE.signUp(val('#acEmail'), $('#acPass').value, nick);
        if (r.confirm) msg('Fatto! Ti abbiamo mandato un\'email: apri il link di conferma e poi premi Accedi.');
        else $('#modal').hidden = true;
      } catch (e) { msg('Registrazione non riuscita: ' + (e.message || 'riprova')); }
    };
  }

  // ---------- Stagioni ----------
  function updateSeason() {
    const sn = seasonOf(new Date(), S.pos.lat);
    if (sn !== season && running) toast(`${SEASONS[sn].icon} È arrivata la stagione: ${SEASONS[sn].name}`);
    const changed = season !== sn;
    season = sn;
    document.body.dataset.season = sn;
    if (changed) {
      if (baseLayer) baseLayer.redraw();
      if (wmBase) wmBase.redraw();
      drawRoofs();
      if (map) applyPixel();
    }
  }


  // ---------- Effetti ----------
  function fxMarker(cls, html, life, p = S.pos) {
    const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: cls, html, iconSize: [20, 20], iconAnchor: [10, 4] }), interactive: false, keyboard: false }).addTo(map);
    setTimeout(() => m.remove(), life);
    return m;
  }
  // schegge, foglie e scintille quando colpisci
  const CHIPS = { palma: ['#c29a62', '#7a5233', '#7bb850', '#4a8f3e'], nido: ['#c4a060', '#efe9dc'], cristalli: ['#8fdcf0', '#dff8ff', '#4aa3c8'], forziere: ['#e2b33c', '#8a5230'], albero: ['#c99a62', '#8a5a35', '#5f9a4a', '#3f7a38'], pino: ['#c99a62', '#8a5a35', '#2f5a34', '#477a45'], roccia: ['#aeb2ad', '#868a86', '#5f625f'],
    ferro: ['#d07a3a', '#aeb2ad', '#ffd34d'], miniera: ['#d07a3a', '#868a86', '#ffd34d'], grotta: ['#aeb2ad', '#5f625f'], cespuglio: ['#56904a', '#3c6e34', '#5a63d8'],
    erba: ['#7fb85a', '#5a9140'], erbe: ['#7fb85a', '#f4f1e2'], canne: ['#7d8c46', '#6b4527'], fungo: ['#c8402f', '#efe6d2'], rottami: ['#9aa1a6', '#ffd34d', '#8a5a35'] };
  const TREES = ['albero', 'pino', 'palma'];
  function burst(e, n, big) {
    const cols = CHIPS[e.type] || ['#d9c9a0', '#a98a5e'];
    let h = '';
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = (big ? 26 : 14) + Math.random() * (big ? 26 : 18);
      h += `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(-Math.abs(Math.sin(a)) * r - 6)}px;--c:${cols[Math.floor(Math.random() * cols.length)]};--t:${(0.4 + Math.random() * 0.3).toFixed(2)}s"></i>`;
    }
    fxMarker('chips', h, 800, e);
  }
  function hitFx(e) {
    if (!e.marker) return;
    burst(e, TREES.includes(e.type) || e.type === 'roccia' ? 5 : 3);
    const el = e.marker.getElement();
    if (el) { el.classList.remove('thud'); void el.offsetWidth; el.classList.add('thud'); }
  }
  // la risorsa cade o si sbriciola e quello che raccogli vola nello zaino
  function gatherFx(e, items) {
    if (!e.marker) return;
    const el = e.marker.getElement(), sp = el && el.querySelector('span');
    burst(e, 9, true);
    HAPTIC.buzz(TREES.includes(e.type) ? [12, 60, 35] : 18);
    if (sp && !NODES[e.type].explore) {
      const w = el.offsetWidth, m = L.marker([e.lat, e.lng], { interactive: false, keyboard: false,
        icon: L.divIcon({ className: el.className.replace(/leaflet-\S+|working|thud/g, '') + (TREES.includes(e.type) ? ' felled' : ' plucked'), html: `<span>${sp.innerHTML}</span>`, iconSize: [w, w], iconAnchor: [w / 2, w * 0.94] }) }).addTo(map);
      setTimeout(() => m.remove(), 650);
      if (TREES.includes(e.type)) SFX.play('fall');
    }
    const bag = $('#bar [data-open=inv]');
    if (!bag || !bag.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = map.latLngToContainerPoint([e.lat, e.lng]), to = bag.getBoundingClientRect();
    let i = 0;
    for (const k of Object.keys(items)) for (let n = 0; n < Math.min(3, items[k]) && i < 6; n++, i++) {
      const f = document.createElement('div');
      f.className = 'fly'; f.innerHTML = itemArt(k);
      f.style.left = from.x - 14 + 'px'; f.style.top = from.y - 34 + 'px';
      document.body.appendChild(f);
      const dx = to.left + to.width / 2 - from.x, dy = to.top + 20 - from.y + 34;
      const an = f.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { transform: `translate(${(Math.random() - 0.5) * 50}px,-34px) scale(1.1)`, opacity: 1, offset: 0.3 }, { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 0.9 }],
        { duration: 560 + i * 60, easing: 'ease-in', delay: i * 45, fill: 'both' });
      const last = i === 0;
      an.onfinish = () => { f.remove(); if (last) { bag.classList.remove('bump'); void bag.offsetWidth; bag.classList.add('bump'); } };
      setTimeout(() => f.remove(), 1500);
    }
  }
  function addFoot() {
    const deg = Math.round(90 - facing * 180 / Math.PI);
    feet.push(fxMarker('foot', `<i style="transform:rotate(${deg}deg)"></i>`, 9000));
    while (feet.length > 40) feet.shift().remove();
  }
  function addRipple() { fxMarker('ripple', '<i></i>', 1600); }

  // ---------- Cane ----------
  // il cane avvisa quando i lupi sono ancora lontani e ogni tanto trova qualcosa
  const PET_LOOT = { isola: [{ cocco: 1 }, { perla: 1 }], fitto: [{ fungo: 2 }, { erbe: 1 }, { pelle: 1 }], bosco: [{ fungo: 1 }, { legno: 3 }, { erbe: 1 }], roccia: [{ ferroGrezzo: 1 }, { pietra: 3 }], sabbia: [{ perla: 1 }, { pesce: 1 }],
    palude: [{ erbe: 2 }, { fibra: 4 }], prato: [{ bacche: 3 }, { semeGrano: 1 }, { corda: 1 }], campi: [{ semePatata: 1 }, { grano: 2 }] };
  let petFindT = 150, petBarkT = 0;
  function petFind(pt, dt) {
    if (now() > petBarkT) {
      let w = null, wd = 130;
      for (const x of wolves) { const d = dist(x, S.pos); if (!x.dead && d < wd) { wd = d; w = x; } }
      if (w && (isNight() || w.deep)) {
        petBarkT = now() + 45000;
        SFX.play('woof'); HAPTIC.buzz([20, 60, 20]);
        const v = vecM(S.pos, w);
        toast(`🐕 ${pt.name} ringhia verso ${COMPASS[(Math.round(Math.atan2(v.y, v.x) / (Math.PI / 4)) + 8) % 8]}: lupi a ${Math.round(wd)} m`, 'warn');
      }
    }
    if (!moving || atHome || swimming) return;
    petFindT -= dt;
    if (petFindT > 0) return;
    petFindT = 170 + Math.random() * 150;
    const list = PET_LOOT[terr];
    if (!list) return;
    const loot = list[Math.floor(Math.random() * list.length)], k = Object.keys(loot)[0];
    if (roomFor(S.inv, capacity(), k) < loot[k]) return;
    give(loot);
    SFX.play('woof'); SFX.play('pickup');
    fxMarker('chips', Array.from({ length: 6 }, (_, i) => `<i style="--x:${(i - 3) * 7}px;--y:-18px;--c:#8a6a42;--t:.5s"></i>`).join(''), 700, petE || S.pos);
    toast(`🐕 ${pt.name} ha scavato e trovato: ${itemsText(loot)}`, 'quest');
  }
  const COMPASS = ['est', 'nord-est', 'nord', 'nord-ovest', 'ovest', 'sud-ovest', 'sud', 'sud-est'];
  function updatePet(dt) {
    const pt = S.pet;
    const away = !pt || (pt.down && pt.down > now());
    if (away) { if (petE) { petE.marker.remove(); petE = null; } return; }
    if (pt.down) { pt.down = 0; pt.hp = pt.max; toast(`🐕 ${pt.name} è tornato da te!`); }
    if (!petE) {
      const p = offsetM(S.pos, -3, -1);
      petE = { lat: p.lat, lng: p.lng, cd: 0, warned: 0, marker: L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: 'ent pet has-art', html: `<span>${art('cane')}</span>`, iconSize: [40, 40], iconAnchor: [20, 32] }),
        interactive: false, keyboard: false }).addTo(map) };
    }
    pt.hp = Math.min(pt.max, pt.hp + dt * 0.4);
    petE.cd -= dt;
    petFind(pt, dt);
    let foe = null, fd = 24;
    for (const w of ents.values()) {
      if (w.kind !== 'animal' || w.dead || isGone(w)) continue;
      const ad = ANIMALS[w.type];
      if (!(w.aggro || (ad.hostile && isNight())) || !ad.dmg) continue;
      const d = dist(w, S.pos);
      if (d < fd) { fd = d; foe = w; }
    }
    if (foe && now() - petE.warned > 60000) { petE.warned = now(); toast(`🐕 ${pt.name} abbaia e corre contro ${ANIMALS[foe.type].name.toLowerCase()}!`); }
    const goal = foe || S.pos;
    const d = dist(petE, goal);
    let dir = null;
    if (!foe && d > 40) { const p = offsetM(S.pos, -3, -1); petE.lat = p.lat; petE.lng = p.lng; }
    else if (foe && d < 1.6) {
      if (petE.cd <= 0) {
        petE.cd = 1;
        foe.hp -= 10; foe.aggro = true;
        updateHpBar(foe);
        if (dist(foe, S.pos) < 60) SFX.play('hit');
        if (foe.hp <= 0) killAnimal(foe);
      }
      pt.hp -= ANIMALS[foe.type].dmg * dt * 0.35;
      if (pt.hp <= 0) {
        pt.down = now() + 300000;
        toast(`🐕 ${pt.name} è ferito ed è tornato a casa: lo rivedrai tra 5 minuti`, 'warn');
        return;
      }
    } else if (d > (foe ? 1.2 : 3)) {
      const v = vecM(petE, goal);
      dir = { x: v.x / d, y: v.y / d };
      const step = Math.min(d - (foe ? 1.2 : 2.5), (foe || d > 8 ? 11 : 7.6) * dt);
      if (step > 0) { const p = offsetM(petE, dir.x * step, dir.y * step); petE.lat = p.lat; petE.lng = p.lng; }
    }
    petE.marker.setLatLng([petE.lat, petE.lng]);
    const el = petE.marker.getElement();
    if (el && dir) { el.classList.toggle('flip', dir.x > 0); el.classList.add('run'); }
    else if (el) el.classList.remove('run');
  }

  // ---------- Mercante ----------
  function merchantTick() {
    const h = hour();
    const on = S.day % MERCHANT_EVERY === 0 && !isSiegeDay(S.day) && h >= 9 && h < 18;
    if (on && !merchantE) {
      const p = offsetM(S.home, 7, 2);
      merchantE = { id: 'npc_m', kind: 'struct', type: 'mercante', lat: p.lat, lng: p.lng, ref: { type: 'mercante', npc: true } };
      ents.set(merchantE.id, merchantE);
      visTimer = 0;
      if (S.merchantSeen !== S.day) {
        S.merchantSeen = S.day;
        toast(dist(S.home, S.pos) < 300 ? '🧑‍🌾 Un mercante è arrivato al tuo campo!' : '🧑‍🌾 Un mercante ti aspetta al tuo campo fino alle 18', 'quest');
      }
    } else if (!on && merchantE) {
      show(merchantE, false);
      ents.delete(merchantE.id);
      if (target === merchantE) target = null;
      merchantE = null;
    }
  }
  function todayTrades() {
    const r = rng(hash(S.day, 4242));
    const idx = [...TRADES.keys()].sort(() => r() - 0.5).slice(0, 4);
    return idx.map(i => ({ i, ...TRADES[i] }));
  }
  function openTrade() {
    if (!S.traded || S.traded.day !== S.day) S.traded = { day: S.day, n: {} };
    const box = $('#modal .box');
    const draw = () => {
      box.innerHTML = `<h2>🧑‍🌾 Mercante viaggiatore</h2><p class="note">Ogni offerta vale al massimo 2 volte. Torna fra ${MERCHANT_EVERY} giorni per nuove offerte.</p>` +
        todayTrades().map(t => {
          const left = 2 - (S.traded.n[t.i] || 0);
          const named = o => Object.entries(o).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()} ${ITEMS[k].icon}`).join(', ');
          return `<div class="row trade"><div class="mid"><div class="give">Dai: ${named(t.give)} <small>(hai ${Object.keys(t.give).map(k => S.inv[k] || 0).join('/')})</small></div><div class="get">Ricevi: ${named(t.get)}</div></div>` +
            `<button data-trade="${t.i}" ${left > 0 && canPay(t.give) ? '' : 'disabled'}>${left > 0 ? 'Scambia' : 'Finito'}</button></div>`;
        }).join('') + '<div class="btns"><button class="primary" id="tradeClose">Chiudi</button></div>';
      $('#tradeClose').onclick = () => { $('#modal').hidden = true; };
      for (const b of box.querySelectorAll('[data-trade]')) b.onclick = () => {
        const i = +b.dataset.trade, t = TRADES[i];
        if ((S.traded.n[i] || 0) >= 2 || !canPay(t.give)) return;
        pay(t.give);
        if (!fitsAll(t.get)) { addItems(t.give); return toast('Zaino pieno', 'warn'); }
        give(t.get);
        S.traded.n[i] = (S.traded.n[i] || 0) + 1;
        S.c.trades++;
        SFX.play('craft');
        toast(`Scambio fatto: ${itemsText(t.get)}`);
        draw();
      };
    };
    draw();
    $('#modal').hidden = false;
  }

  // ---------- Mappa del mondo ----------
  function discover(e) {
    if (S.found.some(f => f.id === e.id)) return;
    S.found.push({ id: e.id, t: e.type, n: e.name || '', lat: +e.lat.toFixed(6), lng: +e.lng.toFixed(6) });
    if (S.found.length > 400) S.found.shift();
  }
  function wmIcon(html, cls = '') {
    return L.divIcon({ className: 'wm-ic ' + cls, html: `<span>${html}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
  }
  function drawWorldMap() {
    wmLayer.clearLayers();
    const go = (p, label) => `<b>${label}</b><br><button data-go="${p.lat},${p.lng}">🚶 Vai qui</button>`;
    for (const f of S.found) {
      const d = NODES[f.t];
      if (!d || d.landmark || f.t === 'forziere') continue;
      L.marker([f.lat, f.lng], { icon: wmIcon(d.icon) }).bindPopup(go(f, esc(f.n ? `${d.name} · ${f.n}` : d.name))).addTo(wmLayer);
    }
    for (const st of S.structs) {
      const d = STRUCTS[st.type];
      if (d.wall || d.trap || d.floor || d.bridge || d.home || st.type === 'torcia') continue;
      const bed = st.type === 'tenda' || st.type === 'letto';
      const far = dist(st, S.pos) > 80;
      L.marker([st.lat, st.lng], { icon: wmIcon(d.icon, bed ? 'bed' : 'small') })
        .bindPopup(go(st, d.name) + (bed && far ? ` <button class="travel" data-travel="${st.id}">⚡ Viaggia</button><br><small>${travelCost(st).txt}</small>` : '')).addTo(wmLayer);
    }
    // punti di riferimento della zona: quelli mai visti sono solo una sagoma
    for (const l of GEN.islandsNear(S.pos, 3000)) {
      const been = !!S.isl[l.id], known = been || S.spot[l.id];
      if (!known && l.d > 1200) continue;
      L.marker([l.lat, l.lng], { icon: wmIcon(been ? '🏝️' : '❔', 'isl') })
        .bindPopup(go(l, known ? esc(l.name) : 'Un\'isola sconosciuta') + (canSail() ? '' : '<br><small>🛶 Serve una zattera</small>')).addTo(wmLayer);
    }
    for (const l of landmarksNear(S.pos, 3000)) {
      const seen = S.spot[l.id] || S.found.some(f => f.id === l.id);
      L.marker([l.lat, l.lng], { icon: wmIcon(PIX.sprite('lm_' + l.look, season), 'lm' + (seen ? '' : ' unk')) })
        .bindPopup(go(l, seen ? esc(l.name) : 'Qualcosa svetta all\'orizzonte…')).addTo(wmLayer);
    }
    if (S.ch) {
      const lit = S.ch.stage >= CHAPTER.length, far = dist(S.ch, S.pos) > 80;
      L.marker([S.ch.lat, S.ch.lng], { icon: wmIcon(PIX.sprite(lit ? 'lm_faroAcceso' : 'lm_faro'), 'lm ch') })
        .bindPopup(go(S.ch, lit ? 'Il tuo faro' : 'Il vecchio faro') + (lit && far ? ` <button class="travel" data-travel="faro">⚡ Viaggia</button><br><small>${travelCost(S.ch).txt}</small>` : '')).addTo(wmLayer);
      if (S.ch.stage === 2) L.marker([S.ch.cave.lat, S.ch.cave.lng], { icon: wmIcon('🕳️') }).bindPopup(go(S.ch.cave, 'La grotta della lente')).addTo(wmLayer);
    }
    S.pins.forEach((pn, i) => {
      L.marker([pn.lat, pn.lng], { icon: wmIcon('📍', 'pin') }).bindPopup(go(pn, esc(pn.name)) + ` <button class="ghost" data-delpin="${i}">Elimina</button>`).addTo(wmLayer);
    });
    L.marker([S.home.lat, S.home.lng], { icon: wmIcon('🏠') }).bindPopup(go(S.home, 'Casa')).addTo(wmLayer);
    L.marker([S.pos.lat, S.pos.lng], { icon: wmIcon('', 'me'), interactive: false }).addTo(wmLayer);
    $('#wmInfo').textContent = `🔎 ${S.found.length} luoghi · 🥾 ${(S.c.walked / 1000).toFixed(1)} km · tocca la mappa per un segnaposto`;
  }
  function openWorldMap() {
    $('#worldmap').hidden = false;
    if (!wmap) {
      wmap = L.map('wm', { zoomControl: true, attributionControl: true, minZoom: 3, maxZoom: 18 }).setView([S.pos.lat, S.pos.lng], 15);
      wmBase = GEN.layer({ season: () => season, decor: false }).addTo(wmap);
      wmap.attributionControl.setPrefix(false);
      wmLayer = L.layerGroup().addTo(wmap);
      wmap.on('click', ev => {
        askText('📍 Nuovo segnaposto', '', 'Il mio posto', name => {
          S.pins.push({ name: name || 'Segnaposto', lat: +ev.latlng.lat.toFixed(6), lng: +ev.latlng.lng.toFixed(6) });
          if (S.pins.length > 50) S.pins.shift();
          drawWorldMap();
        });
      });
    } else {
      wmap.invalidateSize();
      wmap.setView([S.pos.lat, S.pos.lng], wmap.getZoom());
    }
    drawWorldMap();
  }
  function onWorldMapClick(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close')) $('#worldmap').hidden = true;
    else if (b.dataset.go) {
      if (S.gps) return toast('In modalità GPS ci devi andare a piedi davvero!');
      const [lat, lng] = b.dataset.go.split(',').map(Number);
      $('#worldmap').hidden = true;
      cancelGather(); target = null;
      moveTo = { lat, lng }; setDest(moveTo);
      toast(`In cammino: ${Math.round(dist(S.pos, moveTo))} m`);
    } else if (b.dataset.travel) {
      fastTravel(b.dataset.travel === 'faro' ? 'faro' : +b.dataset.travel);
    } else if (b.dataset.diary) {
      openDiary();
    } else if (b.dataset.delpin) {
      S.pins.splice(+b.dataset.delpin, 1);
      wmap.closePopup();
      drawWorldMap();
    }
  }

  // ---- viaggio rapido tra tende e letti ----
  function travelCost(st) {
    const km = dist(S.pos, st) / 1000;
    const food = Math.round(Math.min(45, 3 + km * 4)), water = Math.round(Math.min(55, 4 + km * 5));
    return { food, water, txt: `${km.toFixed(1)} km · 🍖 -${food} · 💧 -${water}` };
  }
  function fastTravel(id) {
    const st = id === 'faro' ? { ...S.ch, type: 'lm_faroAcceso' } : S.structs.find(x => x.id === id);
    if (!st) return;
    if (S.gps) return toast('In modalità GPS devi camminare davvero!', 'warn');
    if (siegeNow()) return toast('Durante un assedio non puoi lasciare il campo!', 'warn');
    const c = travelCost(st);
    if (S.food <= c.food + 5 || S.water <= c.water + 5) return toast('Hai troppa fame o sete per un viaggio così lungo', 'warn');
    S.food -= c.food; S.water -= c.water;
    S.pos = { lat: st.lat, lng: st.lng };
    $('#worldmap').hidden = true;
    map.setView([S.pos.lat, S.pos.lng], map.getZoom(), { animate: false });
    clearWolves(); cancelGather(); lastChunkPos = null; target = null; moveTo = null; setDest(null);
    if (petE) { petE.lat = S.pos.lat; petE.lng = S.pos.lng; }
    fadeScreen();
    SFX.play('quest');
    toast(`⚡ Sei arrivato: ${STRUCTS[st.type].name}`);
  }

  // ---- diario dell'esploratore ----
  function diaryName(k) {
    const d = ANIMALS[k] || NODES[k] || (k.startsWith('ev_') && EVENTS[k.slice(3)]) || (CROPS[k] && { name: CROPS[k].name, icon: CROPS[k].icon }) || ITEMS[k];
    return d ? { name: d.name, icon: d.icon } : { name: k, icon: '❔' };
  }
  function diaryAdd(k) {
    if (!S || S.diary[k]) return;
    const sec = DIARY.find(x => x.keys.includes(k));
    if (!sec) return;
    S.diary[k] = Math.floor(now() / 1000);
    const n = diaryName(k);
    toast(`📖 Nuova voce nel diario: ${n.icon} ${n.name}`);
    if (!S.dRew.includes(sec.id) && sec.keys.every(x => S.diary[x])) {
      S.dRew.push(sec.id);
      give(sec.reward);
      addXp('vita', 25);
      SFX.play('quest');
      setTimeout(() => toast(`📖 ${sec.icon} ${sec.name} completato! Premio: ${itemsText(sec.reward)}`, 'quest'), 600);
    }
  }
  function openDiary() {
    const tot = DIARY.reduce((a, x) => a + x.keys.length, 0), got = DIARY.reduce((a, x) => a + x.keys.filter(k => S.diary[k]).length, 0);
    modal(`<h2>📖 Diario dell'esploratore</h2><p class="note">${got}/${tot} scoperte. Avvicinati agli animali, raccogli, esplora e cucina per riempirlo. Ogni sezione completa dà un premio.</p>` +
      DIARY.map(sec => {
        const n = sec.keys.filter(k => S.diary[k]).length;
        return `<h3>${sec.icon} ${sec.name} <small>${n}/${sec.keys.length}${S.dRew.includes(sec.id) ? ' ✅' : ` · premio ${itemsText(sec.reward)}`}</small></h3><div class="diary">` +
          sec.keys.map(k => S.diary[k] ? `<span class="on" title="${esc(diaryName(k).name)}">${diaryName(k).icon}<small>${esc(diaryName(k).name)}</small></span>` : '<span>❔<small>???</small></span>').join('') + '</div>';
      }).join(''), [['Chiudi', null, 'primary']]);
  }

  // ---------- Tutorial ----------
  function tutorialTick() {
    const box = $('#tut'), arrow = $('#tutArrow');
    document.body.dataset.hint = '';
    if (S.tut >= TUTORIAL.length) { box.hidden = true; arrow.hidden = true; return; }
    const st = TUTORIAL[S.tut];
    if (st.hint && $('#sheet').hidden && !placing && (!st.ready || st.ready(S))) document.body.dataset.hint = st.hint;
    if (st.done(S.c, S)) {
      S.tut++;
      addXp('vita', 3);
      SFX.play('quest'); HAPTIC.buzz(30);
      if (S.tut >= TUTORIAL.length) { toast('🎉 Tutorial completato! Ora segui le missioni 📜', 'quest'); return; }
      toast('✅ Fatto!', 'quest');
      return tutorialTick();
    }
    box.hidden = false;
    $('#tutText').textContent = typeof st.t === 'function' ? st.t(S) : st.t;
    box.style.setProperty('--p', `${Math.round(100 * S.tut / TUTORIAL.length)}%`);
    // freccia verso la cosa da cercare
    let best = null, bd = 400;
    if (st.find) {
      for (const e of ents.values()) {
        if (e.kind !== 'node' || isGone(e)) continue;
        const ok = st.find === 'acqua' ? NODES[e.type].water : st.find === 'albero' ? (e.type === 'albero' || e.type === 'pino') : e.type === st.find;
        if (!ok) continue;
        const d = dist(e, S.pos);
        if (d < bd) { bd = d; best = e; }
      }
    }
    if (!best || bd < 7) { arrow.hidden = true; return; }
    const v = vecM(S.pos, best);
    const a = Math.atan2(-v.y, v.x);
    arrow.hidden = false;
    arrow.style.transform = `translate(${Math.cos(a) * 62}px, ${Math.sin(a) * 62}px) rotate(${a}rad)`;
    arrow.dataset.d = Math.round(bd) + ' m';
  }

  // ---------- Menu ----------
  function openMenu() {
    modal(`<h2>Menu</h2>
      <label class="switch"><input type="checkbox" id="gpsToggle" ${S.gps ? 'checked' : ''}> <span>Modalità GPS: ti muovi camminando davvero</span></label>
      <label class="switch"><input type="checkbox" id="wxToggle" ${S.opt.realWeather ? 'checked' : ''}> <span>Meteo reale della tua zona</span></label>
      <label class="switch"><input type="checkbox" id="bigToggle" ${S.opt.big ? 'checked' : ''}> <span>Pulsanti grandi</span></label>
      <label class="switch"><input type="checkbox" id="leftToggle" ${S.opt.left ? 'checked' : ''}> <span>Mancini: joystick a destra, pulsanti a sinistra</span></label>
      <label class="switch"><input type="checkbox" id="sndToggle" ${S.opt.sound ? 'checked' : ''}> <span>Suoni</span></label>
      <label class="switch"><input type="checkbox" id="vibToggle" ${S.opt.vib ? 'checked' : ''}> <span>Vibrazione (solo telefoni Android)</span></label>
      <p class="note">Giorno ${S.day} · Strutture costruite: ${S.structs.length} · <b>Versione ${GAME_VERSION} beta</b></p>
      <p class="note">Il mondo è generato dal gioco: uguale per tutti, infinito, anche senza rete.</p>`,
      [['Riprendi', null, 'primary'], ['📖 Diario', openDiary], ['☁️ Online', openAccount], ['🏆 Record', showRecords], ['🆕 Novità', showNews], ['Guida', showGuide], ['Torna a casa', goHome], ['Nuova partita', confirmReset, 'danger']]);
    $('#gpsToggle').onchange = ev => setGps(ev.target.checked);
    $('#wxToggle').onchange = ev => { S.opt.realWeather = ev.target.checked; updateWeather(true); };
    $('#bigToggle').onchange = ev => { S.opt.big = ev.target.checked; applyUiOpts(); };
    $('#leftToggle').onchange = ev => { S.opt.left = ev.target.checked; applyUiOpts(); };
    $('#sndToggle').onchange = ev => { S.opt.sound = SFX.on = ev.target.checked; };
    $('#vibToggle').onchange = ev => { S.opt.vib = HAPTIC.on = ev.target.checked; if (HAPTIC.on) HAPTIC.buzz(40); };
  }
  function showNews() {
    modal(`<h2>Versione ${GAME_VERSION} beta</h2>` +
      CHANGELOG.slice(0, 3).map(c => `<h3>${c.v} · ${c.t}</h3><ul class="howto">${c.items.map(i => `<li>${i}</li>`).join('')}</ul>`).join('') +
      `<h3>Verso la versione 1.0</h3><ul class="road">${ROADMAP.map(([i, t]) => `<li><span>${i}</span>${t}</li>`).join('')}</ul>
      <p class="note">✅ fatto · 🧪 in prova · ⏳ da fare. Finché siamo in beta i salvataggi potrebbero cambiare.</p>`,
      [['Ok', null, 'primary']]);
  }
  function showRecords() {
    const km = (S.c.walked / 1000).toFixed(1);
    const row = (i, t, v) => `<div class="rec"><span>${i}</span><b>${t}</b><em>${v}</em></div>`;
    modal(`<h2>🏆 I tuoi record</h2>
      ${row('📅', 'Giorni sopravvissuti', Math.max(S.rec.bestDay || 1, S.day))}
      ${row('⭐', 'Livello totale abilità', totalLevel())}
      ${row('🐺', 'Assedi superati', S.c.sieges)}
      ${row('⚔️', 'Animali abbattuti', S.stats.kills)}
      ${row('🥾', 'Km percorsi', km)}
      ${row('🔎', 'Luoghi scoperti', S.found.length)}
      ${row('📜', 'Missioni completate', `${S.q.done.length}/${QUESTS.length}`)}
      <h3>🌍 Classifica online</h3><div id="board"><p class="note">${ONLINE.ready ? 'Carico…' : 'Disponibile quando il gioco online è attivo.'}</p></div>`,
      [['Ok', null, 'primary']]);
    if (!ONLINE.ready) return;
    ONLINE.topScores().then(list => {
      const b = $('#board');
      if (!b) return;
      b.innerHTML = list.length ? '<ol class="board">' + list.map(r => `<li class="${ONLINE.user && r.user_id === ONLINE.user.id ? 'me' : ''}"><b>${esc(r.nickname)}</b><span>📅 ${r.best_day} · ⭐ ${r.level} · 🐺 ${r.sieges}</span></li>`).join('') + '</ol>'
        : '<p class="note">Ancora nessuno in classifica: gioca online per entrarci!</p>';
    }).catch(() => { const b = $('#board'); if (b) b.innerHTML = '<p class="note">Classifica non disponibile.</p>'; });
  }
  // ---------- Personalizzazione ----------
  const LOOK_ROWS = [['skin', 'Carnagione', 'color'], ['hair', 'Capelli', 'text'], ['hairC', 'Colore capelli', 'color'], ['beard', 'Barba', 'text'],
    ['eyes', 'Occhi', 'color'], ['shirt', 'Maglia', 'color'], ['pants', 'Pantaloni', 'color']];
  function openLook(after) {
    const look = { ...S.look };
    let name = S.name;
    const box = $('#modal .box');
    const draw = () => {
      box.innerHTML = `<h2>✏️ Il tuo personaggio</h2>
        <div class="lookprev">${pArt({}, { look })}</div>
        <label class="field">Nome<input id="lookName" type="text" maxlength="20" placeholder="Senza nome" value="${esc(name)}"></label>` +
        LOOK_ROWS.map(([k, label, kind]) => `<div class="lookrow"><small>${label}</small><div>` +
          LOOK[k].map((v, i) => kind === 'color'
            ? `<button class="sw ${look[k] === i ? 'on' : ''}" data-k="${k}" data-i="${i}" style="background:${v}" aria-label="${label} ${i + 1}"></button>`
            : `<button class="opt ${look[k] === i ? 'on' : ''}" data-k="${k}" data-i="${i}">${v}</button>`).join('') + '</div></div>').join('') +
        `<div class="btns"><button id="lookRnd">🎲 A caso</button><button id="lookNo">Annulla</button><button id="lookOk" class="primary">Salva</button></div>`;
      $('#lookName').oninput = ev => { name = ev.target.value; };
      for (const b of box.querySelectorAll('[data-k]')) b.onclick = () => { look[b.dataset.k] = +b.dataset.i; draw(); };
      $('#lookRnd').onclick = () => { for (const k in LOOK) look[k] = Math.floor(Math.random() * LOOK[k].length); draw(); };
      $('#lookNo').onclick = () => { $('#modal').hidden = true; if (after) after(); };
      $('#lookOk').onclick = () => {
        S.look = cleanLook(look);
        S.name = name.trim().slice(0, 20);
        $('#modal').hidden = true;
        refreshPlayer(true);
        renderSheet();
        save();
        SFX.play('craft');
        if (after) after();
      };
    };
    draw();
    $('#modal').hidden = false;
    box.scrollTop = 0;
  }
  // finestra con una casella di testo
  function askText(title, text, value, cb) {
    const box = $('#modal .box');
    box.innerHTML = `<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}<label class="field"><input id="askIn" type="text" maxlength="24" value="${esc(value || '')}"></label>
      <div class="btns"><button id="askNo">Annulla</button><button id="askOk" class="primary">Ok</button></div>`;
    $('#modal').hidden = false;
    $('#askNo').onclick = () => { $('#modal').hidden = true; };
    $('#askOk').onclick = () => { const v = $('#askIn').value.trim(); $('#modal').hidden = true; cb(v); };
  }
  function showGuide() {
    modal(`<h2>Guida</h2>
      <ul class="howto">
        <li><b>Muoversi:</b> tocca la mappa o usa la levetta. Il pulsante arancione fa l'azione più vicina.</li>
        <li><b>Zaino:</b> ha spazi limitati. Costruisci una cassa 📦 e crea zaini più grandi.</li>
        <li><b>Attrezzi:</b> si consumano. Riparali al banco da lavoro 🛠️.</li>
        <li><b>Terreni:</b> nelle colline rocciose trovi ferro e miniere ⛏️, nel bosco fitto 🌲 tanto legno e funghi ma anche lupi di giorno, nella palude 🐸 canne ed erbe.</li>
        <li><b>Orientarsi:</b> sul bordo dello schermo vedi la direzione di casa 🏠, del capitolo 📖 e del punto di riferimento più vicino. Toccali per andarci.</li>
        <li><b>Ponti:</b> con il legno costruisci una passerella 🌉 sull'acqua, un pezzo alla volta.</li>
        <li><b>Casa:</b> letto, camino, tavolo, dispensa, tappeto e finestra la rendono accogliente: chi ci dorme impara più in fretta il giorno dopo.</li>
        <li><b>Meteo:</b> è quello reale. La pioggia spegne i fuochi scoperti (usa la tettoia 🛖), il freddo richiede un mantello 🧥. Tocca l'orologio per i dettagli.</li>
        <li><b>Animali:</b> caccia cervi 🦌 e cinghiali 🐗, cattura galline 🐔 con la corda per il pollaio, pesca 🎣 nei fiumi e laghi. Attento agli orsi 🐻.</li>
        <li><b>Assedi:</b> ogni 7 notti arriva un branco che non teme il fuoco. Difenditi con muri 🪵🧱 e trappole 🪤.</li>
        <li><b>Equipaggiamento:</b> nella scheda Addosso scegli arma, vestiti, zaino e accessori: si vedono sul personaggio.</li>
        <li><b>Abilità:</b> tutto quello che fai ti dà esperienza. A ogni livello ottieni un punto per sbloccare un talento.</li>
        <li><b>Stagioni:</b> sono quelle vere. In inverno ci sono meno bacche, in estate più sete, in primavera tutto ricresce prima.</li>
        <li><b>Mappa 🗺️:</b> vedi i luoghi scoperti e metti segnaposto. Tocca un segnaposto e premi "Vai qui".</li>
        <li><b>Cane 🐕:</b> se trovi un cane randagio, dagli della carne: ti seguirà e attaccherà i lupi.</li>
        <li><b>Mercante 🧑‍🌾:</b> ogni 3 giorni, dalle 9 alle 18, passa dal tuo campo per fare scambi.</li>
        <li><b>Isole:</b> al largo di laghi e mari ci sono isole 🏝️ con palme, nidi, cristalli e un forziere ciascuna. A nuoto non ci arrivi: crea la zattera 🛶 (20 legno e 4 corde), poi cammina verso l'acqua. Al largo trovi anche i relitti ⚓.</li>
        <li><b>Piano di sopra:</b> in una casa chiusa di almeno 2 quadrati costruisci la scala 🪜. Di sopra metti altri mobili, casse e il cannocchiale 🔭, che scopre isole e luoghi lontani.</li>
        <li><b>Terreno:</b> nei boschi e sulla sabbia vai più piano, sulle strade più veloce, in salita fai fatica. In acqua nuoti (stancante!) o navighi con la zattera 🛶. I lupi non nuotano.</li>
      </ul>`, [['Ok', null, 'primary']]);
  }
  function goHome() {
    if (S.gps) return toast('In modalità GPS devi camminare fino a casa!');
    modal('<h2>Tornare a casa?</h2><p>Torni alla tua tenda (o al punto di partenza) ma consumi cibo e acqua per il viaggio.</p>',
      [['Annulla'], ['Vai', () => {
        const d = dist(S.pos, S.home);
        S.food = Math.max(0, S.food - Math.min(40, d / 100));
        S.water = Math.max(0, S.water - Math.min(50, d / 80));
        S.pos = { ...S.home };
        map.setView([S.pos.lat, S.pos.lng], map.getZoom(), { animate: false });
        clearWolves(); lastChunkPos = null; target = null; moveTo = null; setDest(null);
        fadeScreen();
      }, 'primary']]);
  }
  function confirmReset() {
    modal('<h2>Nuova partita?</h2><p>Perderai tutti i progressi salvati su questo telefono.</p>',
      [['Annulla'], ['Ricomincia', () => {
        try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* */ }
        location.reload();
      }, 'danger']]);
  }
  function setGps(on) {
    if (on && !navigator.geolocation) { toast('GPS non disponibile', 'warn'); return; }
    S.gps = on;
    if (gpsWatch !== null) { navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; }
    document.body.classList.toggle('gps', on);
    if (!on) { toast('Modalità GPS disattivata'); return; }
    target = null; moveTo = null; setDest(null);
    toast('Cerco la tua posizione…');
    gpsWatch = navigator.geolocation.watchPosition(p => {
      const np = { lat: p.coords.latitude, lng: p.coords.longitude };
      if (dist(np, S.pos) > 2000) {
        S.pos = np; S.home = { ...np };
        map.setView([np.lat, np.lng], map.getZoom(), { animate: false });
        clearWolves(); lastChunkPos = null;
      } else {
        const v = vecM(S.pos, np);
        if (Math.hypot(v.x, v.y) > 0.5) facing = Math.atan2(v.y, v.x);
        S.pos = np;
      }
    }, err => {
      toast('Posizione non disponibile: modalità GPS disattivata', 'warn');
      S.gps = false; document.body.classList.remove('gps');
      if (gpsWatch !== null) navigator.geolocation.clearWatch(gpsWatch);
      gpsWatch = null;
    }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
  }

  // ---------- Avvio ----------
  function initMap(pos) {
    map = L.map('map', {
      zoomControl: false, dragging: false, doubleClickZoom: false, boxZoom: false, keyboard: false,
      touchZoom: 'center', scrollWheelZoom: 'center', minZoom: 15, maxZoom: 19, zoomSnap: 0.5,
      attributionControl: true, tap: false,
    }).setView([pos.lat, pos.lng], 18);
    setBaseLayer();
    map.attributionControl.setPrefix(false);
    map.on('click', onMapTap);
    playerEl = $('#player');
    refreshPlayer(true);
  }
  // ---- fondo mappa: il mondo generato, disegnato in pixel art ----
  let baseLayer = null;
  function setBaseLayer() {
    if (baseLayer) baseLayer.remove();
    baseLayer = GEN.layer({ season: () => season }).addTo(map);
    if (!buildLayer) addBuildLayer();
  }

  function applyUiOpts() {
    document.body.classList.toggle('big', !!S.opt.big);
    document.body.classList.toggle('lefty', !!S.opt.left);
  }
  function startGame(state, isNew) {
    S = migrate(state);
    // partite nate sulla vecchia mappa reale: la terra sotto le costruzioni resta terra
    if (!S.landKeep) {
      GEN.setKeep([]);
      const pts = [];
      for (const st of S.structs) if (TERRAIN.at(st) === 'acqua' || TERRAIN.at(st) === 'sabbia') if (!pts.some(q => dist(q, st) < 25)) pts.push({ lat: st.lat, lng: st.lng });
      if (!isNew && S.home && TERRAIN.isWater(S.home) && !pts.some(q => dist(q, S.home) < 25)) pts.push({ lat: S.home.lat, lng: S.home.lng });
      // e una lingua di terra fino alla riva più vicina, per non restare su un'isola
      for (const q of pts.slice()) {
        const l = GEN.findLand(q), n = Math.ceil(dist(q, l) / 10);
        for (let i = 1; i < n; i++) pts.push({ lat: q.lat + (l.lat - q.lat) * i / n, lng: q.lng + (l.lng - q.lng) * i / n, r: 16 });
      }
      S.landKeep = pts;
    }
    GEN.setKeep(S.landKeep);
    if (baseLayer) baseLayer.redraw();
    // il mondo è cambiato: se la partita era su quello che ora è un lago, torni a riva
    if (TERRAIN.isWater(S.pos) && !owns('zattera') && !owns('barca')) { S.pos = GEN.findLand(S.pos); if (TERRAIN.isWater(S.home)) S.home = { ...S.pos }; }
    gridDirty();
    applyUiOpts();
    document.body.classList.toggle('pixel', pixelOn());
    if (pixelOn()) PIX.bake().then(() => { if (S && pixelOn()) applyPixel(); });
    SFX.on = S.opt.sound;
    HAPTIC.on = S.opt.vib;
    $('#start').hidden = true;
    document.body.classList.add('playing');
    initMap(S.pos);
    loadStructs();
    updateChunks();
    updateVisibility();
    updateHud();
    if (S.gps) setGps(true);
    if (S.w) setWeather(S.w);
    updateWeather(true);
    for (const r of others.values()) r.marker.addTo(map);
    if (ONLINE.user) {
      ONLINE.autoSave(() => S);
      cloudCheck();
      ONLINE.syncStructs(S.structs).catch(() => {});
    }
    if (S.pts) $('#bar').classList.add('pts');
    updateSeason();
    resume();
    if (isNew) openLook();
    else if (S.seenVer !== GAME_VERSION) {
      S.seenVer = GAME_VERSION;
      showNews();
    }
  }
  function showIntro() {
    {
      modal(`<h2>Sopravvivi</h2>
        <ul class="howto">
          <li>Tocca la mappa o usa la levetta per camminare.</li>
          <li>Tocca alberi 🌳, rocce 🪨 ed erba 🌿 per raccogliere.</li>
          <li>Bevi alle sorgenti 💧 sulle rive e alle fontanelle ⛲, mangia bacche 🫐.</li>
          <li>Prima di notte costruisci un falò 🔥: i lupi 🐺 temono il fuoco.</li>
          <li>Segui le missioni 📜 in alto.</li>
        </ul>
        <p class="note">Altri consigli nella guida del menu ☰.</p>`, [['Inizia', null, 'primary']]);
    }
  }

  function showStart() {
    const saved = loadSave();
    const cont = $('#continue');
    if (saved) { cont.hidden = false; cont.textContent = `Continua · Giorno ${saved.day}`; cont.onclick = () => startGame(saved, false); }
    $('#cities').innerHTML = CITIES.map((c, i) => `<button data-city="${i}">${c[0]}</button>`).join('');
    $('#cities').onclick = ev => {
      const b = ev.target.closest('button[data-city]');
      if (!b) return;
      const c = CITIES[+b.dataset.city];
      newGame({ lat: c[1], lng: c[2] });
    };
    $('#useGps').onclick = () => {
      if (!navigator.geolocation) return toast('Il tuo browser non fornisce la posizione', 'warn');
      const btn = $('#useGps');
      btn.disabled = true; btn.textContent = 'Cerco la posizione…';
      navigator.geolocation.getCurrentPosition(p => {
        newGame({ lat: p.coords.latitude, lng: p.coords.longitude });
      }, () => {
        btn.disabled = false; btn.textContent = '📍 Usa la mia posizione';
        toast('Posizione non disponibile: scegli una città', 'warn');
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    };
  }
  function newGame(pos) {
    const go = () => startGame(newState(GEN.findSpawn(pos)), true);
    if (loadSave()) {
      modal('<h2>Nuova partita?</h2><p>C\'è già una partita salvata su questo telefono: verrà sovrascritta.</p>',
        [['Annulla'], ['Ricomincia', go, 'danger']]);
    } else go();
  }

  function boot() {
    $('#player span').innerHTML = pArt({});
    setHudIcons();
    setupJoystick();
    setupKeys();
    setupSheet();
    addEventListener('pointerdown', () => SFX.unlock(), { passive: true });
    addEventListener('keydown', () => SFX.unlock());
    $('#quest').onclick = () => openSheet('quest');
    $('#evchip').onclick = evGo;
    $('#cmp').onclick = ev => { const b = ev.target.closest('[data-ll]'); if (b && running) walkTo(...b.dataset.ll.split(',').map(Number)); };
    $('#clock').onclick = () => running && weatherInfo();
    $('#menuBtn').onclick = () => running && openMenu();
    $('#mapBtn').onclick = () => running && openWorldMap();
    $('#st-water').onclick = () => running && drinkFlask();
    $('#placeOk').onclick = confirmPlace;
    $('#placeNo').onclick = () => { cancelPlace(); $('#placeNo').textContent = 'Annulla'; };
    $('#worldmap').addEventListener('click', onWorldMapClick);
    addEventListener('offline', () => running && toast('📴 Sei offline: il gioco continua, i salvataggi restano sul telefono', 'warn'));
    addEventListener('online', () => running && toast('📶 Di nuovo online'));
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('shg-osm3-')) localStorage.removeItem(k); } catch (e) { /* */ }
    $('#tutSkip').onclick = () => { S.tut = TUTORIAL.length; $('#tut').hidden = true; $('#tutArrow').hidden = true; toast('Tutorial saltato: segui le missioni 📜'); };
    $('.beta').textContent = `Beta ${GAME_VERSION} · senza account la partita resta su questo dispositivo`;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { save(); running = false; if (ONLINE.user && S) ONLINE.pushSave(S).catch(() => {}); }
      else if (S && S.hp > 0) resume();
    });
    addEventListener('pagehide', save);
    showStart();
    initOnline();
    $('#startOnline').onclick = openAccount;
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  boot();

  // per i test
  window.__shg = { useStairs, setFloor, lookFar, wallBlock, stairsOf, placeProblem, get swimM() { return swimM; }, get sailing() { return sailing; }, roofs, onBridge, gatherFx, build, get chapter() { return S.ch; }, get outZoom() { return outZoom; }, get map() { return map; }, gridDirty, checkDaily, evNew, evSync, evLive, get evE() { return evE; }, dailyNew, spoilTick, getSick, diaryAdd, openDiary, fastTravel, useItem, updateVisibility, set rel(v) { rel = v; }, get rel() { return rel; }, spawnWolf, grid, houseAt, get atHome() { return atHome; }, get base() { return baseLayer; }, get placing() { return placing; }, confirmPlace, openTrade, openWorldMap, updateSeason, get season() { return season; }, set season(v) { season = v; }, get pet() { return petE; }, totalLevel, others, get S() { return S; }, siegeNow, ents, wolves, openSheet, capacity, slotsUsed, get fish() { return fish; },
    get terr() { return terr; }, get rel() { return rel; }, get swimming() { return swimming; }, weaponDmg, addXp, equip };
})();
