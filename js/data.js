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
  pesce:        { name: 'Pesce crudo',      icon: '🐟', use: { food: 10, hp: -3 }, verb: 'Mangia' },
  pesceCotto:   { name: 'Pesce arrosto',    icon: '🍢', use: { food: 30, hp: 4 }, verb: 'Mangia' },
  uovo:         { name: 'Uovo',             icon: '🥚', use: { food: 6 }, verb: 'Mangia' },
  frittata:     { name: 'Frittata',         icon: '🍳', use: { food: 30, hp: 6 }, verb: 'Mangia' },
  gallina:      { name: 'Gallina',          icon: '🐔', stack: 4 },
  canna:        { name: 'Canna da pesca',   icon: '🎣', tool: true },
  zainoPelle:   { name: 'Zaino di pelle',   icon: '🎒', tool: true, slots: 6 },
  zainoGrande:  { name: 'Zaino da viaggio', icon: '🧳', tool: true, slots: 8 },
  mantello:     { name: 'Mantello di pelle', icon: '🧥', tool: true },
};

// Tira a sorte il bottino: [oggetto, quantità, probabilità]
function rollLoot(table) {
  const out = {};
  for (const [k, n, p] of table) if (Math.random() < p) out[k] = (out[k] || 0) + n;
  if (!Object.keys(out).length) { const [k, n] = table[0]; out[k] = n; }
  return out;
}

// Durata degli attrezzi (numero di utilizzi) e costo della riparazione al banco
const DURABILITY = {
  ascia: 60, piccone: 60, lancia: 50, canna: 40,
  asciaFerro: 200, picconeFerro: 200, spadaFerro: 220,
};
const REPAIR = {
  ascia: { legno: 1, pietra: 1 }, piccone: { legno: 1, pietra: 2 }, lancia: { legno: 2 }, canna: { corda: 1 },
  asciaFerro: { lingotto: 1 }, picconeFerro: { lingotto: 1 }, spadaFerro: { lingotto: 2 },
};
// quale attrezzo si usa per cosa (il migliore che hai)
const TOOL_FOR = {
  albero: ['asciaFerro', 'ascia'], pino: ['asciaFerro', 'ascia'],
  roccia: ['picconeFerro', 'piccone'], ferro: ['picconeFerro', 'piccone'], rottami: ['picconeFerro', 'piccone'],
  attacco: ['spadaFerro', 'lancia'], pesca: ['canna'],
};

// Quanti oggetti stanno in uno spazio dello zaino
function stackOf(id) {
  const it = ITEMS[id];
  if (it.stack) return it.stack;
  if (it.tool) return 1;
  if (id === 'acqua') return 5;
  if (it.use) return 10;
  return 20;
}
const BASE_SLOTS = 12;
const CHEST_SLOTS = 24;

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
  // luoghi reali presi da OpenStreetMap
  rovine: {
    name: 'Rovine', icon: '🏛️', cls: 'poi', respawn: 900, explore: true,
    gather() { return { items: rollLoot([['corda', 2, 0.6], ['benda', 1, 0.4], ['lingotto', 1, 0.35], ['pelle', 2, 0.4], ['ferroGrezzo', 2, 0.5], ['carneCotta', 1, 0.3]]), time: 2.5 }; },
  },
  magazzino: {
    name: 'Negozio abbandonato', icon: '🏚️', cls: 'poi', respawn: 600, explore: true,
    gather() { return { items: rollLoot([['bacche', 4, 0.8], ['acqua', 2, 0.6], ['carneCotta', 1, 0.5], ['stufato', 1, 0.25], ['corda', 1, 0.3]]), time: 2.2 }; },
  },
  farmacia: {
    name: 'Farmacia abbandonata', icon: '💊', cls: 'poi', respawn: 900, explore: true,
    gather() { return { items: rollLoot([['benda', 2, 0.9], ['benda', 1, 0.5], ['acqua', 1, 0.5]]), time: 2.0 }; },
  },
  rottami: {
    name: 'Rottami', icon: '⚙️', cls: 'poi', respawn: 400,
    gather(inv) {
      const t = inv.picconeFerro ? 1.0 : inv.piccone ? 1.6 : 2.6;
      return { items: rollLoot([['ferroGrezzo', 2, 0.9], ['pietra', 2, 0.6], ['lingotto', 1, 0.12]]), time: t };
    },
  },
  fontanella: { name: 'Fontanella', icon: '⛲', infinite: true, water: true },
};

