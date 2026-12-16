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
  ascia:        { name: 'Ascia di pietra',  icon: '🪓', tool: true, slot: 'arma', dmg: 10 },
  piccone:      { name: 'Piccone di pietra', icon: '⛏️', tool: true, slot: 'arma', dmg: 8 },
  lancia:       { name: 'Lancia',           icon: '🔱', tool: true, slot: 'arma', dmg: 18 },
  borraccia:    { name: 'Borraccia',        icon: '🫗', tool: true, slot: 'cintura' },
  asciaFerro:   { name: 'Ascia di ferro',   icon: '🪓', tool: true, tier: 2, slot: 'arma', dmg: 16 },
  picconeFerro: { name: 'Piccone di ferro', icon: '⛏️', tool: true, tier: 2, slot: 'arma', dmg: 12 },
  spadaFerro:   { name: 'Spada di ferro',   icon: '🗡️', tool: true, tier: 2, slot: 'arma', dmg: 35 },
  pesce:        { name: 'Pesce crudo',      icon: '🐟', use: { food: 10, hp: -3 }, verb: 'Mangia' },
  pesceCotto:   { name: 'Pesce arrosto',    icon: '🍢', use: { food: 30, hp: 4 }, verb: 'Mangia' },
  uovo:         { name: 'Uovo',             icon: '🥚', use: { food: 6 }, verb: 'Mangia' },
  frittata:     { name: 'Frittata',         icon: '🍳', use: { food: 30, hp: 6 }, verb: 'Mangia' },
  gallina:      { name: 'Gallina',          icon: '🐔', stack: 4 },
  canna:        { name: 'Canna da pesca',   icon: '🎣', tool: true },
  zainoPelle:   { name: 'Zaino di pelle',   icon: '🎒', tool: true, slot: 'zaino', slots: 6 },
  zainoGrande:  { name: 'Zaino da viaggio', icon: '🧳', tool: true, slot: 'zaino', slots: 10 },
  mantello:     { name: 'Mantello di pelle', icon: '🧥', tool: true, slot: 'corpo', warm: 2, armor: 1 },
  giubba:       { name: 'Giubba di pelle',  icon: '🦺', tool: true, slot: 'corpo', warm: 1, armor: 3 },
  armatura:     { name: 'Armatura di ferro', icon: '🛡️', tool: true, slot: 'corpo', armor: 8, speed: -0.1 },
  cappello:     { name: 'Cappello di paglia', icon: '👒', tool: true, slot: 'testa', sun: true },
  cappuccio:    { name: 'Cappuccio di pelle', icon: '🧢', tool: true, slot: 'testa', warm: 1, armor: 1 },
  elmo:         { name: 'Elmo di ferro',    icon: '⛑️', tool: true, slot: 'testa', armor: 4 },
  sandali:      { name: 'Sandali di fibra', icon: '🩴', tool: true, slot: 'piedi', speed: 0.05 },
  stivali:      { name: 'Stivali di pelle', icon: '🥾', tool: true, slot: 'piedi', speed: 0.1, warm: 1 },
  lanterna:     { name: 'Lanterna',         icon: '🏮', tool: true, slot: 'accessorio', light: true },
  amuleto:      { name: 'Amuleto di zanne', icon: '📿', tool: true, slot: 'accessorio', dmgMul: 1.15 },
  zanna:        { name: 'Zanna',            icon: '🦷' },
  zattera:      { name: 'Zattera',          icon: '🛶', tool: true },
  barca:        { name: 'Barca a vela',     icon: '⛵', tool: true },
  perla:        { name: 'Perla',            icon: '🦪' },
};

// Posti dell'equipaggiamento
const SLOTS = {
  testa: { name: 'Testa', icon: '🧢' },
  corpo: { name: 'Corpo', icon: '🦺' },
  piedi: { name: 'Piedi', icon: '🥾' },
  arma: { name: 'Mano (arma)', icon: '⚔️' },
  accessorio: { name: 'Accessorio', icon: '📿' },
  cintura: { name: 'Cintura', icon: '🫗' },
  zaino: { name: 'Zaino', icon: '🎒' },
};
// borraccia: sorsi d'acqua che non occupano spazio nello zaino
const FLASK_MAX = 5, FLASK_SIP = 35;
// possiede l'oggetto nello zaino o addosso
function own(S, k) { return (S.inv[k] || 0) > 0 || Object.values(S.eq || {}).includes(k); }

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
  // solo in mare e nei laghi: si raggiunge nuotando o in barca
  relitto: {
    name: 'Relitto', icon: '⚓', cls: 'poi', respawn: 1200, explore: true,
    gather() { return { items: rollLoot([['lingotto', 2, 0.6], ['corda', 2, 0.6], ['perla', 1, 0.4], ['pesce', 2, 0.5], ['pelle', 2, 0.3]]), time: 2.5 }; },
  },
};

