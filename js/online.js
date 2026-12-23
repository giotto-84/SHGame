// Gioco online (Supabase): account, salvataggio nel cloud, altri giocatori,
// strutture condivise e regali. Se js/config.js è vuoto il gioco resta offline.
'use strict';

const ONLINE = (() => {
  const AREA = 0.05;          // cella geografica di un canale (~5 km)
  let sb = null, user = null, nick = null, hooks = {};
  let channel = null, channelKey = null, lastTrack = 0, lastPos = null;
  let pushTimer = null, lastPushed = '';

  const cfg = () => window.SHG_CONFIG || {};
  const configured = () => !!(cfg().supabaseUrl && cfg().supabaseKey);

  function loadLib() {
    if (window.supabase) return Promise.resolve();
    return new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = 'vendor/supabase/supabase.js';
      s.onload = ok; s.onerror = () => ko(new Error('libreria online non caricata'));
      document.head.appendChild(s);
    });
  }

  async function init(h) {
    hooks = h || {};
    if (!configured()) return false;
    try {
      await loadLib();
      sb = window.supabase.createClient(cfg().supabaseUrl, cfg().supabaseKey);
      sb.auth.onAuthStateChange((ev, session) => {
        if (session && session.user && (!user || user.id !== session.user.id)) setTimeout(() => onLogin(session.user), 0);
        if (!session && user) { user = null; nick = null; leaveArea(); hooks.onLogout && hooks.onLogout(); }
      });
      const { data } = await sb.auth.getSession();
      if (data && data.session) await onLogin(data.session.user);
      return true;
    } catch (e) {
      console.warn('online non disponibile', e);
      sb = null;
      return false;
    }
  }

  async function onLogin(u) {
    if (user && user.id === u.id) return;
    user = u;
    const { data } = await sb.from('profiles').select('nickname').eq('id', u.id).maybeSingle();
    if (data) nick = data.nickname;
    else {
      const want = (localStorage.getItem('shg-pending-nick') || u.email.split('@')[0]).slice(0, 20);
      nick = await createProfile(want);
    }
    hooks.onLogin && hooks.onLogin({ id: u.id, nick });
  }
  async function createProfile(want) {
    let name = want.length >= 3 ? want : want + '123';
    for (let i = 0; i < 5; i++) {
      const { error } = await sb.from('profiles').insert({ id: user.id, nickname: name });
      if (!error) { localStorage.removeItem('shg-pending-nick'); return name; }
      name = want.slice(0, 16) + Math.floor(Math.random() * 1000);
    }
    return name;
  }

  async function signUp(email, password, nickname) {
    localStorage.setItem('shg-pending-nick', nickname);
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) throw error;
    return { confirm: !data.session };
  }
  async function signIn(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }
  async function signOut() { await sb.auth.signOut(); }

  // ---- salvataggio nel cloud ----
  async function fetchSave() {
    if (!user) return null;
    const { data, error } = await sb.from('saves').select('data,day,updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function pushSave(S, force) {
    if (!user) return;
    const json = JSON.stringify(S);
    if (!force && json === lastPushed) return;
    const { error } = await sb.from('saves').upsert({ user_id: user.id, data: S, day: S.day, updated_at: new Date().toISOString() });
    if (!error) lastPushed = json;
    return !error;
  }
  function autoSave(getS) {
    clearInterval(pushTimer);
    pushTimer = setInterval(() => { const S = getS(); if (S) pushSave(S).catch(() => {}); }, 30000);
  }

  // ---- altri giocatori (presenza in tempo reale) ----
  function areaKey(p) { return `${Math.floor(p.lat / AREA)}_${Math.floor(p.lng / AREA)}`; }
  function leaveArea() {
    if (channel && sb) sb.removeChannel(channel);
    channel = null; channelKey = null;
    hooks.onOthers && hooks.onOthers([]);
  }
  // equipaggiamento degli altri: solo oggetti esistenti nel posto giusto
  function cleanEq(eq) {
    const out = {};
    if (eq && typeof eq === 'object') for (const sl in SLOTS) { const k = eq[sl]; if (typeof k === 'string' && ITEMS[k] && ITEMS[k].slot === sl) out[sl] = k; }
    return out;
  }
  function updatePos(p, extra) {
    if (!user || !sb) return;
    const key = areaKey(p);
    if (key !== channelKey) {
      leaveArea();
      channelKey = key;
      channel = sb.channel('area:' + key, { config: { presence: { key: user.id } } });
      channel.on('presence', { event: 'sync' }, () => {
        const st = channel.presenceState();
        const list = [];
        for (const id in st) {
          if (id === user.id) continue;
          const m = st[id][st[id].length - 1];
          if (m && typeof m.lat === 'number') list.push({ id, nick: String(m.nick || '?').slice(0, 20), lat: m.lat, lng: m.lng, day: m.day | 0, eq: cleanEq(m.eq), look: cleanLook(m.look) });
        }
        hooks.onOthers && hooks.onOthers(list);
      });
      channel.subscribe(status => { if (status === 'SUBSCRIBED') { lastTrack = 0; updatePos(p, extra); } });
      return;
    }
    const t = Date.now();
    const moved = !lastPos || Math.abs(lastPos.lat - p.lat) + Math.abs(lastPos.lng - p.lng) > 0.00002;
    if (t - lastTrack < (moved ? 1500 : 10000)) return;
    lastTrack = t; lastPos = { ...p };
    channel.track({ nick, lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6), ...(extra || {}) }).catch(() => {});
  }

  // ---- strutture condivise ----
  async function shareStruct(s) {
    if (!user || s.u) return;   // il piano di sopra resta privato
    await sb.from('structures').insert({ local_id: s.id, type: s.type, lat: s.lat, lng: s.lng });
  }
  async function unshareStruct(s) {
    if (!user) return;
    await sb.from('structures').delete().eq('owner', user.id).eq('local_id', s.id);
  }
  async function syncStructs(list) {
    // carica sul server le strutture costruite prima di accedere
    if (!user || !list.length) return;
    await sb.from('structures').upsert(list.filter(s => !s.u).map(s => ({ owner: user.id, local_id: s.id, type: s.type, lat: s.lat, lng: s.lng })),
      { onConflict: 'owner,local_id', ignoreDuplicates: true });
  }
  async function areaStructs(p) {
    if (!user) return [];
    const d = 0.01;
    const { data, error } = await sb.from('structures').select('id,owner,type,lat,lng')
      .gte('lat', p.lat - d).lte('lat', p.lat + d).gte('lng', p.lng - d).lte('lng', p.lng + d)
      .neq('owner', user.id).limit(300);
    if (error) throw error;
    const owners = [...new Set(data.map(r => r.owner))];
    const names = {};
    if (owners.length) {
      const { data: pr } = await sb.from('profiles').select('id,nickname').in('id', owners);
      for (const r of pr || []) names[r.id] = r.nickname;
    }
    return data.map(r => ({ ...r, nick: names[r.owner] || '?' }));
  }

  // ---- regali ----
  async function sendGift(toId, items) {
    if (!user) throw new Error('non sei collegato');
    const { error } = await sb.from('gifts').insert({ to_id: toId, items });
    if (error) throw error;
  }
  async function claimGifts() {
    if (!user) return [];
    const { data, error } = await sb.from('gifts').select('id,from_id,items').eq('to_id', user.id).eq('claimed', false).limit(20);
    if (error || !data.length) return [];
    const out = [];
    for (const g of data) {
      // segna come ritirato solo se nessun altro dispositivo l'ha già fatto
      const { data: upd } = await sb.from('gifts').update({ claimed: true }).eq('id', g.id).eq('claimed', false).select('id');
      if (upd && upd.length) out.push(g);
    }
    if (!out.length) return [];
    const { data: pr } = await sb.from('profiles').select('id,nickname').in('id', [...new Set(out.map(g => g.from_id))]);
    const names = {};
    for (const r of pr || []) names[r.id] = r.nickname;
    return out.map(g => ({ from: names[g.from_id] || '?', items: g.items }));
  }

  // ---- classifica ----
  async function pushScore(sc) {
    if (!user) return;
    await sb.from('scores').upsert({ user_id: user.id, nickname: nick, ...sc, updated_at: new Date().toISOString() });
  }
  async function topScores() {
    if (!sb) return [];
    const { data, error } = await sb.from('scores').select('user_id,nickname,best_day,level,sieges,kills').order('best_day', { ascending: false }).order('level', { ascending: false }).limit(20);
    if (error) throw error;
    return data || [];
  }

  return {
    init, configured, signUp, signIn, signOut, fetchSave, pushSave, autoSave, updatePos, leaveArea,
    shareStruct, unshareStruct, syncStructs, areaStructs, sendGift, claimGifts, pushScore, topScores,
    get ready() { return !!sb; }, get user() { return user; }, get nick() { return nick; },
  };
})();
