// Suoni sintetizzati con Web Audio (nessun file da scaricare) e vibrazione.
'use strict';

const SFX = (() => {
  let ctx = null, master = null, enabled = true;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  // i browser sbloccano l'audio solo dopo un tocco
  function unlock() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, o = {}) {
    const t = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.linearRampToValueAtTime(Math.max(20, freq + o.slide), t + dur);
    if (o.peak) {
      osc.frequency.linearRampToValueAtTime(o.peak, t + dur * 0.4);
      osc.frequency.linearRampToValueAtTime(freq * 0.9, t + dur);
    }
    const v = o.vol ?? 0.3, a = o.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  let noiseBuf = null;
  function noise(dur, o = {}) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = o.filter || 'bandpass';
    f.frequency.value = o.freq || 1000;
    f.Q.value = o.q || 1;
    const v = o.vol ?? 0.3;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  const S = {
    chop() { noise(0.09, { freq: 800, vol: 0.6 }); tone(130, 0.09, { type: 'triangle', vol: 0.35 }); },
    stone() { noise(0.05, { freq: 3200, vol: 0.45, q: 3 }); tone(520, 0.05, { type: 'square', vol: 0.06 }); },
    metal() { tone(1200, 0.25, { type: 'triangle', vol: 0.15 }); noise(0.04, { freq: 5000, vol: 0.3 }); },
    grass() { noise(0.16, { filter: 'highpass', freq: 3500, vol: 0.25 }); },
    bush() { noise(0.12, { freq: 2200, vol: 0.3 }); },
    fall() { noise(0.35, { freq: 500, vol: 0.4 }); tone(80, 0.3, { vol: 0.4, slide: -40, delay: 0.25 }); },
    woof() { for (const d of [0, 0.22]) { tone(260, 0.12, { type: 'sawtooth', vol: 0.2, slide: -110, delay: d }); noise(0.08, { freq: 700, vol: 0.25, delay: d }); } },
    bang() { tone(70, 0.25, { vol: 0.7, slide: -25 }); noise(0.12, { freq: 220, vol: 0.7 }); },
    pickup() { tone(660, 0.08, { vol: 0.18 }); tone(990, 0.12, { vol: 0.18, delay: 0.07 }); },
    craft() { tone(523, 0.1, { type: 'triangle', vol: 0.25 }); tone(784, 0.18, { type: 'triangle', vol: 0.25, delay: 0.1 }); },
    build() { tone(95, 0.3, { vol: 0.55, slide: -45 }); noise(0.25, { freq: 250, vol: 0.5 }); },
    hit() { noise(0.07, { freq: 1400, vol: 0.55 }); tone(220, 0.09, { type: 'sawtooth', vol: 0.12, slide: -120 }); },
    hurt() { tone(190, 0.22, { type: 'sawtooth', vol: 0.22, slide: -100 }); },
    drink() { for (let i = 0; i < 3; i++) tone(380 + i * 110, 0.07, { vol: 0.14, delay: i * 0.09, slide: 260 }); },
    eat() { noise(0.05, { freq: 1800, vol: 0.35 }); noise(0.05, { freq: 1600, vol: 0.35, delay: 0.13 }); },
    howl(vol = 0.2) {
      tone(330, 1.8, { vol, peak: 560, attack: 0.25 });
      tone(332, 1.8, { vol: vol * 0.5, peak: 566, attack: 0.25, type: 'triangle' });
    },
    quest() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.22, delay: i * 0.1 })); },
    die() { tone(330, 1.2, { type: 'triangle', vol: 0.3, slide: -240 }); },
    error() { tone(150, 0.12, { type: 'square', vol: 0.08 }); },
    crackle(vol = 0.1) { noise(0.025, { freq: 2000 + Math.random() * 3000, vol: vol * (0.4 + Math.random()), q: 4 }); },
    bird() {
      const f = 2200 + Math.random() * 1400;
      for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) tone(f, 0.09, { vol: 0.035, delay: i * 0.13, slide: 600 });
    },
    cricket() { for (let i = 0; i < 3; i++) tone(4300, 0.04, { type: 'square', vol: 0.012, delay: i * 0.06 }); },
    rain(vol = 0.05) { noise(0.6, { filter: 'highpass', freq: 5000, vol }); },
    thunder() { noise(2.2, { filter: 'lowpass', freq: 160, vol: 0.7 }); },
    splash() { noise(0.25, { freq: 900, vol: 0.4 }); tone(300, 0.15, { vol: 0.1, slide: 300 }); },
  };

  return {
    unlock,
    play(name, ...args) {
      if (!enabled || !ctx || ctx.state !== 'running' || !S[name]) return;
      try { S[name](...args); } catch (e) { /* audio non disponibile */ }
    },
    get on() { return enabled; },
    set on(v) { enabled = !!v; },
  };
})();

const HAPTIC = {
  on: true,
  buzz(pattern) {
    if (!this.on || !navigator.vibrate) return;
    try { navigator.vibrate(pattern); } catch (e) { /* */ }
  },
};