const ANIMALS = {
  coniglio: { name: 'Coniglio', icon: '🐇', hp: 6, speed: 4.2, dmg: 0, drops: { carne: 1, pelle: 1 }, shy: true, respawn: 240 },
  cinghiale: { name: 'Cinghiale', icon: '🐗', hp: 45, speed: 5.5, dmg: 7, drops: { carne: 3, pelle: 2 }, respawn: 420 },
  lupo: { name: 'Lupo', icon: '🐺', hp: 35, speed: 5.4, dmg: 8, drops: { carne: 2, pelle: 2 }, hostile: true },
  capobranco: { name: 'Capobranco', icon: '🐺', cls: 'alpha', hp: 110, speed: 5.6, dmg: 14, drops: { carne: 4, pelle: 5 }, hostile: true },
  cervo: { name: 'Cervo', icon: '🦌', hp: 25, speed: 6.5, dmg: 0, drops: { carne: 3, pelle: 2 }, shy: true, shyRange: 18, respawn: 360 },
  orso: { name: 'Orso', icon: '🐻', hp: 130, speed: 5.2, dmg: 16, drops: { carne: 6, pelle: 4 }, territorial: 12, respawn: 900 },
  gallina: { name: 'Gallina', icon: '🐔', hp: 4, speed: 3.2, dmg: 0, drops: { carne: 1 }, shy: true, shyRange: 6, catchable: true, respawn: 300 },
};

// needs: struttura che deve trovarsi entro STATION_RANGE metri
const RECIPES = [
  { id: 'corda', out: { corda: 1 }, in: { fibra: 3 } },
  { id: 'benda', out: { benda: 1 }, in: { fibra: 4, bacche: 1 } },
  { id: 'ascia', out: { ascia: 1 }, in: { legno: 3, pietra: 2, corda: 1 }, once: true },
  { id: 'piccone', out: { piccone: 1 }, in: { legno: 3, pietra: 3, corda: 1 }, once: true },
  { id: 'lancia', out: { lancia: 1 }, in: { legno: 4, pietra: 1, corda: 1 }, once: true },
  { id: 'borraccia', out: { borraccia: 1 }, in: { pelle: 2, corda: 1 }, once: true },
  { id: 'mantello', out: { mantello: 1 }, in: { pelle: 5, fibra: 3, corda: 1 }, once: true },
  { id: 'zainoPelle', out: { zainoPelle: 1 }, in: { pelle: 4, corda: 2 }, once: true },
  { id: 'canna', out: { canna: 1 }, in: { legno: 3, corda: 2, fibra: 2 }, once: true },
  { id: 'carneCotta', out: { carneCotta: 1 }, in: { carne: 1 }, needs: 'falo' },
  { id: 'pesceCotto', out: { pesceCotto: 1 }, in: { pesce: 1 }, needs: 'falo' },
  { id: 'frittata', out: { frittata: 1 }, in: { uovo: 2 }, needs: 'falo' },
  { id: 'stufato', out: { stufato: 1 }, in: { carne: 1, bacche: 2, acqua: 1 }, needs: 'falo' },
  { id: 'lingotto', out: { lingotto: 1 }, in: { ferroGrezzo: 2, legno: 1 }, needs: 'fornace' },
  { id: 'asciaFerro', out: { asciaFerro: 1 }, in: { legno: 2, lingotto: 2, corda: 1 }, needs: 'banco', once: true },
  { id: 'picconeFerro', out: { picconeFerro: 1 }, in: { legno: 2, lingotto: 3, corda: 1 }, needs: 'banco', once: true },
  { id: 'spadaFerro', out: { spadaFerro: 1 }, in: { lingotto: 4, legno: 1, pelle: 1 }, needs: 'banco', once: true },
  { id: 'zainoGrande', out: { zainoGrande: 1 }, in: { pelle: 6, corda: 3, lingotto: 1 }, needs: 'banco', once: true },
];

