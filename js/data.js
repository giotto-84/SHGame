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
  // agricoltura e cucina
  semeGrano:    { name: 'Semi di grano',    icon: '🌾', seed: 'grano' },
  semePatata:   { name: 'Patata da semina', icon: '🥔', seed: 'patata' },
  semeMelo:     { name: 'Seme di melo',     icon: '🌱', seed: 'melo' },
  grano:        { name: 'Grano',            icon: '🌾' },
  patata:       { name: 'Patata',           icon: '🥔', use: { food: 8 }, verb: 'Mangia' },
  mela:         { name: 'Mela',             icon: '🍎', use: { food: 10, water: 6 }, verb: 'Mangia' },
  pane:         { name: 'Pane',             icon: '🍞', use: { food: 30 }, verb: 'Mangia' },
  patataCotta:  { name: 'Patata al forno',  icon: '🍠', use: { food: 22, hp: 2 }, verb: 'Mangia' },
  zuppa:        { name: 'Zuppa di patate',  icon: '🍲', use: { food: 35, water: 15, hp: 4 }, verb: 'Mangia' },
  tortaMele:    { name: 'Torta di mele',    icon: '🥧', use: { food: 45, hp: 10 }, verb: 'Mangia' },
  marmellata:   { name: 'Marmellata',       icon: '🫙', use: { food: 25 }, verb: 'Mangia' },
  carneSecca:   { name: 'Carne essiccata',  icon: '🥓', use: { food: 22 }, verb: 'Mangia' },
  formaggio:    { name: 'Formaggio',        icon: '🧀', use: { food: 30, hp: 3 }, verb: 'Mangia' },
  latte:        { name: 'Latte',            icon: '🥛', use: { water: 20, food: 10 }, verb: 'Bevi' },
  cocco:        { name: 'Cocco',            icon: '🥥', use: { food: 10, water: 18 }, verb: 'Mangia' },
  fungo:        { name: 'Funghi',           icon: '🍄', use: { food: 6 }, verb: 'Mangia' },
  zuppaFunghi:  { name: 'Zuppa di funghi',  icon: '🥣', use: { food: 38, water: 15, hp: 8 }, verb: 'Mangia' },
  marcio:       { name: 'Cibo andato a male', icon: '🤢', use: { food: 4, hp: -8 }, verb: 'Mangia' },
  // salute
  erbe:         { name: 'Erbe medicinali',  icon: '🌿', use: { hp: 4 }, verb: 'Mastica' },
  tisana:       { name: 'Tisana',           icon: '🍵', use: { water: 15, hp: 10 }, verb: 'Bevi', cure: true },
  medicina:     { name: 'Medicina',         icon: '💊', use: { hp: 20 }, verb: 'Prendi', cure: true },
  // fattoria e grotte
  mucca:        { name: 'Mucca',            icon: '🐄', stack: 1 },
  pecora:       { name: 'Pecora',           icon: '🐑', stack: 2 },
  lana:         { name: 'Lana',             icon: '🧶' },
  oro:          { name: 'Pepita d\'oro',    icon: '🪙' },
  miele:        { name: 'Miele',            icon: '🍯', use: { food: 15, hp: 8 }, verb: 'Mangia' },
  cristallo:    { name: 'Cristallo',        icon: '💎' },
  cimelio:      { name: 'Cimelio',          icon: '🏺' },
  // tinture e vestiti
  tintaRossa:   { name: 'Tintura rossa',    icon: '🔴', dye: '#b03a2e' },
  tintaBlu:     { name: 'Tintura blu',      icon: '🔵', dye: '#2f5f8f' },
  tintaGialla:  { name: 'Tintura gialla',   icon: '🟡', dye: '#d9a521' },
  tintaVerde:   { name: 'Tintura verde',    icon: '🟢', dye: '#4f7a4a' },
  tintaNera:    { name: 'Tintura nera',     icon: '⚫', dye: '#2b2b2b' },
  maglione:     { name: 'Maglione di lana', icon: '🧶', tool: true, slot: 'corpo', warm: 3, armor: 1 },
  berretto:     { name: 'Berretto di lana', icon: '🧢', tool: true, slot: 'testa', warm: 2 },
  anello:       { name: 'Anello d\'oro',    icon: '💍', tool: true, slot: 'accessorio', xpMul: 1.15 },
  cappelloEsp:  { name: 'Cappello da esploratore', icon: '🤠', tool: true, slot: 'testa', sun: true, warm: 1, armor: 1 },
  stivaliMonte: { name: 'Scarponi da montagna', icon: '🥾', tool: true, slot: 'piedi', speed: 0.15, warm: 1, climb: true },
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
  palma: ['asciaFerro', 'ascia'], cristalli: ['picconeFerro', 'piccone'],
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
  canne: {
    name: 'Canneto', icon: '🎋', respawn: 150,
    gather() { return { items: { fibra: 5 }, time: 1.0 }; },
  },
  fungo: {
    name: 'Funghi', icon: '🍄', respawn: 260,
    gather() { return { items: { fungo: 2 }, time: 0.8 }; },
  },
  palma: {
    name: 'Palma', icon: '🌴', respawn: 300,
    gather(inv) { return { items: { cocco: 2, legno: inv.asciaFerro ? 4 : inv.ascia ? 3 : 1 }, time: inv.ascia || inv.asciaFerro ? 1.2 : 1.8 }; },
  },
  nido: {
    name: 'Nido di gabbiano', icon: '🪺', respawn: 500,
    gather() { return { items: { uovo: 2 }, time: 0.8 }; },
  },
  cristalli: {
    name: 'Cristalli', icon: '💎', respawn: 1800,
    gather(inv) {
      if (!inv.piccone && !inv.picconeFerro) return { error: 'Serve un piccone ⛏️ per staccare i cristalli' };
      return { items: { cristallo: 1, pietra: 2 }, time: inv.picconeFerro ? 1.6 : 2.6 };
    },
  },
  // uno per isola: è il premio per chi ci arriva
  forziere: {
    name: 'Forziere', icon: '🧰', cls: 'poi', respawn: 172800, explore: true,
    gather() { return { items: rollLoot([['oro', 3, 1], ['perla', 2, 0.8], ['lingotto', 3, 0.7], ['cristallo', 1, 0.5], ['cimelio', 1, 0.35], ['medicina', 1, 0.4]]), time: 3 }; },
  },
  miniera: {
    name: 'Miniera abbandonata', icon: '⛏️', cls: 'poi', respawn: 700, explore: true,
    gather(inv) {
      if (!inv.piccone && !inv.picconeFerro) return { error: 'Serve un piccone ⛏️ per scavare nella miniera' };
      return { items: rollLoot([['ferroGrezzo', 5, 1], ['pietra', 4, 0.8], ['oro', 1, 0.25], ['cristallo', 1, 0.15], ['lingotto', 1, 0.2]]), time: inv.picconeFerro ? 2 : 3 };
    },
  },
  sorgente: { name: 'Acqua', icon: '💧', cls: 'water', infinite: true, water: true },
  // luoghi da esplorare sparsi nel mondo
  rovine: {
    name: 'Rovine', icon: '🏛️', cls: 'poi', respawn: 900, explore: true,
    gather() { return { items: rollLoot([['corda', 2, 0.6], ['benda', 1, 0.4], ['lingotto', 1, 0.35], ['pelle', 2, 0.4], ['ferroGrezzo', 2, 0.5], ['carneCotta', 1, 0.3]]), time: 2.5 }; },
  },
  magazzino: {
    name: 'Capanno abbandonato', icon: '🏚️', cls: 'poi', respawn: 600, explore: true,
    gather() { return { items: rollLoot([['bacche', 4, 0.8], ['acqua', 2, 0.6], ['carneCotta', 1, 0.5], ['stufato', 1, 0.25], ['corda', 1, 0.3], ['semePatata', 2, 0.35], ['semeGrano', 3, 0.3]]), time: 2.2 }; },
  },
  farmacia: {
    name: 'Farmacia abbandonata', icon: '💊', cls: 'poi', respawn: 900, explore: true,
    gather() { return { items: rollLoot([['benda', 2, 0.9], ['benda', 1, 0.5], ['acqua', 1, 0.5], ['medicina', 1, 0.45], ['erbe', 2, 0.4]]), time: 2.0 }; },
  },
  rottami: {
    name: 'Rottami', icon: '⚙️', cls: 'poi', respawn: 400,
    gather(inv) {
      const t = inv.picconeFerro ? 1.0 : inv.piccone ? 1.6 : 2.6;
      return { items: rollLoot([['ferroGrezzo', 2, 0.9], ['pietra', 2, 0.6], ['lingotto', 1, 0.12]]), time: t };
    },
  },
  fontanella: { name: 'Fontanella', icon: '⛲', infinite: true, water: true },
  erbe: {
    name: 'Erbe medicinali', icon: '🌿', cls: 'herb', respawn: 220,
    gather() { return { items: { erbe: 2 }, time: 0.9 }; },
  },
  grotta: {
    name: 'Grotta', icon: '🕳️', cls: 'poi', respawn: 900, explore: true, cave: true,
    gather() { return { items: rollLoot([['ferroGrezzo', 3, 0.7], ['oro', 1, 0.45], ['cristallo', 1, 0.3], ['pietra', 4, 0.6], ['lingotto', 1, 0.15]]), time: 4 }; },
  },
  meraviglia: {
    name: 'Punto di riferimento', icon: '🏆', cls: 'poi landmark', respawn: 86400, explore: true, landmark: true,
    gather() { return { items: rollLoot([['cimelio', 1, 1], ['lingotto', 2, 0.6], ['benda', 2, 0.5], ['oro', 1, 0.3]]), time: 3 }; },
  },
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
  mucca: { name: 'Mucca', icon: '🐄', hp: 60, speed: 2.8, dmg: 0, drops: { carne: 5, pelle: 3 }, catchable: 2, respawn: 600 },
  pecora: { name: 'Pecora', icon: '🐑', hp: 30, speed: 3.4, dmg: 0, drops: { carne: 2, lana: 3 }, catchable: 1, shy: true, shyRange: 5, respawn: 480 },
  cane: { name: 'Cane randagio', icon: '🐕', hp: 30, speed: 5, dmg: 0, drops: {}, tame: true, respawn: 1800 },
  rana: { name: 'Rana', icon: '🐸', hp: 3, speed: 3.4, dmg: 0, drops: { carne: 1 }, shy: true, shyRange: 6, respawn: 240 },
  granchio: { name: 'Granchio', icon: '🦀', hp: 14, speed: 2.6, dmg: 4, drops: { carne: 1 }, respawn: 420 },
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
  // cucina
  { id: 'pane', out: { pane: 1 }, in: { grano: 3 }, needs: 'falo' },
  { id: 'patataCotta', out: { patataCotta: 1 }, in: { patata: 1 }, needs: 'falo' },
  { id: 'zuppaFunghi', out: { zuppaFunghi: 1 }, in: { fungo: 3, acqua: 1 }, needs: 'falo' },
  { id: 'zuppa', out: { zuppa: 1 }, in: { patata: 2, acqua: 1 }, needs: 'falo' },
  { id: 'marmellata', out: { marmellata: 1 }, in: { bacche: 6, mela: 1 }, needs: 'falo' },
  { id: 'carneSecca', out: { carneSecca: 1 }, in: { carne: 2, fibra: 1 }, needs: 'falo' },
  { id: 'formaggio', out: { formaggio: 1 }, in: { latte: 2 }, needs: 'falo' },
  { id: 'tortaMele', out: { tortaMele: 1 }, in: { mela: 3, grano: 2, uovo: 1 }, needs: 'fornace' },
  { id: 'tisana', out: { tisana: 1 }, in: { erbe: 2, acqua: 1 }, needs: 'falo' },
  // tinture e vestiti
  { id: 'tintaRossa', out: { tintaRossa: 1 }, in: { bacche: 4 }, needs: 'falo' },
  { id: 'tintaBlu', out: { tintaBlu: 1 }, in: { bacche: 2, erbe: 1 }, needs: 'falo' },
  { id: 'tintaGialla', out: { tintaGialla: 1 }, in: { fibra: 3, erbe: 1 }, needs: 'falo' },
  { id: 'tintaVerde', out: { tintaVerde: 1 }, in: { erbe: 3 }, needs: 'falo' },
  { id: 'tintaNera', out: { tintaNera: 1 }, in: { legno: 3 }, needs: 'fornace' },
  { id: 'maglione', out: { maglione: 1 }, in: { lana: 6, corda: 1 }, once: true },
  { id: 'berretto', out: { berretto: 1 }, in: { lana: 3 }, once: true },
  { id: 'anello', out: { anello: 1 }, in: { oro: 2 }, needs: 'banco', once: true },
];

