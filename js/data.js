// Definizioni di gioco: oggetti, risorse, animali, ricette e strutture.
'use strict';

const ITEMS = {
  legno:        { name: 'Legno',            icon: '🪵' },
  pietra:       { name: 'Pietra',           icon: '🪨' },
  fibra:        { name: 'Fibra',            icon: '🌾' },
  bacche:       { name: 'Bacche',           icon: '🫐', use: { food: 8, water: 3 }, verb: 'Mangia' },
  carne:        { name: 'Carne cruda',      icon: '🥩', use: { food: 12, hp: -6 }, verb: 'Mangia' },
  carneCotta:   { name: 'Carne cotta',      icon: '🍖', use: { food: 35, hp: 5 }, verb: 'Mangia' },
  stufato:      { name: 'Stufato',          icon: '🍲', use: { food: 45, water: 20, hp: 10 }, verb: 'Mangia' },
  pelle:        { name: 'Pelle',            icon: '🟫' },
  ferroGrezzo:  { name: 'Ferro grezzo',     icon: '🔩' },
  lingotto:     { name: 'Lingotto di ferro', icon: '🧈' },
  acqua:        { name: 'Acqua',            icon: '💧', use: { water: 35 }, verb: 'Bevi' },
  corda:        { name: 'Corda',            icon: '🪢' },
  benda:        { name: 'Benda',            icon: '🩹', use: { hp: 30 }, verb: 'Usa' },
  ascia:        { name: 'Ascia di pietra',  icon: '🪓', tool: true },
  piccone:      { name: 'Piccone di pietra', icon: '⛏️', tool: true },
  lancia:       { name: 'Lancia',           icon: '🔱', tool: true },
  borraccia:    { name: 'Borraccia',        icon: '🫗', tool: true },
  asciaFerro:   { name: 'Ascia di ferro',   icon: '🪓', tool: true, tier: 2 },
  picconeFerro: { name: 'Piccone di ferro', icon: '⛏️', tool: true, tier: 2 },
  spadaFerro:   { name: 'Spada di ferro',   icon: '🗡️', tool: true, tier: 2 },
};

// Risorse raccoglibili sulla mappa.
// gather(inv) -> { items, time } oppure { error }
const NODES = {
  albero: {
    name: 'Albero', icon: '🌳', respawn: 240,
    gather(inv) {
      if (inv.asciaFerro) return { items: { legno: 6 }, time: 0.8 };
      if (inv.ascia) return { items: { legno: 4 }, time: 1.2 };
      return { items: { legno: 2 }, time: 2.0 };
    },
  },
  pino: {
    name: 'Pino', icon: '🌲', respawn: 240,
    gather(inv) { return NODES.albero.gather(inv); },
  },
  roccia: {
    name: 'Roccia', icon: '🪨', respawn: 300,
    gather(inv) {
      if (inv.picconeFerro) return { items: { pietra: 5 }, time: 0.8 };
      if (inv.piccone) return { items: { pietra: 3 }, time: 1.2 };
      return { items: { pietra: 1 }, time: 2.0 };
    },
  },
  ferro: {
    name: 'Vena di ferro', icon: '🪨', cls: 'ferro', respawn: 600,
    gather(inv) {
      if (inv.picconeFerro) return { items: { ferroGrezzo: 3, pietra: 1 }, time: 1.2 };
      if (inv.piccone) return { items: { ferroGrezzo: 2 }, time: 2.0 };
      return { error: 'Ti serve un piccone per estrarre il ferro' };
    },
  },
  cespuglio: {
    name: 'Cespuglio di bacche', icon: '🫐', cls: 'bush', respawn: 180,
    gather() { return { items: { bacche: 3, fibra: 1 }, time: 1.0 }; },
  },
  erba: {
    name: 'Erba alta', icon: '🌿', respawn: 120,
    gather() { return { items: { fibra: 3 }, time: 0.8 }; },
  },
  sorgente: { name: 'Acqua', icon: '💧', cls: 'water', infinite: true, water: true },
  fontanella: { name: 'Fontanella', icon: '⛲', infinite: true, water: true },
};