const STRUCTS = {
  falo:    { name: 'Falò', icon: '🔥', cost: { legno: 5, pietra: 3 }, desc: 'Cucina il cibo, fa luce e tiene lontani i lupi.' },
  banco:   { name: 'Banco da lavoro', icon: '🛠️', cost: { legno: 10, pietra: 4 }, desc: 'Serve per gli attrezzi di ferro.' },
  fornace: { name: 'Fornace', icon: '♨️', cost: { pietra: 15, legno: 4 }, desc: 'Fonde il ferro grezzo in lingotti.' },
  cassa:   { name: 'Cassa', icon: '📦', cost: { legno: 12, pietra: 2 }, desc: 'Conserva i tuoi oggetti (24 spazi).' },
  tenda:   { name: 'Tenda', icon: '⛺', cost: { legno: 10, fibra: 8, pelle: 3 }, desc: 'Dormi fino al mattino. Rinasci qui se muori.' },
  tettoia: { name: 'Tettoia', icon: '🛖', cost: { legno: 8, fibra: 4 }, desc: 'Ripara dalla pioggia il falò qui vicino (8 m).' },
  pollaio: { name: 'Pollaio', icon: '🐓', cost: { legno: 10, fibra: 6, pietra: 2 }, desc: 'Metti le galline catturate (max 4): fanno uova.' },
  orto:    { name: 'Orto', icon: '🌱', cost: { legno: 6, fibra: 4, bacche: 5 }, desc: 'Produce bacche ogni 3 minuti.' },
  torcia:  { name: 'Torcia', icon: '🕯️', cost: { legno: 2, fibra: 1 }, desc: 'Un po\' di luce nella notte.' },
  recinto: { name: 'Recinto', icon: '🚧', cost: { legno: 3 }, desc: 'Decorazione per il tuo accampamento.' },
  // difese
  muro:       { name: 'Muro di legno', icon: '🪵', cost: { legno: 6 }, hp: 120, wall: true, repair: { legno: 2 },
                desc: 'Blocca i nemici, che devono abbatterlo. Costruiscine tanti in fila.' },
  muroPietra: { name: 'Muro di pietra', icon: '🧱', cost: { pietra: 10, legno: 2 }, hp: 320, wall: true, repair: { pietra: 3 },
                desc: 'Molto più resistente del legno.' },
  trappola:   { name: 'Trappola a punte', icon: '🪤', cost: { legno: 4, pietra: 2 }, trap: true, uses: 8,
                desc: 'Ferisce gli animali che ci passano sopra (8 volte).' },
};

// Assedi: ogni 7 notti arriva un branco che non teme il fuoco
const SIEGE_EVERY = 7;
const SIEGE_REWARD = { pelle: 4, lingotto: 2, benda: 2 };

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