// Colture dell'orto: tempo in secondi, raccolto, seme necessario
const CROPS = {
  bacche: { name: 'Bacche', icon: '🫐', time: 180, out: { bacche: 4 } },
  grano: { name: 'Grano', icon: '🌾', time: 300, out: { grano: 5 }, seed: 'semeGrano', back: 2 },
  patata: { name: 'Patate', icon: '🥔', time: 360, out: { patata: 4 }, seed: 'semePatata', back: 1 },
  melo: { name: 'Melo', icon: '🍎', time: 600, out: { mela: 5 }, seed: 'semeMelo', regrow: true },
};
// Il cibo fresco va a male: secondi di vita media nello zaino (nella cassa dura il doppio)
const SPOIL = {
  cocco: 5400, carne: 900, pesce: 700, latte: 1200, uovo: 1500, bacche: 1800, mela: 2400, patata: 3600,
  carneCotta: 2400, pesceCotto: 2400, frittata: 1800, stufato: 2400, zuppa: 2400, pane: 3600, tortaMele: 3000,
};
// Rischio di ammalarsi
const SICK_RISK = { fungo: 0.12, carne: 0.3, pesce: 0.25, marcio: 0.6, latte: 0.08 };
const SICK_TIME = 240;      // secondi
const SICK_WATER = 0.06;    // bere da una sorgente selvatica