const ANIMALS = {
  coniglio: { name: 'Coniglio', icon: '🐇', hp: 6, speed: 4.2, dmg: 0, drops: { carne: 1, pelle: 1 }, shy: true, respawn: 240 },
  cinghiale: { name: 'Cinghiale', icon: '🐗', hp: 45, speed: 5.5, dmg: 7, drops: { carne: 3, pelle: 2 }, respawn: 420 },
  lupo: { name: 'Lupo', icon: '🐺', hp: 35, speed: 5.4, dmg: 8, drops: { carne: 2, pelle: 2, zanna: 1 }, hostile: true },
  capobranco: { name: 'Capobranco', icon: '🐺', cls: 'alpha', hp: 110, speed: 5.6, dmg: 14, drops: { carne: 4, pelle: 5, zanna: 3 }, hostile: true },
  cervo: { name: 'Cervo', icon: '🦌', hp: 25, speed: 6.5, dmg: 0, drops: { carne: 3, pelle: 2 }, shy: true, shyRange: 18, respawn: 360 },
  orso: { name: 'Orso', icon: '🐻', hp: 130, speed: 5.2, dmg: 16, drops: { carne: 6, pelle: 4, zanna: 2 }, territorial: 12, respawn: 900 },
  cane: { name: 'Cane randagio', icon: '🐕', hp: 30, speed: 5, dmg: 0, drops: {}, tame: true, respawn: 1800 },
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
  { id: 'cappello', out: { cappello: 1 }, in: { fibra: 6, corda: 1 }, once: true },
  { id: 'sandali', out: { sandali: 1 }, in: { fibra: 5, corda: 1 }, once: true },
  { id: 'cappuccio', out: { cappuccio: 1 }, in: { pelle: 2, corda: 1 }, once: true },
  { id: 'stivali', out: { stivali: 1 }, in: { pelle: 3, corda: 1 }, once: true },
  { id: 'giubba', out: { giubba: 1 }, in: { pelle: 6, corda: 2 }, once: true },
  { id: 'amuleto', out: { amuleto: 1 }, in: { zanna: 3, corda: 1 }, once: true },
  { id: 'zattera', out: { zattera: 1 }, in: { legno: 20, corda: 4 }, once: true },
  { id: 'barca', out: { barca: 1 }, in: { legno: 30, corda: 6, lingotto: 2, pelle: 4 }, needs: 'banco', once: true },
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
  { id: 'lanterna', out: { lanterna: 1 }, in: { lingotto: 1, legno: 2, fibra: 2 }, needs: 'banco', once: true },
  { id: 'elmo', out: { elmo: 1 }, in: { lingotto: 3, pelle: 1 }, needs: 'banco', once: true },
  { id: 'armatura', out: { armatura: 1 }, in: { lingotto: 6, pelle: 2, corda: 2 }, needs: 'banco', once: true },
  { id: 'zainoGrande', out: { zainoGrande: 1 }, in: { pelle: 6, corda: 3, lingotto: 1 }, needs: 'banco', once: true },
];