const ANIMALS = {
  coniglio: { name: 'Coniglio', icon: '🐇', hp: 6, speed: 4.2, dmg: 0, drops: { carne: 1, pelle: 1 }, shy: true, respawn: 240 },
  cinghiale: { name: 'Cinghiale', icon: '🐗', hp: 45, speed: 5.5, dmg: 7, drops: { carne: 3, pelle: 2 }, respawn: 420 },
  lupo: { name: 'Lupo', icon: '🐺', hp: 35, speed: 5.4, dmg: 8, drops: { carne: 2, pelle: 2 }, hostile: true },
};

// needs: struttura che deve trovarsi entro STATION_RANGE metri
const RECIPES = [
  { id: 'corda', out: { corda: 1 }, in: { fibra: 3 } },
  { id: 'benda', out: { benda: 1 }, in: { fibra: 4, bacche: 1 } },
  { id: 'ascia', out: { ascia: 1 }, in: { legno: 3, pietra: 2, corda: 1 }, once: true },
  { id: 'piccone', out: { piccone: 1 }, in: { legno: 3, pietra: 3, corda: 1 }, once: true },
  { id: 'lancia', out: { lancia: 1 }, in: { legno: 4, pietra: 1, corda: 1 }, once: true },
  { id: 'borraccia', out: { borraccia: 1 }, in: { pelle: 2, corda: 1 }, once: true },
  { id: 'carneCotta', out: { carneCotta: 1 }, in: { carne: 1 }, needs: 'falo' },
  { id: 'stufato', out: { stufato: 1 }, in: { carne: 1, bacche: 2, acqua: 1 }, needs: 'falo' },
  { id: 'lingotto', out: { lingotto: 1 }, in: { ferroGrezzo: 2, legno: 1 }, needs: 'fornace' },
  { id: 'asciaFerro', out: { asciaFerro: 1 }, in: { legno: 2, lingotto: 2, corda: 1 }, needs: 'banco', once: true },
  { id: 'picconeFerro', out: { picconeFerro: 1 }, in: { legno: 2, lingotto: 3, corda: 1 }, needs: 'banco', once: true },
  { id: 'spadaFerro', out: { spadaFerro: 1 }, in: { lingotto: 4, legno: 1, pelle: 1 }, needs: 'banco', once: true },
];

const STRUCTS = {
  falo:    { name: 'Falò', icon: '🔥', cost: { legno: 5, pietra: 3 }, desc: 'Cucina il cibo, fa luce e tiene lontani i lupi.' },
  banco:   { name: 'Banco da lavoro', icon: '🛠️', cost: { legno: 10, pietra: 4 }, desc: 'Serve per gli attrezzi di ferro.' },
  fornace: { name: 'Fornace', icon: '🧱', cost: { pietra: 15, legno: 4 }, desc: 'Fonde il ferro grezzo in lingotti.' },
  tenda:   { name: 'Tenda', icon: '⛺', cost: { legno: 10, fibra: 8, pelle: 3 }, desc: 'Dormi fino al mattino. Rinasci qui se muori.' },
  orto:    { name: 'Orto', icon: '🌱', cost: { legno: 6, fibra: 4, bacche: 5 }, desc: 'Produce bacche ogni 3 minuti.' },
  torcia:  { name: 'Torcia', icon: '🕯️', cost: { legno: 2, fibra: 1 }, desc: 'Un po\' di luce nella notte.' },
  recinto: { name: 'Recinto', icon: '🚧', cost: { legno: 3 }, desc: 'Decorazione per il tuo accampamento.' },
};

const STATION_RANGE = 20;   // metri
const INTERACT_RANGE = 6;   // metri
const ORTO_TIME = 180;      // secondi
const DAY_LENGTH = 480;     // secondi reali per un giorno di gioco

const CITIES = [
  ['Roma · Villa Borghese', 41.9131, 12.4853], ['Milano · Parco Sempione', 45.4730, 9.1785],
  ['Napoli · Villa Comunale', 40.8340, 14.2320], ['Torino · Valentino', 45.0540, 7.6850],
  ['Firenze · Boboli', 43.7625, 11.2480], ['Bologna · Giardini Margherita', 44.4830, 11.3530],
  ['Venezia · Giardini', 45.4290, 12.3580], ['Palermo · La Favorita', 38.1650, 13.3450],
  ['Bari · Lungomare', 41.1171, 16.8719], ['Genova · Villetta Di Negro', 44.4120, 8.9380],
];