const STRUCTS = {
  mercante: { name: 'Mercante viaggiatore', icon: '🧑‍🌾', npc: true, cost: {}, desc: '' },
  falo:    { name: 'Falò', icon: '🔥', cost: { legno: 5, pietra: 3 }, desc: 'Cucina il cibo, fa luce e tiene lontani i lupi.' },
  banco:   { name: 'Banco da lavoro', icon: '🛠️', cost: { legno: 10, pietra: 4 }, desc: 'Serve per gli attrezzi di ferro.' },
  fornace: { name: 'Fornace', icon: '♨️', cost: { pietra: 15, legno: 4 }, desc: 'Fonde il ferro grezzo in lingotti.' },
  cassa:   { name: 'Cassa', icon: '📦', cost: { legno: 12, pietra: 2 }, store: 24, desc: 'Conserva i tuoi oggetti (24 spazi); il cibo dura il doppio.' },
  tenda:   { name: 'Tenda', icon: '⛺', cost: { legno: 10, fibra: 8, pelle: 3 }, desc: 'Dormi fino al mattino. Rinasci qui se muori.' },
  tettoia: { name: 'Tettoia', icon: '🛖', cost: { legno: 8, fibra: 4 }, desc: 'Ripara dalla pioggia il falò qui vicino (8 m).' },
  pollaio: { name: 'Pollaio', icon: '🐓', cost: { legno: 10, fibra: 6, pietra: 2 }, desc: 'Metti le galline catturate (max 4): fanno uova.' },
  orto:    { name: 'Orto', icon: '🌱', cost: { legno: 6, fibra: 4, bacche: 5 }, desc: 'Coltiva bacche, grano, patate o un melo. Innaffialo per farlo crescere prima.' },
  stalla:  { name: 'Stalla', icon: '🐄', cost: { legno: 16, fibra: 8, pietra: 4 }, desc: 'Metti mucche e pecore catturate (max 4): latte e lana.' },
  letto:   { name: 'Letto', icon: '🛏️', cost: { legno: 8, pelle: 4, fibra: 10 }, desc: 'Dormi meglio che in tenda (+50 salute). Rinasci qui.' },
  armadio: { name: 'Armadio', icon: '🗄️', cost: { legno: 14 }, store: 16, desc: 'Conserva oggetti (16 spazi); il cibo dura il doppio.' },
  pavimento: { name: 'Pavimento', icon: '🟫', cost: { legno: 4 }, floor: true, desc: 'Quadrati di 16 m che si agganciano tra loro. Chiudi i lati con muri e una porta: diventa una casa.' },
  tavolo:  { name: 'Tavolo', icon: '🍽️', cost: { legno: 8 }, home: true, desc: 'Mangiare vicino al tavolo sazia il 25% in più.' },
  camino:  { name: 'Camino', icon: '🔥', cost: { pietra: 14, legno: 4 }, home: true, desc: 'Cucina come un falò, non si spegne con la pioggia e a volte raddoppia il piatto.' },
  dispensa:{ name: 'Dispensa', icon: '🧺', cost: { legno: 10, fibra: 4 }, store: 12, home: true, desc: 'Conserva cibo (12 spazi): qui dura quattro volte di più.' },
  tappeto: { name: 'Tappeto', icon: '🧶', cost: { lana: 3, fibra: 4 }, home: true, rug: true, desc: 'Morbido sotto i piedi: rende la casa più accogliente.' },
  scala:   { name: 'Scala', icon: '🪜', cost: { legno: 24, lingotto: 2 }, home: true, desc: 'Apre il piano di sopra: altro spazio per mobili e casse, grande come la casa. Serve una casa chiusa di almeno 2 quadrati.' },
  cannocchiale: { name: 'Cannocchiale', icon: '🔭', cost: { legno: 8, lingotto: 2, cristallo: 1 }, home: true, upOnly: true, desc: 'Va al piano di sopra. Una volta al giorno scopre sulla mappa un\'isola e un punto di riferimento.' },
  finestra:{ name: 'Finestra', icon: '🪟', cost: { legno: 6, fibra: 2 }, hp: 90, wall: true, repair: { legno: 2 }, desc: 'Un muro con la finestra: fa luce e rende la casa più accogliente, ma è meno robusta.' },
  ponte:   { name: 'Ponte', icon: '🌉', cost: { legno: 6 }, bridge: true, desc: 'Un pezzo di passerella sull\'acqua. Parti dalla riva e aggiungi pezzi fino all\'altra sponda.' },
  porta:   { name: 'Porta', icon: '🚪', cost: { legno: 6, lingotto: 1 }, hp: 160, wall: true, repair: { legno: 2 }, desc: 'Sul bordo del pavimento. Tu passi, gli animali no; toccala per spalancarla o chiuderla.' },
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
  ['Radura del Tasso · meteo di Roma', 41.9131, 12.4853], ['Valle dei Pini · meteo di Milano', 45.4730, 9.1785],
  ['Riva dei Gabbiani · meteo di Napoli', 40.8340, 14.2320], ['Bosco del Fiume · meteo di Torino', 45.0540, 7.6850],
  ['Colle dei Cipressi · meteo di Firenze', 43.7625, 11.2480], ['Prati della Nebbia · meteo di Bologna', 44.4830, 11.3530],
  ['Terra dei Canali · meteo di Venezia', 45.4290, 12.3580], ['Costa del Sole · meteo di Palermo', 38.1650, 13.3450],
  ['Scogli del Vento · meteo di Bari', 41.1171, 16.8719], ['Dorsale Verde · meteo di Genova', 44.4120, 8.9380],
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
  { id: 'fontanelle', t: 'Bevi a 3 fontanelle diverse ⛲', n: 3, p: c => c.fontanelle.length, r: { stufato: 1 } },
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
  { id: 'semina', t: 'Pianta un seme nell\'orto 🌱', n: 1, p: c => c.planted || 0, r: { semeGrano: 3 } },
  { id: 'pane', t: 'Cuoci il pane 🍞 sul falò', n: 1, p: c => c.craft.pane || 0, r: { semePatata: 2 } },
  { id: 'lupi', t: 'Sconfiggi 3 lupi', n: 3, p: c => c.kill.lupo || 0, r: { pelle: 3 } },
  { id: 'spada', t: 'Crea una spada di ferro', n: 1, p: (c, S) => Math.max(c.craft.spadaFerro || 0, own(S, 'spadaFerro') ? 1 : 0), r: { stufato: 2 } },
  { id: 'orso', t: 'Sconfiggi un orso 🐻', n: 1, p: c => c.kill.orso || 0, r: { lingotto: 3 } },
  { id: 'muri', t: 'Costruisci 4 muri per difendere il campo', n: 4, p: c => (c.build.muro || 0) + (c.build.muroPietra || 0), r: { pietra: 6 } },
  { id: 'trappola', t: 'Costruisci una trappola a punte', n: 1, p: c => c.build.trappola || 0, r: { legno: 6 } },
  { id: 'assedio', t: 'Sopravvivi a un assedio (ogni 7 notti)', n: 1, p: c => c.sieges, r: { lingotto: 3, stufato: 2 } },
  { id: 'giorni', t: 'Sopravvivi fino al giorno 7', n: 7, p: (c, S) => S.day, r: { lingotto: 2 } },
  { id: 'stalla', t: 'Metti una mucca o una pecora nella stalla', n: 1, p: (c, S) => S.structs.some(s => s.type === 'stalla' && s.herd && (s.herd.mucca || s.herd.pecora)) ? 1 : 0, r: { formaggio: 2 } },
  { id: 'grotta', t: 'Esplora una grotta (serve la lanterna)', n: 1, p: c => c.caves || 0, r: { lingotto: 2 } },
  { id: 'meraviglia', t: 'Visita un luogo famoso 🏆', n: 1, p: c => c.landmarks || 0, r: { oro: 1 } },
  { id: 'letto', t: 'Costruisci un letto e un pavimento', n: 2, p: c => Math.min(1, c.build.letto || 0) + Math.min(1, c.build.pavimento || 0), r: { lana: 3 } },
  { id: 'tingi', t: 'Tingi un vestito con una tintura', n: 1, p: c => c.dyed || 0, r: { tintaBlu: 1 } },
  { id: 'casa', t: 'Costruisci una casa: pavimento chiuso da muri e una porta 🏠', n: 1, p: c => c.houses || 0, r: { lingotto: 2, lana: 2 } },
  { id: 'isola', t: 'Raggiungi un\'isola con la zattera 🏝️', n: 1, p: c => c.isles || 0, r: { oro: 1, corda: 3 } },
  { id: 'scala', t: 'Costruisci una scala e apri il piano di sopra 🪜', n: 1, p: c => c.build.scala || 0, r: { lana: 3, cristallo: 1 } },
  { id: 'isole4', t: 'Scopri 4 isole diverse 🧭', n: 4, p: c => c.isles || 0, r: { cimelio: 1, oro: 3 } },
  { id: 'diario', t: 'Scopri 25 voci del diario 📖', n: 25, p: (c, S) => Object.keys(S.diary || {}).length, r: { cimelio: 1, oro: 1 } },
];

