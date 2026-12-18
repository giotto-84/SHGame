// Terreno: tipo di suolo e altitudine dal mondo generato (gen.js). Sempre pronto, anche offline.
'use strict';
const TERRAIN = (() => {
  const at = p => GEN.at(p);
  const isWater = p => at(p) === 'acqua';
  const relief = p => GEN.relief(p);
  return { at, isWater, relief };
})();