// Missioni: p(c, S) restituisce i progressi, n è l'obiettivo.
// c = contatori della partita (raccolto, creato, costruito, abbattuto…)
const QUESTS = [
  { id: 'fibra', t: 'Raccogli 6 fibra dall\'erba alta', n: 6, p: c => c.gather.fibra || 0, r: { bacche: 4 } },
  { id: 'corda', t: 'Crea una corda', n: 1, p: c => c.craft.corda || 0, r: { fibra: 3 } },
  { id: 'legno', t: 'Raccogli 10 legno', n: 10, p: c => c.gather.legno || 0, r: { corda: 1 } },
  { id: 'pietra', t: 'Raccogli 6 pietre', n: 6, p: c => c.gather.pietra || 0, r: { legno: 4 } },
  { id: 'ascia', t: 'Crea un\'ascia di pietra', n: 1, p: (c, S) => Math.max(c.craft.ascia || 0, S.inv.ascia ? 1 : 0), r: { bacche: 4 } },
  { id: 'bevi', t: 'Bevi a una fonte d\'acqua', n: 1, p: c => c.drinks, r: { bacche: 3 } },
  { id: 'esplora', t: 'Esplora un luogo abbandonato (🏛️ 🏚️ 💊)', n: 1, p: c => c.explore, r: { corda: 1 } },
  { id: 'falo', t: 'Costruisci un falò', n: 1, p: c => c.build.falo || 0, r: { legno: 5 } },
  { id: 'caccia', t: 'Caccia un animale', n: 1, p: c => Object.values(c.kill).reduce((a, b) => a + b, 0), r: { corda: 1 } },
  { id: 'cucina', t: 'Cucina della carne sul falò', n: 1, p: c => (c.craft.carneCotta || 0) + (c.craft.stufato || 0), r: { carneCotta: 1 } },
  { id: 'notte', t: 'Sopravvivi a una notte', n: 1, p: c => c.nights, r: { benda: 1 } },
  { id: 'tenda', t: 'Costruisci una tenda', n: 1, p: c => c.build.tenda || 0, r: { pelle: 2 } },
  { id: 'mantello', t: 'Crea un mantello di pelle per il freddo', n: 1, p: (c, S) => Math.max(c.craft.mantello || 0, S.inv.mantello ? 1 : 0), r: { bacche: 4 } },
  { id: 'piccone', t: 'Crea un piccone', n: 1, p: (c, S) => Math.max(c.craft.piccone || 0, S.inv.piccone ? 1 : 0), r: { corda: 1 } },
  { id: 'cassa', t: 'Costruisci una cassa', n: 1, p: c => c.build.cassa || 0, r: { legno: 6 } },
  { id: 'ferro', t: 'Estrai 4 ferro grezzo', n: 4, p: c => c.gather.ferroGrezzo || 0, r: { carneCotta: 2 } },
  { id: 'zaino', t: 'Crea uno zaino di pelle', n: 1, p: (c, S) => Math.max(c.craft.zainoPelle || 0, S.inv.zainoPelle ? 1 : 0), r: { corda: 2 } },
  { id: 'fontanelle', t: 'Bevi a 3 fontanelle vere diverse', n: 3, p: c => c.fontanelle.length, r: { stufato: 1 } },
  { id: 'banco', t: 'Costruisci un banco da lavoro', n: 1, p: c => c.build.banco || 0, r: { pietra: 6 } },
  { id: 'fornace', t: 'Costruisci una fornace', n: 1, p: c => c.build.fornace || 0, r: { legno: 6 } },
  { id: 'lingotti', t: 'Fondi 3 lingotti di ferro', n: 3, p: c => c.craft.lingotto || 0, r: { benda: 2 } },
  { id: 'canna', t: 'Crea una canna da pesca', n: 1, p: (c, S) => Math.max(c.craft.canna || 0, S.inv.canna ? 1 : 0), r: { corda: 1 } },
  { id: 'pesca', t: 'Pesca un pesce in un fiume o lago', n: 1, p: c => c.fish, r: { bacche: 3 } },
  { id: 'gallina', t: 'Cattura una gallina con la corda', n: 1, p: c => c.caught, r: { fibra: 6 } },
  { id: 'pollaio', t: 'Costruisci un pollaio e mettici una gallina', n: 1, p: (c, S) => S.structs.some(s => s.type === 'pollaio' && s.hens > 0) ? 1 : 0, r: { frittata: 1 } },
  { id: 'cervo', t: 'Caccia un cervo', n: 1, p: c => c.kill.cervo || 0, r: { corda: 2 } },
  { id: 'ripara', t: 'Ripara un attrezzo al banco da lavoro', n: 1, p: c => c.repairs, r: { pietra: 4 } },
  { id: 'esplora5', t: 'Esplora 5 luoghi abbandonati', n: 5, p: c => c.explore, r: { lingotto: 1 } },
  { id: 'orto', t: 'Costruisci un orto', n: 1, p: c => c.build.orto || 0, r: { bacche: 6 } },
  { id: 'lupi', t: 'Sconfiggi 3 lupi', n: 3, p: c => c.kill.lupo || 0, r: { pelle: 3 } },
  { id: 'spada', t: 'Crea una spada di ferro', n: 1, p: (c, S) => Math.max(c.craft.spadaFerro || 0, S.inv.spadaFerro ? 1 : 0), r: { stufato: 2 } },
  { id: 'orso', t: 'Sconfiggi un orso 🐻', n: 1, p: c => c.kill.orso || 0, r: { lingotto: 3 } },
  { id: 'muri', t: 'Costruisci 4 muri per difendere il campo', n: 4, p: c => (c.build.muro || 0) + (c.build.muroPietra || 0), r: { pietra: 6 } },
  { id: 'trappola', t: 'Costruisci una trappola a punte', n: 1, p: c => c.build.trappola || 0, r: { legno: 6 } },
  { id: 'assedio', t: 'Sopravvivi a un assedio (ogni 7 notti)', n: 1, p: c => c.sieges, r: { lingotto: 3, stufato: 2 } },
  { id: 'giorni', t: 'Sopravvivi fino al giorno 7', n: 7, p: (c, S) => S.day, r: { lingotto: 2 } },
];

// Meteo: codici WMO (open-meteo.com) -> tipo di tempo
const WEATHER = {
  sereno:    { name: 'Sereno', icon: '☀️', night: '🌙' },
  nuvoloso:  { name: 'Nuvoloso', icon: '☁️' },
  nebbia:    { name: 'Nebbia', icon: '🌫️' },
  pioggia:   { name: 'Pioggia', icon: '🌧️' },
  temporale: { name: 'Temporale', icon: '⛈️' },
  neve:      { name: 'Neve', icon: '🌨️' },
};
function weatherKind(code) {
  if (code <= 1) return 'sereno';
  if (code <= 3) return 'nuvoloso';
  if (code === 45 || code === 48) return 'nebbia';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'neve';
  if (code >= 95) return 'temporale';
  return 'pioggia';
}