// Sfide del giorno: 3 a sorte per ogni giorno di gioco, adatte a quello che sai già fare
// p = contatore che deve crescere; need = quando può uscire; n = [min, max] obiettivo
const DAILY = [
  { id: 'legno', t: 'Raccogli {n} legno', n: [12, 20], sk: 'legno', p: c => c.gather.legno || 0, r: { corda: 1 } },
  { id: 'pietra', t: 'Raccogli {n} pietre', n: [8, 14], sk: 'scavo', p: c => c.gather.pietra || 0, r: { legno: 4 } },
  { id: 'fibra', t: 'Raccogli {n} fibra', n: [8, 14], sk: 'raccolta', p: c => c.gather.fibra || 0, r: { bacche: 4 } },
  { id: 'bacche', t: 'Raccogli {n} bacche', n: [6, 10], sk: 'raccolta', p: c => c.gather.bacche || 0, r: { fibra: 4 }, need: (S, ss) => ss !== 'inverno' },
  { id: 'ferro', t: 'Estrai {n} ferro grezzo', n: [3, 6], sk: 'scavo', p: c => c.gather.ferroGrezzo || 0, r: { carneCotta: 2 }, need: (S, ss, own) => own('piccone') },
  { id: 'cammina', t: 'Cammina per {n} metri', n: [600, 1200], sk: 'vita', p: c => Math.floor(c.walked || 0), r: { bacche: 3, acqua: 1 }, step: 100 },
  { id: 'bevi', t: 'Bevi {n} volte a una fonte', n: [2, 4], sk: 'vita', p: c => c.drinks || 0, r: { erbe: 2 } },
  { id: 'caccia', t: 'Abbatti {n} animali', n: [2, 4], sk: 'caccia', p: c => Object.values(c.kill).reduce((a, b) => a + b, 0), r: { pelle: 2 } },
  { id: 'lupi', t: 'Sconfiggi {n} lupi', n: [2, 3], sk: 'lotta', p: c => c.kill.lupo || 0, r: { benda: 2 }, need: S => S.day >= 3 },
  { id: 'pesca', t: 'Pesca {n} pesci', n: [2, 4], sk: 'pesca', p: c => c.fish || 0, r: { semeGrano: 2 }, need: (S, ss, own) => own('canna') },
  { id: 'cucina', t: 'Cucina {n} piatti', n: [2, 4], sk: 'arte', p: c => ['carneCotta', 'pesceCotto', 'frittata', 'stufato', 'pane', 'patataCotta', 'zuppa', 'marmellata', 'tortaMele', 'tisana'].reduce((a, k) => a + (c.craft[k] || 0), 0), r: { legno: 5 }, need: S => S.structs.some(s => s.type === 'falo') },
  { id: 'crea', t: 'Crea {n} oggetti', n: [3, 5], sk: 'arte', p: (c, S) => S.stats.crafted, r: { corda: 2 } },
  { id: 'esplora', t: 'Esplora {n} luoghi abbandonati', t1: 'Esplora un luogo abbandonato', n: [1, 2], sk: 'vita', p: c => c.explore || 0, r: { medicina: 1 } },
  { id: 'semina', t: 'Pianta {n} semi nell\'orto', t1: 'Pianta un seme nell\'orto', n: [1, 2], sk: 'raccolta', p: c => c.planted || 0, r: { semePatata: 2 }, need: S => S.structs.some(s => s.type === 'orto') },
  { id: 'evento', t: 'Raggiungi l\'evento del giorno 📍', n: [1, 1], sk: 'vita', p: c => c.events || 0, r: { lingotto: 1 } },
];
const DAILY_BONUS = { oro: 1, stufato: 1 };       // tutte e 3 le sfide completate
// regalo del ritorno: cresce con i giorni di fila in cui giochi (giorni veri del calendario)
const STREAK_GIFTS = [
  { n: 1, r: { bacche: 3 } },
  { n: 2, r: { bacche: 3, corda: 1 } },
  { n: 3, r: { carneCotta: 2, corda: 1 } },
  { n: 4, r: { carneCotta: 2, benda: 2 } },
  { n: 5, r: { lingotto: 1, stufato: 1 } },
  { n: 6, r: { lingotto: 2, medicina: 1 } },
  { n: 7, r: { oro: 1, lingotto: 2, stufato: 1 } },
];
// eventi sulla mappa: uno per giorno di gioco, da raggiungere prima che sparisca
const EVENTS = {
  carico:   { name: 'Carico perduto', icon: '📦', verb: '📦 Apri il carico', desc: 'Una cassa caduta da un carro', loot: [{ legno: 6, corda: 2 }, { lingotto: 1, pelle: 2 }, { semeGrano: 2, semePatata: 2 }, { benda: 2, medicina: 1 }] },
  viandante:{ name: 'Viandante stanco', icon: '🧙', verb: '🧙 Aiuta il viandante', desc: 'Ha fame: dagli un cibo e ti ricompensa', want: ['bacche', 'carneCotta', 'pesceCotto', 'pane', 'patataCotta', 'stufato', 'frittata'], loot: [{ oro: 1, semeMelo: 1 }, { lingotto: 2, tintaBlu: 1 }, { oro: 2 }] },
  meteorite:{ name: 'Meteorite caduto', icon: '☄️', verb: '☄️ Scava il meteorite', desc: 'È caduta una stella! Serve il piccone', night: true, tool: 'piccone', loot: [{ ferroGrezzo: 5, oro: 1 }, { ferroGrezzo: 4, oro: 2 }] },
  alveare:  { name: 'Alveare selvatico', icon: '🍯', verb: '🍯 Prendi il miele', desc: 'Miele dolcissimo, ma le api pungono', loot: [{ miele: 3 }, { miele: 2, erbe: 2 }] },
};
const EVENT_LIFE = 0.5;   // l'evento resta per mezza giornata di gioco
for (const k in EVENTS) STRUCTS['ev_' + k] = { name: EVENTS[k].name, icon: EVENTS[k].icon, npc: true, event: k, cost: {}, desc: EVENTS[k].desc };