const STRUCTS = {
  mercante: { name: 'Mercante viaggiatore', icon: '🧑‍🌾', npc: true, cost: {}, desc: '' },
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
const DAY_LENGTH = 1200;    // secondi reali per un giorno di gioco (20 minuti)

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
  { id: 'ascia', t: 'Crea un\'ascia di pietra', n: 1, p: (c, S) => Math.max(c.craft.ascia || 0, own(S, 'ascia') ? 1 : 0), r: { bacche: 4 } },
  { id: 'bevi', t: 'Bevi a una fonte d\'acqua', n: 1, p: c => c.drinks, r: { bacche: 3 } },
  { id: 'esplora', t: 'Esplora un luogo abbandonato (🏛️ 🏚️ 💊)', n: 1, p: c => c.explore, r: { corda: 1 } },
  { id: 'falo', t: 'Costruisci un falò', n: 1, p: c => c.build.falo || 0, r: { legno: 5 } },
  { id: 'caccia', t: 'Caccia un animale', n: 1, p: c => Object.values(c.kill).reduce((a, b) => a + b, 0), r: { corda: 1 } },
  { id: 'cucina', t: 'Cucina della carne sul falò', n: 1, p: c => (c.craft.carneCotta || 0) + (c.craft.stufato || 0), r: { carneCotta: 1 } },
  { id: 'notte', t: 'Sopravvivi a una notte', n: 1, p: c => c.nights, r: { benda: 1 } },
  { id: 'tenda', t: 'Costruisci una tenda', n: 1, p: c => c.build.tenda || 0, r: { pelle: 2 } },
  { id: 'vesti', t: 'Indossa qualcosa dalla scheda Equipaggiamento', n: 1, p: (c, S) => Object.keys(S.eq || {}).filter(k => k !== 'arma' && k !== 'zaino').length ? 1 : 0, r: { corda: 1 } },
  { id: 'mantello', t: 'Crea un mantello di pelle per il freddo', n: 1, p: (c, S) => Math.max(c.craft.mantello || 0, own(S, 'mantello') ? 1 : 0), r: { bacche: 4 } },
  { id: 'piccone', t: 'Crea un piccone', n: 1, p: (c, S) => Math.max(c.craft.piccone || 0, own(S, 'piccone') ? 1 : 0), r: { corda: 1 } },
  { id: 'cassa', t: 'Costruisci una cassa', n: 1, p: c => c.build.cassa || 0, r: { legno: 6 } },
  { id: 'ferro', t: 'Estrai 4 ferro grezzo', n: 4, p: c => c.gather.ferroGrezzo || 0, r: { carneCotta: 2 } },
  { id: 'zaino', t: 'Crea uno zaino di pelle', n: 1, p: (c, S) => Math.max(c.craft.zainoPelle || 0, own(S, 'zainoPelle') ? 1 : 0), r: { corda: 2 } },
  { id: 'fontanelle', t: 'Bevi a 3 fontanelle vere diverse', n: 3, p: c => c.fontanelle.length, r: { stufato: 1 } },
  { id: 'banco', t: 'Costruisci un banco da lavoro', n: 1, p: c => c.build.banco || 0, r: { pietra: 6 } },
  { id: 'fornace', t: 'Costruisci una fornace', n: 1, p: c => c.build.fornace || 0, r: { legno: 6 } },
  { id: 'lingotti', t: 'Fondi 3 lingotti di ferro', n: 3, p: c => c.craft.lingotto || 0, r: { benda: 2 } },
  { id: 'canna', t: 'Crea una canna da pesca', n: 1, p: (c, S) => Math.max(c.craft.canna || 0, own(S, 'canna') ? 1 : 0), r: { corda: 1 } },
  { id: 'pesca', t: 'Pesca un pesce in un fiume o lago', n: 1, p: c => c.fish, r: { bacche: 3 } },
  { id: 'gallina', t: 'Cattura una gallina con la corda', n: 1, p: c => c.caught, r: { fibra: 6 } },
  { id: 'pollaio', t: 'Costruisci un pollaio e mettici una gallina', n: 1, p: (c, S) => S.structs.some(s => s.type === 'pollaio' && s.hens > 0) ? 1 : 0, r: { frittata: 1 } },
  { id: 'cervo', t: 'Caccia un cervo', n: 1, p: c => c.kill.cervo || 0, r: { corda: 2 } },
  { id: 'ripara', t: 'Ripara un attrezzo al banco da lavoro', n: 1, p: c => c.repairs, r: { pietra: 4 } },
  { id: 'zattera', t: 'Costruisci una zattera e naviga sull\'acqua', n: 1, p: c => c.sailed || 0, r: { pesce: 2 } },
  { id: 'livello', t: 'Arriva al livello 3 in un\'abilità', n: 3, p: (c, S) => Math.max(1, ...Object.values(S.xp || {}).map(levelOf)), r: { benda: 2 } },
  { id: 'esplora5', t: 'Esplora 5 luoghi abbandonati', n: 5, p: c => c.explore, r: { lingotto: 1 } },
  { id: 'orto', t: 'Costruisci un orto', n: 1, p: c => c.build.orto || 0, r: { bacche: 6 } },
  { id: 'lupi', t: 'Sconfiggi 3 lupi', n: 3, p: c => c.kill.lupo || 0, r: { pelle: 3 } },
  { id: 'spada', t: 'Crea una spada di ferro', n: 1, p: (c, S) => Math.max(c.craft.spadaFerro || 0, own(S, 'spadaFerro') ? 1 : 0), r: { stufato: 2 } },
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

// Esperienza: punti necessari per passare dal livello L al successivo
const MAX_LEVEL = 10;
function xpFor(level) { return Math.round(40 * Math.pow(level, 1.6)); }
function levelOf(xp) {
  let l = 1;
  while (l < MAX_LEVEL && xp >= xpFor(l)) { xp -= xpFor(l); l++; }
  return l;
}
function levelProgress(xp) {
  let l = 1;
  while (l < MAX_LEVEL && xp >= xpFor(l)) { xp -= xpFor(l); l++; }
  return l >= MAX_LEVEL ? { level: l, cur: 1, need: 1 } : { level: l, cur: xp, need: xpFor(l) };
}

// Abilità e talenti (ogni livello guadagnato dà 1 punto talento)
const SKILLS = {
  legno:   { name: 'Taglialegna', icon: '🪓', desc: 'Taglia alberi' },
  scavo:   { name: 'Minatore', icon: '⛏️', desc: 'Rompi rocce, ferro e rottami' },
  raccolta:{ name: 'Raccoglitore', icon: '🌿', desc: 'Erba, bacche, orto, uova' },
  lotta:   { name: 'Combattimento', icon: '⚔️', desc: 'Colpisci e sconfiggi nemici' },
  caccia:  { name: 'Caccia', icon: '🦌', desc: 'Abbatti e cattura animali' },
  pesca:   { name: 'Pesca', icon: '🎣', desc: 'Pesca nei fiumi e nei laghi' },
  arte:    { name: 'Artigianato', icon: '🔨', desc: 'Crea oggetti e costruisci' },
  vita:    { name: 'Sopravvivenza', icon: '🧭', desc: 'Cammina, esplora, supera le notti' },
};
const PERKS = [
  { id: 'colpoDeciso', skill: 'legno', lv: 2, name: 'Colpo deciso', desc: '+1 legno da ogni albero' },
  { id: 'boscaiolo', skill: 'legno', lv: 4, name: 'Boscaiolo', desc: 'Tagli gli alberi il 35% più in fretta' },
  { id: 'abbattitore', skill: 'legno', lv: 6, name: 'Abbattitore', desc: '25% di probabilità di legno doppio' },
  { id: 'occhio', skill: 'scavo', lv: 2, name: 'Occhio esperto', desc: '+1 pietra dalle rocce' },
  { id: 'venaRicca', skill: 'scavo', lv: 4, name: 'Vena ricca', desc: '+1 ferro grezzo da vene e rottami' },
  { id: 'martello', skill: 'scavo', lv: 6, name: 'Mano leggera', desc: 'Picconi e asce si consumano la metà' },
  { id: 'maniSvelte', skill: 'raccolta', lv: 2, name: 'Mani svelte', desc: 'Erba e cespugli il 40% più in fretta' },
  { id: 'polliceVerde', skill: 'raccolta', lv: 4, name: 'Pollice verde', desc: 'Orto e pollaio producono di più' },
  { id: 'erborista', skill: 'raccolta', lv: 6, name: 'Erborista', desc: '20% di probabilità di trovare una benda nei cespugli' },
  { id: 'forza', skill: 'lotta', lv: 2, name: 'Forza', desc: '+15% di danno' },
  { id: 'pelleDura', skill: 'lotta', lv: 4, name: 'Pelle dura', desc: 'Subisci il 15% di danno in meno' },
  { id: 'furia', skill: 'lotta', lv: 6, name: 'Furia', desc: 'Colpisci più velocemente' },
  { id: 'macellaio', skill: 'caccia', lv: 2, name: 'Macellaio', desc: '+1 carne dagli animali' },
  { id: 'conciatore', skill: 'caccia', lv: 4, name: 'Conciatore', desc: '+1 pelle dagli animali' },
  { id: 'passoFelpato', skill: 'caccia', lv: 6, name: 'Passo felpato', desc: 'Gli animali timidi ti notano molto più tardi' },
  { id: 'pazienza', skill: 'pesca', lv: 2, name: 'Pazienza', desc: 'I pesci abboccano prima' },
  { id: 'riflessi', skill: 'pesca', lv: 4, name: 'Riflessi', desc: 'Più tempo per tirare la lenza' },
  { id: 'pescatore', skill: 'pesca', lv: 6, name: 'Gran pescatore', desc: '40% di probabilità di pesce doppio' },
  { id: 'maniOro', skill: 'arte', lv: 2, name: 'Mani d\'oro', desc: 'Gli attrezzi che crei durano il 50% in più' },
  { id: 'costruttore', skill: 'arte', lv: 4, name: 'Costruttore', desc: 'Muri con il 50% di resistenza in più' },
  { id: 'ingegnere', skill: 'arte', lv: 6, name: 'Ingegnere', desc: 'Le strutture costano il 25% in meno' },
  { id: 'resistente', skill: 'vita', lv: 2, name: 'Resistente', desc: 'La fame cala il 15% più piano' },
  { id: 'cammello', skill: 'vita', lv: 4, name: 'Cammello', desc: 'La sete cala il 15% più piano' },
  { id: 'maratoneta', skill: 'vita', lv: 6, name: 'Maratoneta', desc: '+10% di velocità e meno fatica' },
];
// quale abilità migliora raccogliendo cosa
const GATHER_SKILL = {
  albero: 'legno', pino: 'legno', roccia: 'scavo', ferro: 'scavo', rottami: 'scavo',
  erba: 'raccolta', cespuglio: 'raccolta', rovine: 'vita', relitto: 'vita', magazzino: 'vita', farmacia: 'vita',
};

// Terreno: effetti sul movimento
const TERRAINS = {
  acqua:   { name: 'Acqua', icon: '🌊', speed: 0.4 },
  bosco:   { name: 'Bosco', icon: '🌲', speed: 0.85 },
  prato:   { name: 'Prato', icon: '🌾', speed: 1 },
  sabbia:  { name: 'Spiaggia', icon: '🏖️', speed: 0.8, thirst: 1.2 },
  strada:  { name: 'Strada', icon: '🛣️', speed: 1.15 },
  citta:   { name: 'Città', icon: '🏘️', speed: 1 },
  roccia:  { name: 'Roccia', icon: '🪨', speed: 0.8 },
  ghiaccio:{ name: 'Ghiacciaio', icon: '🧊', speed: 0.7, cold: true },
  campi:   { name: 'Campi', icon: '🌱', speed: 0.95 },
};

// ---------------------------------------------------------------------
// Versione del gioco e novità
const GAME_VERSION = '0.9.2';
const CHANGELOG = [
  { v: '0.9.2', t: 'Il tuo personaggio', items: [
    'Personalizzazione: nome, carnagione, capelli, colore capelli, barba, occhi, maglia, pantaloni',
    'Si sceglie a inizio partita e si cambia dalla scheda Inventario (✏️ Personalizza)',
    'La scheda Addosso ora si chiama Inventario',
    'Gli altri giocatori online vedono il tuo aspetto',
  ] },
  { v: '0.9.1', t: 'Comodità', items: [
    'Borraccia 🫗: 5 sorsi d\'acqua che non occupano spazio; si riempie alle fonti, si beve toccando la barra blu',
    'Costruzioni: scegli tu dove metterle (tocca la mappa o trascina), muri uno dopo l\'altro',
    'Menu più grandi e ordinati: schede a icone, Crea diviso per categorie con filtro',
    'Personaggio più veloce (+50%), animali in proporzione',
  ] },
  { v: '0.9.0', t: 'Mondo vivo', items: [
    'Mappa del mondo 🗺️ con luoghi scoperti e segnaposto',
    'Stagioni reali: inverno, primavera, estate, autunno',
    'Cane randagio da addomesticare: ti difende dai lupi',
    'Barca a vela ⛵ e relitti ⚓ in mare con perle e lingotti',
    'Mercante viaggiatore al tuo campo ogni 3 giorni',
    'Record personali e classifica online',
    'Impronte sulla sabbia e sulla neve, onde, foglie che cadono',
    'Tutorial guidato con freccia per chi inizia',
    'Numero di versione e pagina delle novità',
  ] },
  { v: '0.8.0', t: 'Personaggio', items: ['Scheda Addosso con vestiti, armi e accessori visibili', 'Esperienza, abilità e talenti', 'Terreno reale: acqua, boschi, pendenze; nuoto e zattera', 'Giorno di 20 minuti'] },
  { v: '0.7.0', t: 'Online', items: ['Account, salvataggio nel cloud, altri giocatori e regali'] },
  { v: '0.6.0', t: 'Grafica', items: ['Disegni per risorse, animali e strutture'] },
  { v: '0.5.0', t: 'Difese', items: ['Muri, trappole e assedi ogni 7 notti'] },
  { v: '0.4.0', t: 'Natura', items: ['Caccia, pesca, galline e attrezzi che si consumano'] },
  { v: '0.3.0', t: 'Mondo reale', items: ['Luoghi veri da OpenStreetMap e meteo reale'] },
  { v: '0.2.0', t: 'Basi', items: ['Zaino a spazi, casse, missioni, suoni'] },
  { v: '0.1.0', t: 'Prima beta', items: ['Mappa reale, raccolta, crafting, costruzioni, notte e lupi'] },
];
// cosa manca per passare dalla beta alla versione 1.0
const ROADMAP = [
  ['✅', 'Gioco base completo: sopravvivenza, crafting, costruzioni'],
  ['✅', 'Contenuti: animali, stagioni, terreno, equipaggiamento, abilità'],
  ['🧪', 'Prove di gioco su telefoni diversi e correzione bug (adesso)'],
  ['🧪', 'Bilanciamento: difficoltà, quantità di risorse, durata'],
  ['⏳', 'Online attivo per tutti (server configurato)'],
  ['⏳', 'Villaggio condiviso e scambi tra giocatori'],
  ['⏳', 'Versione 1.0: niente più azzeramenti dei salvataggi'],
];

// Stagioni: quelle vere, in base alla data e all'emisfero
const SEASONS = {
  primavera: { name: 'Primavera', icon: '🌸', note: 'le risorse ricrescono più in fretta' },
  estate: { name: 'Estate', icon: '☀️', note: 'più bacche, ma hai più sete' },
  autunno: { name: 'Autunno', icon: '🍂', note: 'i cespugli sono carichi di bacche' },
  inverno: { name: 'Inverno', icon: '❄️', note: 'poche bacche, l\'orto cresce lento e hai più fame' },
};
function seasonOf(date, lat) {
  let m = date.getMonth();                      // 0 = gennaio
  if (lat < 0) m = (m + 6) % 12;
  return m < 2 || m === 11 ? 'inverno' : m < 5 ? 'primavera' : m < 8 ? 'estate' : 'autunno';
}

// Mercante: offre 4 scambi al giorno, scelti tra questi
const TRADES = [
  { give: { pelle: 5 }, get: { lingotto: 1 } },
  { give: { perla: 1 }, get: { lingotto: 3 } },
  { give: { bacche: 12 }, get: { benda: 1 } },
  { give: { legno: 30 }, get: { corda: 4 } },
  { give: { zanna: 2 }, get: { pelle: 3 } },
  { give: { pesce: 6 }, get: { stufato: 2 } },
  { give: { pietra: 25 }, get: { ferroGrezzo: 4 } },
  { give: { uovo: 6 }, get: { acqua: 5 } },
  { give: { perla: 2 }, get: { benda: 4 } },
  { give: { lingotto: 2 }, get: { carneCotta: 5 } },
];
const MERCHANT_EVERY = 3;

// Tutorial guidato: si completa facendo le cose
const TUTORIAL = [
  { t: 'Muoviti: trascina la levetta in basso o tocca la mappa', done: (c, S) => (c.walked || 0) >= 15 },
  { t: 'Raccogli l\'erba alta 🌿 (tocca il pulsante arancione)', find: 'erba', done: c => (c.gather.fibra || 0) >= 3 },
  { t: 'Taglia un albero 🌳 per il legno', find: 'albero', done: c => (c.gather.legno || 0) >= 2 },
  { t: 'Raccogli una pietra 🪨', find: 'roccia', done: c => (c.gather.pietra || 0) >= 1 },
  { t: 'Apri Crea 🔨 e fai una corda', done: c => (c.craft.corda || 0) >= 1 },
  { t: 'Crea un\'ascia di pietra 🪓 (servono ancora legno e pietra)', done: (c, S) => own(S, 'ascia') },
  { t: 'Bevi a una fonte 💧 o a una fontanella ⛲', find: 'acqua', done: c => c.drinks >= 1 },
  { t: 'Costruisci un falò 🔥 dalla scheda Costruisci, prima di notte', done: c => (c.build.falo || 0) >= 1 },
];
