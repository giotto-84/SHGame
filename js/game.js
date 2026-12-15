// SHGame — motore di gioco (beta single player)
'use strict';
(() => {
  const SAVE_KEY = 'shg-save-v1';
  const VIEW_RANGE = 420;   // metri entro cui mostrare le entità
  const GPS_RANGE = 25;     // in modalità GPS si interagisce da più lontano
  const SPEED = 5;          // m/s
  const $ = s => document.querySelector(s);
  const now = () => Date.now();

  let S = null;             // stato salvato
  let map, playerEl;
  const ents = new Map();   // id -> entità caricate
  const chunks = new Map(); // chiave -> [id]
  const wolves = [];
  let target = null, moveTo = null, gather = null, attackCd = 0;
  let destMarker = null, gpsWatch = null;
  let lastChunkPos = null, osmBusy = false;
  const osmPending = new Set(), osmRetryAt = new Map();
  let running = false, lastT = 0, uiTimer = 0, visTimer = 0, wolfTimer = 0, saveTimer = 0;
  let facing = 0, moving = false, nightLight = 0;
  const keys = new Set();
  const joy = { id: null, x: 0, y: 0 };

  // ---------- Stato ----------
  function newState(pos) {
    return {
      v: 1, pos: { ...pos }, home: { ...pos },
      hp: 100, food: 100, water: 100, energy: 100,
      inv: {}, time: 0.08, day: 1, structs: [], dep: {}, gps: false, nextId: 1,
      stats: { kills: 0, crafted: 0, built: 0 },
    };
  }
  function save() {
    if (!S) return;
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
  const has = (it, n = 1) => (S.inv[it] || 0) >= n;
  function addItems(items, mult = 1) {
    for (const k in items) S.inv[k] = (S.inv[k] || 0) + items[k] * mult;
  }
  function canPay(cost) { return Object.keys(cost).every(k => has(k, cost[k])); }
  function pay(cost) { for (const k in cost) { S.inv[k] -= cost[k]; if (S.inv[k] <= 0) delete S.inv[k]; } }
  function itemsText(items) {
    return Object.entries(items).map(([k, n]) => `${n} ${ITEMS[k].icon}`).join('  ');
  }
  function defOf(e) {
    return e.kind === 'node' ? NODES[e.type] : e.kind === 'animal' ? ANIMALS[e.type] : STRUCTS[e.type];
  }
  function nearStruct(type, p = S.pos, r = STATION_RANGE) {
    return S.structs.some(s => s.type === type && dist(s, p) <= r);
  }
  function nearLight(p, extra = 0) {
    return S.structs.some(s => (s.type === 'falo' && dist(s, p) <= 28 + extra) ||
      (s.type === 'torcia' && dist(s, p) <= 12 + extra));
  }
  function weaponDmg() {
    if (has('spadaFerro')) return 35;
    if (has('lancia')) return 18;
    return 6;
  }
  function isGone(e) {
    if (e.kind === 'struct') return false;
    if (e.dead) return true;
    const t = S.dep[e.id];
    return !!(t && t > now());
  }

  // ---------- Messaggi ----------
  function toast(msg, cls = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + cls;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), 2400);
    setTimeout(() => el.remove(), 2900);
    while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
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
  function makeMarker(e) {
    const d = defOf(e);
    const cls = `ent k-${e.kind} t-${e.type}${d.cls ? ' ' + d.cls : ''}`;
    const m = L.marker([e.lat, e.lng], {
      icon: L.divIcon({ className: cls, html: `<span>${d.icon}</span><i class="hp"><b></b></i>`, iconSize: [40, 40], iconAnchor: [20, 20] }),
      keyboard: false, riseOnHover: false,
    });
    m.on('click', ev => { if (ev.originalEvent) L.DomEvent.stop(ev.originalEvent); onEntityTap(e); });
    return m;
  }
  function show(e, on) {
    if (on && !e.marker) { e.marker = makeMarker(e); e.marker.addTo(map); updateHpBar(e); }
    else if (!on && e.marker) { e.marker.remove(); e.marker = null; }
  }
  function updateHpBar(e) {
    if (!e.marker || e.kind !== 'animal') return;
    const el = e.marker.getElement();
    if (!el) return;
    const max = ANIMALS[e.type].hp;
    el.classList.toggle('hurt', e.hp < max);
    el.querySelector('.hp b').style.width = (100 * e.hp / max) + '%';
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

    // dati reali della mappa
    const [mx, my] = macroOf(S.pos);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const x = mx + dx, y = my + dy, key = `m${x}_${y}`;
      if (chunks.has(key) || osmPending.has(key)) continue;
      if ((osmRetryAt.get(key) || 0) > now()) continue;
      // distanza dal bordo della macro-cella
      const box = { s: y * MACRO, w: x * MACRO };
      const cl = { lat: clamp(S.pos.lat, box.s, box.s + MACRO), lng: clamp(S.pos.lng, box.w, box.w + MACRO) };
      if (dist(S.pos, cl) > 450) continue;
      osmPending.add(key);
    }
    for (const key of [...chunks.keys()]) {
      if (key[0] !== 'm') continue;
      const [x, y] = key.slice(1).split('_').map(Number);
      if (Math.abs(x - mx) > 1 || Math.abs(y - my) > 1) removeChunk(key);
    }
    pumpOsm();
  }
  async function pumpOsm() {
    if (osmBusy || !osmPending.size) return;
    // prima la macro-cella più vicina
    const [mx, my] = macroOf(S.pos);
    const key = [...osmPending].sort((a, b) => {
      const da = a.slice(1).split('_').map(Number), db = b.slice(1).split('_').map(Number);
      return (Math.abs(da[0] - mx) + Math.abs(da[1] - my)) - (Math.abs(db[0] - mx) + Math.abs(db[1] - my));
    })[0];
    osmBusy = true;
    $('#netinfo').hidden = false;
    const [x, y] = key.slice(1).split('_').map(Number);
    try {
      const pts = await fetchOsm(x, y);
      const [cmx, cmy] = macroOf(S.pos);
      if (Math.abs(x - cmx) <= 1 && Math.abs(y - cmy) <= 1) addChunk(key, osmPointsToEntities(pts));
      visTimer = 0;
    } catch (err) {
      osmRetryAt.set(key, now() + 60000);
    }
    osmPending.delete(key);
    osmBusy = false;
    $('#netinfo').hidden = !osmPending.size;
    if (osmPending.size) setTimeout(pumpOsm, 1200);
  }

  function updateVisibility() {
    const t = now();
    for (const [id, until] of Object.entries(S.dep)) if (until <= t) delete S.dep[id];
    for (const e of ents.values()) {
      if (e.kind === 'animal' && e.dead && !S.dep[e.id] && !e.wolf) {
        e.dead = false; e.hp = ANIMALS[e.type].hp; e.lat = e.home.lat; e.lng = e.home.lng; e.aggro = false;
      }
      show(e, !isGone(e) && dist(e, S.pos) < VIEW_RANGE);
    }
  }

  // ---------- Input ----------
  function onEntityTap(e) {
    if (isGone(e)) return;
    if (S.gps && dist(e, S.pos) > GPS_RANGE) {
      toast(`Avvicinati: ${defOf(e).name} è a ${Math.round(dist(e, S.pos))} m`);
      return;
    }
    cancelGather();
    target = e; moveTo = null;
    setDest(null);
  }
  function onMapTap(ev) {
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
      if (k === 'escape') closeSheet();
    });
    addEventListener('keyup', ev => keys.delete(ev.key.toLowerCase()));
    addEventListener('blur', () => keys.clear());
  }

  // ---------- Azioni ----------
  function cancelGather() { gather = null; $('#progress').hidden = true; }

  function interact(e) {
    if (e.kind === 'node') {
      if (gather && gather.ent === e) return;
      const d = NODES[e.type];
      if (d.water) {
        startGather(e, 0.7, () => {
          S.water = Math.min(100, S.water + 40);
          let msg = '+40 sete';
          if (has('borraccia')) {
            const before = S.inv.acqua || 0;
            S.inv.acqua = Math.max(before, 5);
            if (S.inv.acqua > before) msg += `  +${S.inv.acqua - before} 💧`;
          }
          floatText(msg, 'blue');
        });
        return;
      }
      const g = d.gather(S.inv);
      if (g.error) { toast(g.error, 'warn'); target = null; return; }
      startGather(e, g.time * (S.energy < 10 ? 1.6 : 1), () => {
        addItems(g.items);
        S.dep[e.id] = now() + d.respawn * 1000;
        S.energy = Math.max(0, S.energy - 2);
        show(e, false);
        floatText('+' + itemsText(g.items));
      });
    } else if (e.kind === 'animal') {
      if (attackCd > 0) return;
      attackCd = 0.6;
      const dmg = weaponDmg();
      e.hp -= dmg;
      e.aggro = true;
      S.energy = Math.max(0, S.energy - 1);
      floatText('-' + dmg, 'red');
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
  function startGather(e, dur, done) {
    gather = { ent: e, t: 0, dur, done };
    $('#progress').hidden = false;
  }
  function killAnimal(e) {
    const d = ANIMALS[e.type];
    addItems(d.drops);
    S.stats.kills++;
    toast(`${d.name} abbattuto: ${itemsText(d.drops)}`);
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
    switch (s.type) {
      case 'tenda': return sleep(s);
      case 'orto': {
        const left = ORTO_TIME * 1000 - (now() - s.t);
        if (left <= 0) {
          addItems({ bacche: 4 });
          s.t = now();
          floatText('+4 🫐');
        } else toast(`L'orto sarà pronto tra ${Math.ceil(left / 1000)} s`);
        return;
      }
      case 'falo': case 'banco': case 'fornace':
        return openSheet('craft');
      default:
        toast(STRUCTS[s.type].name);
    }
  }
  function sleep(s) {
    S.home = { lat: s.lat, lng: s.lng };
    if (isNight()) {
      if (hour() >= 20) S.day++;
      S.time = 0;
      S.energy = 100;
      S.food = Math.max(5, S.food - 15);
      S.water = Math.max(5, S.water - 20);
      S.hp = Math.min(100, S.hp + 30);
      clearWolves();
      fadeScreen();
      toast(`Buongiorno! Giorno ${S.day}`);
    } else {
      S.time = Math.min(S.time + 1 / 24, 0.5833); // massimo fino alle 20:00
      S.energy = Math.min(100, S.energy + 50);
      fadeScreen();
      toast('Hai riposato un\'ora. Il punto di rinascita è qui.');
    }
    save();
  }
  function fadeScreen() {
    const f = $('#fade');
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  }
  function useItem(id) {
    const it = ITEMS[id];
    if (!it.use || !has(id)) return;
    S.inv[id]--;
    if (S.inv[id] <= 0) delete S.inv[id];
    const u = it.use;
    if (u.food) S.food = clamp(S.food + u.food, 0, 100);
    if (u.water) S.water = clamp(S.water + u.water, 0, 100);
    if (u.hp) S.hp = clamp(S.hp + u.hp, 0, 100);
    floatText(`${it.icon} ${it.verb.toLowerCase()}`);
    renderSheet();
  }
  function craft(r) {
    if (r.needs && !nearStruct(r.needs)) return toast(`Devi essere vicino a: ${STRUCTS[r.needs].name}`, 'warn');
    if (!canPay(r.in)) return toast('Materiali insufficienti', 'warn');
    pay(r.in);
    addItems(r.out);
    S.stats.crafted++;
    const id = Object.keys(r.out)[0];
    toast(`Creato: ${ITEMS[id].name} ${ITEMS[id].icon}`);
    renderSheet();
  }
  function build(type) {
    const d = STRUCTS[type];
    if (!canPay(d.cost)) return toast('Materiali insufficienti', 'warn');
    const p = offsetM(S.pos, Math.cos(facing) * 6, Math.sin(facing) * 6);
    const near = S.structs.find(s => dist(s, p) < 6);
    if (near) return toast('Troppo vicino a un\'altra struttura: spostati un po\'', 'warn');
    pay(d.cost);
    const s = { id: S.nextId++, type, lat: p.lat, lng: p.lng, t: now() };
    S.structs.push(s);
    const e = structEnt(s);
    ents.set(e.id, e);
    show(e, true);
    S.stats.built++;
    if (type === 'tenda') S.home = { lat: s.lat, lng: s.lng };
    toast(`Costruito: ${d.name} ${d.icon}`);
    closeSheet();
    save();
  }
  function demolish(id) {
    const i = S.structs.findIndex(s => s.id === id);
    if (i < 0) return;
    const s = S.structs[i];
    S.structs.splice(i, 1);
    const e = ents.get('s' + id);
    if (e) { show(e, false); ents.delete(e.id); if (target === e) target = null; }
    const refund = {};
    for (const [k, n] of Object.entries(STRUCTS[s.type].cost)) { const r = Math.floor(n / 2); if (r) refund[k] = r; }
    addItems(refund);
    toast(`Smontato: ${STRUCTS[s.type].name}` + (Object.keys(refund).length ? ` (recuperi ${itemsText(refund)})` : ''));
    renderSheet();
    save();
  }

  // ---------- Animali e lupi ----------
  function clearWolves() {
    for (const w of wolves) { show(w, false); ents.delete(w.id); if (target === w) target = null; }
    wolves.length = 0;
  }
  let wolfN = 0;
  function spawnWolf() {
    const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 50;
    const p = offsetM(S.pos, Math.cos(a) * r, Math.sin(a) * r);
    if (nearLight(p)) return;
    const w = initEnt({ id: 'w' + (wolfN++), kind: 'animal', type: 'lupo', lat: p.lat, lng: p.lng, wolf: true });
    wolves.push(w);
    ents.set(w.id, w);
  }
  function updateWolves(dt) {
    wolfTimer -= dt;
    if (wolfTimer > 0) return;
    wolfTimer = 5;
    if (isNight()) {
      const max = 1 + Math.min(3, Math.floor(S.day / 2));
      if (wolves.length < max && Math.random() < 0.55 && !nearLight(S.pos)) spawnWolf();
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
      e.cd = Math.max(0, e.cd - dt);
      let dir = null, spd = d.speed;
      const hunting = (d.hostile && night) || e.aggro;
      if (e.wolf && (!night || nearLight(e))) {
        // di giorno o vicino al fuoco i lupi scappano
        const v = vecM(S.pos, e);
        const l = Math.hypot(v.x, v.y) || 1;
        dir = { x: v.x / l, y: v.y / l };
        e.aggro = false;
      } else if (hunting && dp < (d.hostile ? 180 : 70)) {
        if (dp > 1.6) {
          const v = vecM(e, S.pos);
          dir = { x: v.x / dp, y: v.y / dp };
        } else if (e.cd <= 0 && d.dmg) {
          e.cd = 1.1;
          S.hp -= d.dmg;
          $('#hurt').classList.remove('on'); void $('#hurt').offsetWidth; $('#hurt').classList.add('on');
          if (navigator.vibrate) navigator.vibrate(60);
        }
        if (dp > 45 && !d.hostile) e.aggro = false;
      } else if (d.shy && dp < 10) {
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
    if (S.time >= 1) { S.time -= 1; S.day++; toast(`Alba del giorno ${S.day}`); }

    // bisogni
    S.food -= dt / 5;
    S.water -= dt / 3.5;
    if (S.food <= 0 || S.water <= 0) S.hp -= dt * 1.2;
    else if (S.food > 40 && S.water > 40) S.hp += dt / 3;
    S.food = clamp(S.food, 0, 100);
    S.water = clamp(S.water, 0, 100);
    S.hp = Math.min(100, S.hp);

    // movimento
    attackCd = Math.max(0, attackCd - dt);
    const inp = S.gps ? { l: 0 } : inputVec();
    let dir = null;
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
      const sp = SPEED * dir.l * (S.energy < 10 ? 0.55 : 1);
      S.pos = offsetM(S.pos, dir.x * sp * dt, dir.y * sp * dt);
      facing = Math.atan2(dir.y, dir.x);
      S.energy = Math.max(0, S.energy - dt * 0.3);
    } else if (!gather) {
      S.energy = Math.min(100, S.energy + dt * 2);
    }

    // raccolta
    if (gather) {
      gather.t += dt;
      $('#progress b').style.width = Math.min(100, 100 * gather.t / gather.dur) + '%';
      if (gather.t >= gather.dur) {
        const g = gather;
        cancelGather();
        target = null;
        g.done();
      }
    }

    updateAnimals(dt);
    updateWolves(dt);

    if (S.hp <= 0) die();
  }

  function die() {
    running = false;
    S.hp = 0;
    clearWolves();
    target = null; moveTo = null; cancelGather(); setDest(null);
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

  function followCamera() {
    const c = map.getCenter();
    const z = map.getZoom();
    const a = map.project([S.pos.lat, S.pos.lng], z), b = map.project(c, z);
    const dx = a.x - b.x, dy = a.y - b.y;
    if (Math.abs(dx) > 60 || Math.abs(dy) > 60) map.setView([S.pos.lat, S.pos.lng], z, { animate: false });
    else if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) map.panBy([Math.round(dx), Math.round(dy)], { animate: false, noMoveStart: true });
    playerEl.style.setProperty('--fx', facing > -Math.PI / 2 && facing < Math.PI / 2 ? '1' : '-1');
    playerEl.classList.toggle('walk', moving);
  }

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.1, (t - lastT) / 1000 || 0);
    lastT = t;
    update(dt);
    followCamera();
    if (!lastChunkPos || dist(lastChunkPos, S.pos) > 40) { lastChunkPos = { ...S.pos }; updateChunks(); visTimer = 0; }
    visTimer -= dt;
    if (visTimer <= 0) { visTimer = 0.6; updateVisibility(); }
    uiTimer -= dt;
    if (uiTimer <= 0) { uiTimer = 0.2; updateHud(); }
    saveTimer -= dt;
    if (saveTimer <= 0) { saveTimer = 5; save(); }
    requestAnimationFrame(frame);
  }
  function resume() {
    if (running) return;
    running = true;
    lastT = performance.now();
    requestAnimationFrame(frame);
  }

  // ---------- HUD ----------
  function nearestInteractable() {
    // priorità: animali che ti attaccano, poi risorse e strutture, poi prede
    let best = null, bs = Infinity;
    const range = S.gps ? GPS_RANGE : 25;
    for (const e of ents.values()) {
      if (!e.marker || isGone(e)) continue;
      const d = dist(e, S.pos);
      if (d > range) continue;
      let score = d;
      if (e.kind === 'animal') {
        const threat = e.aggro || (ANIMALS[e.type].hostile && isNight());
        score += threat ? -100 : 30;
      }
      if (score < bs) { bs = score; best = e; }
    }
    return best;
  }
  function actLabel(e) {
    const d = defOf(e);
    if (e.kind === 'node') return d.water ? `💧 Bevi` : `✋ Raccogli · ${d.name}`;
    if (e.kind === 'animal') return `⚔️ Attacca · ${d.name}`;
    switch (e.type) {
      case 'tenda': return isNight() ? '😴 Dormi' : '😴 Riposa';
      case 'orto': return '🌱 Orto';
      case 'falo': return '🍖 Cucina';
      case 'banco': return '🛠️ Banco';
      case 'fornace': return '🔥 Fornace';
      default: return `${d.icon} ${d.name}`;
    }
  }
  let actEnt = null;
  function updateHud() {
    const bars = [['hp', S.hp], ['food', S.food], ['water', S.water], ['energy', S.energy]];
    for (const [k, v] of bars) {
      const el = $(`#st-${k}`);
      el.querySelector('b').style.width = v + '%';
      el.classList.toggle('low', v < 25);
    }
    const h = hour();
    const hh = String(Math.floor(h)).padStart(2, '0'), mm = String(Math.floor((h % 1) * 60 / 10) * 10).padStart(2, '0');
    $('#clock').textContent = `${isNight() ? '🌙' : '☀️'} ${hh}:${mm} · Giorno ${S.day}`;

    // buio: rampa 19–21 e 5–7
    let dark;
    if (h >= 21 || h < 5) dark = 1;
    else if (h >= 19) dark = (h - 19) / 2;
    else if (h < 7) dark = 1 - (h - 5) / 2;
    else dark = 0;
    const lit = nearLight(S.pos, 6);
    nightLight += ((lit ? 1 : 0) - nightLight) * 0.3;
    const r0 = 60 + nightLight * 90, r1 = 170 + nightLight * 140;
    const n = $('#night');
    n.style.opacity = (dark * 0.8).toFixed(2);
    n.style.background = `radial-gradient(circle at 50% 50%, rgba(8,14,30,0) ${r0}px, rgba(8,14,30,.96) ${r1}px)`;

    actEnt = nearestInteractable();
    const act = $('#act');
    if (actEnt && !gather) { act.hidden = false; act.textContent = actLabel(actEnt); }
    else act.hidden = true;
    if (!$('#sheet').hidden && $('#sheet').dataset.tab === 'craft') refreshCraftNeeds();
  }

  // ---------- Pannelli ----------
  function openSheet(tab) {
    const sh = $('#sheet');
    sh.hidden = false;
    sh.dataset.tab = tab;
    for (const b of document.querySelectorAll('#sheet .tabs button')) b.classList.toggle('on', b.dataset.tab === tab);
    renderSheet();
  }
  function closeSheet() { $('#sheet').hidden = true; }
  function costHtml(cost) {
    return Object.entries(cost).map(([k, n]) =>
      `<span class="${has(k, n) ? 'ok' : 'no'}">${ITEMS[k].icon} ${n} <small>(hai ${S.inv[k] || 0})</small></span>`).join('');
  }
  function renderSheet() {
    const sh = $('#sheet');
    if (sh.hidden) return;
    const body = $('#sheet .body');
    const tab = sh.dataset.tab;
    if (tab === 'inv') {
      const ids = Object.keys(ITEMS).filter(k => S.inv[k] > 0);
      if (!ids.length) { body.innerHTML = '<p class="empty">Lo zaino è vuoto. Tocca alberi, rocce e cespugli sulla mappa per raccogliere.</p>'; return; }
      body.innerHTML = '<div class="grid">' + ids.map(k => {
        const it = ITEMS[k];
        return `<div class="slot"><span class="ic">${it.icon}</span><span class="nm">${it.name}</span>` +
          `<span class="ct">${it.tool ? 'attrezzo' : '×' + S.inv[k]}</span>` +
          (it.use ? `<button data-use="${k}">${it.verb}</button>` : '') + '</div>';
      }).join('') + '</div>' +
      `<p class="note">Danno in attacco: ${weaponDmg()} · Abbattuti: ${S.stats.kills} · Oggetti creati: ${S.stats.crafted}</p>`;
    } else if (tab === 'craft') {
      body.innerHTML = RECIPES.map(r => {
        const id = Object.keys(r.out)[0], it = ITEMS[id];
        const owned = r.once && has(id);
        return `<div class="row" data-r="${r.id}"><span class="ic">${it.icon}</span><div class="mid"><b>${it.name}</b>` +
          `<div class="cost">${costHtml(r.in)}</div>` +
          (r.needs ? `<div class="need" data-need="${r.needs}">Vicino a: ${STRUCTS[r.needs].icon} ${STRUCTS[r.needs].name}</div>` : '') +
          `</div><button data-craft="${r.id}" ${owned || !canPay(r.in) ? 'disabled' : ''}>${owned ? 'Ce l\'hai' : 'Crea'}</button></div>`;
      }).join('');
      refreshCraftNeeds();
    } else if (tab === 'build') {
      const near = S.structs.filter(s => dist(s, S.pos) < 30);
      body.innerHTML = Object.entries(STRUCTS).map(([k, d]) =>
        `<div class="row"><span class="ic">${d.icon}</span><div class="mid"><b>${d.name}</b><div class="desc">${d.desc}</div>` +
        `<div class="cost">${costHtml(d.cost)}</div></div><button data-build="${k}" ${canPay(d.cost) ? '' : 'disabled'}>Costruisci</button></div>`
      ).join('') + (near.length ? '<h3>Strutture qui vicino</h3>' + near.map(s =>
        `<div class="row small"><span class="ic">${STRUCTS[s.type].icon}</span><div class="mid">${STRUCTS[s.type].name} · ${Math.round(dist(s, S.pos))} m</div>` +
        `<button class="ghost" data-demo="${s.id}">Smonta</button></div>`).join('') : '');
    }
  }
  function refreshCraftNeeds() {
    for (const el of document.querySelectorAll('#sheet [data-need]')) el.classList.toggle('ok', nearStruct(el.dataset.need));
  }
  function setupSheet() {
    $('#sheet').addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.tab) openSheet(b.dataset.tab);
      else if (b.dataset.use) useItem(b.dataset.use);
      else if (b.dataset.craft) craft(RECIPES.find(r => r.id === b.dataset.craft));
      else if (b.dataset.build) build(b.dataset.build);
      else if (b.dataset.demo) demolish(+b.dataset.demo);
      else if (b.classList.contains('close')) closeSheet();
    });
    for (const b of document.querySelectorAll('#bar button[data-open]')) {
      b.addEventListener('click', () => {
        const sh = $('#sheet');
        if (!sh.hidden && sh.dataset.tab === b.dataset.open) closeSheet();
        else openSheet(b.dataset.open);
      });
    }
    $('#act').addEventListener('click', () => { if (actEnt) onEntityTap(actEnt); });
  }

  // ---------- Menu ----------
  function openMenu() {
    modal(`<h2>Menu</h2>
      <label class="switch"><input type="checkbox" id="gpsToggle" ${S.gps ? 'checked' : ''}> <span>Modalità GPS: ti muovi camminando davvero</span></label>
      <p class="note">Giorno ${S.day} · Strutture costruite: ${S.structs.length}</p>
      <p class="note">Mappa © OpenStreetMap contributors. Dati reali di parchi, acque e fontanelle da OpenStreetMap.</p>`,
      [['Riprendi', null, 'primary'], ['Torna a casa', goHome], ['Nuova partita', confirmReset, 'danger']]);
    $('#gpsToggle').onchange = ev => setGps(ev.target.checked);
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
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, maxNativeZoom: 19, keepBuffer: 4,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.attributionControl.setPrefix(false);
    map.on('click', onMapTap);
    playerEl = $('#player');
  }

  function startGame(state, isNew) {
    S = state;
    S.stats = S.stats || { kills: 0, crafted: 0, built: 0 };
    $('#start').hidden = true;
    document.body.classList.add('playing');
    initMap(S.pos);
    loadStructs();
    updateChunks();
    updateVisibility();
    updateHud();
    if (S.gps) setGps(true);
    resume();
    if (isNew) {
      modal(`<h2>Sopravvivi</h2>
        <ul class="howto">
          <li>Tocca la mappa per camminare, oppure usa la levetta in basso a sinistra.</li>
          <li>Tocca alberi 🌳, rocce 🪨, erba 🌿 e cespugli 🫐 per raccogliere materiali.</li>
          <li>Bevi all'acqua 💧 e alle fontanelle ⛲ vere della tua città, mangia bacche e carne.</li>
          <li>Crea attrezzi e costruisci un falò 🔥 e una tenda ⛺ prima che arrivi la notte: i lupi 🐺 temono il fuoco.</li>
        </ul>
        <p class="note">Nei parchi e nei boschi reali trovi più risorse.</p>`, [['Inizia', null, 'primary']]);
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
    const go = () => startGame(newState(pos), true);
    if (loadSave()) {
      modal('<h2>Nuova partita?</h2><p>C\'è già una partita salvata su questo telefono: verrà sovrascritta.</p>',
        [['Annulla'], ['Ricomincia', go, 'danger']]);
    } else go();
  }

  function boot() {
    setupJoystick();
    setupKeys();
    setupSheet();
    $('#menuBtn').onclick = () => running && openMenu();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { save(); running = false; }
      else if (S && S.hp > 0) resume();
    });
    addEventListener('pagehide', save);
    showStart();
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  boot();

  // per i test
  window.__shg = { get S() { return S; }, ents, wolves, openSheet };
})();