// Diario dell'esploratore: cosa si può scoprire, e il premio per ogni sezione completata
const DIARY = [
  { id: 'a', name: 'Animali', icon: '🐾', keys: ['coniglio', 'cinghiale', 'cervo', 'gallina', 'rana', 'mucca', 'pecora', 'granchio', 'cane', 'lupo', 'capobranco', 'orso'], reward: { pelle: 6, lingotto: 2 } },
  { id: 'n', name: 'Natura', icon: '🌳', keys: ['albero', 'pino', 'roccia', 'ferro', 'cespuglio', 'erba', 'erbe', 'sorgente', 'canne', 'fungo', 'palma', 'nido', 'cristalli'], reward: { semeMelo: 2, erbe: 4 } },
  { id: 'l', name: 'Luoghi', icon: '🗺️', keys: ['fontanella', 'rovine', 'magazzino', 'farmacia', 'rottami', 'grotta', 'miniera', 'relitto', 'forziere', 'meraviglia'], reward: { oro: 2, medicina: 2 } },
  { id: 'c', name: 'Raccolti', icon: '🧺', keys: ['bacche', 'grano', 'patata', 'melo'], reward: { tortaMele: 2 } },
  { id: 'e', name: 'Eventi', icon: '📍', keys: ['ev_carico', 'ev_viandante', 'ev_meteorite', 'ev_alveare'], reward: { oro: 2, lingotto: 2 } },
  { id: 'f', name: 'Cucina', icon: '🍳', keys: ['carneCotta', 'pesceCotto', 'frittata', 'stufato', 'pane', 'patataCotta', 'zuppa', 'marmellata', 'carneSecca', 'formaggio', 'tortaMele', 'tisana'], reward: { anello: 1 } },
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
  palma: 'legno', nido: 'raccolta', cristalli: 'scavo', forziere: 'vita', canne: 'raccolta', fungo: 'raccolta', miniera: 'scavo', erba: 'raccolta', cespuglio: 'raccolta', erbe: 'raccolta', rovine: 'vita', relitto: 'vita', grotta: 'scavo', meraviglia: 'vita', magazzino: 'vita', farmacia: 'vita',
};

// Terreno: effetti sul movimento
const TERRAINS = {
  acqua:   { name: 'Acqua', icon: '🌊', speed: 0.4 },
  bosco:   { name: 'Bosco', icon: '🌲', speed: 0.85 },
  fitto:   { name: 'Bosco fitto', icon: '🌲', speed: 0.72 },
  isola:   { name: 'Isola', icon: '🏝️', speed: 1 },
  palude:  { name: 'Palude', icon: '🐸', speed: 0.65 },
  prato:   { name: 'Prato', icon: '🌾', speed: 1 },
  sabbia:  { name: 'Spiaggia', icon: '🏖️', speed: 0.8, thirst: 1.2 },
  strada:  { name: 'Sentiero', icon: '🥾', speed: 1.15 },
  citta:   { name: 'Città', icon: '🏘️', speed: 1 },
  roccia:  { name: 'Roccia', icon: '🪨', speed: 0.8 },
  ghiaccio:{ name: 'Ghiacciaio', icon: '🧊', speed: 0.7, cold: true },
  campi:   { name: 'Campi', icon: '🌱', speed: 0.95 },
  ponte:   { name: 'Ponte', icon: '🌉', speed: 1.1 },
};

// ---------------------------------------------------------------------
// Versione del gioco e novità
const GAME_VERSION = '0.18.0';
const CHANGELOG = [
  { v: '0.18.0', t: 'Isole e piano di sopra', items: [
    'Piano di sopra: in una casa chiusa di almeno 2 quadrati costruisci la scala 🪜 e sali. Hai un altro piano grande come la casa per mobili, casse e letto, e da fuori la casa si vede più alta',
    'Cannocchiale 🔭: va al piano di sopra e una volta al giorno segna sulla mappa un’isola e un punto di riferimento',
    'Isole 🏝️ al largo di laghi e mari: palme con cocco, nidi di gabbiano, cristalli, granchi e un forziere su ognuna',
    'La zattera ora serve: in acqua alta la corrente ti ferma se nuoti. I fiumi si attraversano ancora a nuoto',
    'Zattera e barca a vela disegnate da capo, con la scia sull’acqua',
    'Sulle isole di notte i lupi non arrivano. Durante gli assedi invece sbarcano sulla spiaggia',
    'In acqua alta tornano i relitti ⚓ da esplorare',
    'Tre missioni nuove, nuove voci del diario e la bussola che indica l’isola più vicina quando hai una barca',
  ] },
  { v: '0.17.0', t: 'Un mondo da scoprire', items: [
    'Nuovi territori: bosco fitto e buio (tanto legno e funghi, ma lupi anche di giorno), palude con canne e rane, colline rocciose con miniere di ferro',
    'Punti di riferimento da scoprire: torri, mulini, querce secolari, cerchi di pietre, statue e fari. Restano sulla mappa e ti aiutano a orientarti',
    'Bussola sul bordo dello schermo: direzione di casa, del capitolo e del luogo più vicino. Tocca per andarci',
    'Primo capitolo: ripara il vecchio faro. Quando si accende tiene lontani i lupi e ci puoi viaggiare dalla mappa',
    'La casa ha il tetto: da fuori si vede chiusa (con il camino che fuma), quando entri il tetto sparisce e la vista si avvicina',
    'Mobili utili: camino, tavolo, dispensa, tappeto e finestre. Dormire in una casa accogliente ti fa imparare più in fretta il giorno dopo',
    'Ponti di legno per attraversare fiumi e laghi',
    'Raccolta più viva: schegge, alberi che cadono, oggetti che volano nello zaino',
    'Notte più leggibile: avviso prima del buio, occhi dei lupi che brillano, colpi alla porta durante gli assedi',
    'Il cane avvisa quando arrivano i lupi, trova oggetti e porta 3 spazi in più',
    'Dove passi spesso si forma un sentiero, su cui cammini più veloce',
    'Tutorial più corto: 6 passi da giocare, senza finestre da leggere',
    'Correzioni: in pianura non risulta più tutto ripido (e non rallenti), bordi dei boschi più naturali, ferro più vicino alla partenza, avvisi più piccoli',
  ] },
  { v: '0.16.1', t: 'Ritocchi al mondo', items: [
    'Tolti gli alberelli di sfondo che non si potevano raccogliere: gli alberi che vedi sono tutti veri',
    'Le costruzioni delle partite iniziate sulla vecchia mappa non finiscono più in acqua: attorno a loro c’è terra, collegata alla riva',
  ] },
  { v: '0.16.0', t: 'Mondo tutto nuovo', items: [
    'Addio mappe reali: il mondo ora è generato dal gioco, con prati, boschi, campi, laghi, fiumi, spiagge, rocce, ghiacciai e sentieri',
    'Il mondo è sempre lo stesso per la stessa partenza e cambia con le stagioni (fiori d’estate, foglie arancioni d’autunno, neve d’inverno)',
    'Risorse, animali e luoghi da esplorare nascono in base al terreno: bacche nei prati, legna nel bosco, pietra e ferro tra le rocce, sorgenti sulle rive',
    'Nuove meraviglie con nomi inventati da scoprire',
    'Casa in pixel art: pavimento in tavole di legno, pareti vere in tronchi o pietra, porta con cornice e pomello, crepe sui muri danneggiati',
    'Il gioco funziona anche senza rete: la mappa non va più scaricata',
  ] },
  { v: '0.15.0', t: 'Tutto in pixel', items: [
    'Nello stile Pixel ora sono in pixel art anche mucca, pecora, orso, gallina, cane e capobranco',
    'Pixel anche per banco, fornace, casse, letto, armadio, pollaio, stalla, orto, muri, torce, trappole, mercante, rovine, grotte e luoghi da esplorare',
    'Icone dello zaino, delle ricette e delle barre di salute, fame, sete ed energia in pixel',
    'Eventi del giorno disegnati: cassa del carico perduto, viandante col bastone, meteorite incandescente, alveare con le api',
  ] },
  { v: '0.14.0', t: 'Mondo pixel', items: [
    'Nuovo stile della mappa "Pixel" (ora è quello predefinito): prato, boschi, campi, sabbia e acqua disegnati in pixel art sopra le strade vere',
    'Alberi, abeti, cespugli, erba, rocce, falò, tettoia, tenda e i primi animali in pixel art',
    'Personaggio in pixel con i tuoi colori, capelli e vestiti; cammina a passetti',
    'Stagioni anche in pixel: foglie arancioni in autunno, neve sul terreno e sulle chiome in inverno',
    'Lo stile disegnato di prima resta nel menu ☰ (Stile della mappa: Gioco)',
    'Risolto: il gioco offline non funzionava più dopo la 0.13.0',
  ] },
  { v: '0.13.0', t: 'Ogni giorno qualcosa di nuovo', items: [
    'Sfide del giorno: 3 obiettivi nuovi a ogni alba, adatti a quello che sai già fare. Completale tutte per un premio extra 🎁',
    'Evento del giorno sulla mappa: carico perduto 📦, viandante affamato 🧙, alveare 🍯 o meteorite ☄️ di notte. Tocca il segnale arancione e il personaggio ci va da solo',
    'Giorni di fila 🔥: ogni giorno che torni a giocare ricevi un regalo, sempre più grande fino al 7° giorno',
    'Finite le missioni, in alto compare la prossima sfida del giorno',
    'Nuovo cibo: miele 🍯. Nuova sezione del diario: Eventi',
    'Avvisi più ordinati: massimo due alla volta, e col pannello aperto scendono in basso',
  ] },
  { v: '0.12.0', t: 'Casa vera', items: [
    'Pavimento a griglia: quadrati di 16 m che si agganciano tra loro e formano le stanze',
    'Muri e porte vicino al pavimento si attaccano da soli ai lati ancora aperti',
    'Casa riconosciuta: pavimento chiuso su tutti i lati con almeno una porta. Dentro niente freddo né pioggia, guarisci e riposi il doppio, i fuochi non si spengono',
    'Porta vera: tu passi, gli animali no. Toccala per spalancarla o chiuderla',
    'Non si passa più attraverso i muri; a porte chiuse i lupi devono abbattere un muro per entrare',
    'Nuova missione: costruisci una casa 🏠',
  ] },
  { v: '0.11.1', t: 'Correzioni', items: [
    'Risolto: toccando il mercante il gioco si bloccava',
    'Se capita un errore il gioco non si blocca più: avvisa e continua',
    'Punti talento più chiari: la ⭐ su Inventario porta dritta ai talenti da sbloccare, con un pallino rosso sulla scheda Abilità',
  ] },
  { v: '0.11.0', t: 'Nuova mappa', items: [
    'Mappa vettoriale del gioco (MapLibre + OpenFreeMap): nitida a ogni zoom, colori in tema natura, nomi in italiano',
    'I colori della mappa cambiano con le stagioni (estate più secca, autunno dorato, inverno innevato)',
    'Il terreno (acqua, bosco, strade, città) si legge dalla mappa stessa: niente più immagini scaricate in più',
    'Anche la mappa del mondo è vettoriale; offline restano salvate le zone già viste',
    'Se il telefono non la supporta o la rete non risponde, si passa da soli alla mappa a immagini',
    'Gli stili a immagini (Natura, Classica, Chiara, Rilievi) restano nel menu',
  ] },
  { v: '0.10.0', t: 'Fattoria, casa e scoperte', items: [
    'Agricoltura: nell\'orto pianti grano, patate, un melo o bacche; annaffia (anche con la borraccia) e concima col cibo marcio; le stagioni contano',
    'Cucina: pane, zuppa, patate al forno, marmellata, carne secca, formaggio, torta di mele; il cibo fresco va a male (nelle casse dura di più)',
    'Malattie: carne cruda, cibo marcio e acqua di sorgente possono farti ammalare; si guarisce con tisana 🍵 o medicina 💊',
    'Grotte in montagna 🕳️ con oro e cristalli: serve la lanterna, attento ai pipistrelli',
    'Luoghi famosi reali 🏆 (monumenti e attrazioni da OpenStreetMap/Wikidata) con cimeli da collezionare',
    'Animali da fattoria: mucche (2 corde) e pecore; la stalla dà latte e lana',
    'Casa: letto (+50 salute), pavimento, porta, armadio',
    'Diario dell\'esploratore 📖 con premi per ogni sezione completa',
    'Viaggio rapido ⚡ tra tende e letti dalla mappa del mondo',
    'Nuovi vestiti (maglione, berretto, cappello da esploratore, scarponi da montagna, anello) e tinture 🎨 per cambiare colore',
    'Menu: stile della mappa (Natura, Classica, Chiara, Rilievi), pulsanti grandi, modalità mancini',
    'Offline: la mappa già vista resta salvata sul telefono',
  ] },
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
  { give: { oro: 2 }, get: { cappelloEsp: 1 } },
  { give: { oro: 3 }, get: { stivaliMonte: 1 } },
  { give: { cristallo: 1 }, get: { lingotto: 4 } },
  { give: { lana: 4 }, get: { pelle: 3 } },
  { give: { cimelio: 1 }, get: { oro: 2, medicina: 1 } },
  { give: { grano: 8 }, get: { semeMelo: 1 } },
];
const MERCHANT_EVERY = 3;

// Tutorial giocato: poche cose, si completa facendole (hint = pulsante che lampeggia)
const TUTORIAL = [
  { t: '👋 Trascina la levetta per camminare', done: c => (c.walked || 0) >= 12 },
  { t: '🌿 Segui la freccia e raccogli l\'erba alta', find: 'erba', done: c => (c.gather.fibra || 0) >= 3 },
  { t: '🌳 Ora un albero: serve legno', find: 'albero', done: c => (c.gather.legno || 0) >= 4 },
  { t: '🪨 Due pietre e puoi fare un\'ascia', find: 'roccia', done: c => (c.gather.pietra || 0) >= 2 },
  { t: S => (S.inv.corda ? '🪓 Ora crea l\'ascia di pietra' : '🔨 Apri Crea: prima la corda, poi l\'ascia'), hint: 'craft', done: (c, S) => own(S, 'ascia') },
  { t: S => ((S.inv.legno || 0) >= 5 && (S.inv.pietra || 0) >= 3 ? '🔥 Apri Costruisci e accendi un falò' : '🔥 Per il falò servono 5 legno e 3 pietre'), hint: 'build', ready: S => (S.inv.legno || 0) >= 5 && (S.inv.pietra || 0) >= 3, done: c => (c.build.falo || 0) >= 1 },
];

// Capitolo: una storia che dura qualche giorno e cambia il mondo
const CHAPTER = [
  { t: 'Si dice che sulla riva ci sia un faro spento. Raggiungilo.' },
  { t: 'Porta i materiali per riparare muri e scala. Puoi consegnarli un po\' alla volta.', need: { pietra: 40, legno: 30 } },
  { t: 'La lente è sparita: cercala nella grotta segnata sulla mappa.' },
  { t: 'Rimonta la lente: serve ferro per il supporto.', need: { lingotto: 6 } },
];
const CHAPTER_REWARD = { oro: 5, cristallo: 2, stufato: 2 };
for (const k of ['lm_faro', 'lm_faroAcceso']) STRUCTS[k] = { name: k === 'lm_faro' ? 'Vecchio faro' : 'Faro acceso', icon: '🗼', npc: true, chapter: true, cost: {}, desc: '' };
