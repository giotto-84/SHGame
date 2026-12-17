// Mappa vettoriale del gioco (MapLibre + OpenFreeMap, gratis e senza chiavi).
// Colori in tema natura, nomi in italiano, cambiano con le stagioni.
'use strict';
const MAPSTYLE = (() => {
  const SRC = 'https://tiles.openfreemap.org/planet';
  const ATTR = '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';
  const FONT = ['Noto Sans Regular'], BOLD = ['Noto Sans Bold'], ITAL = ['Noto Sans Italic'];
  const NAME = ['coalesce', ['get', 'name:it'], ['get', 'name:latin'], ['get', 'name']];

  // colori base (primavera) e varianti per stagione
  const BASE = {
    land: '#e3ead0', grass: '#cbe2a6', wood: '#9cc887', woodLine: '#86b673', farm: '#e9e6c2', sand: '#f2e2ae',
    rock: '#d5cfc2', ice: '#eef4f5', wetland: '#c2dcc0', park: '#c2df9e', city: '#e5e0d4', industry: '#ddd6cd',
    water: '#86c4e3', waterLine: '#6aa9cc', building: '#d6cbbc', buildingLine: '#c0b2a1',
  };
  const SEASON = {
    primavera: {},
    estate: { grass: '#d6e09c', land: '#e8e9c9', park: '#cbe0a0', farm: '#efe3b0' },
    autunno: { grass: '#dcd9a0', wood: '#bfb26a', woodLine: '#a99a52', park: '#d2d39a', farm: '#e9dcb4', land: '#e8e5cc' },
    inverno: { grass: '#e2ebe6', wood: '#b4cbbd', woodLine: '#9db7a9', park: '#dbe7df', farm: '#eef0ea', land: '#eef1ec', water: '#9cc8de' },
  };
  const ROADC = { major: '#fff5d6', majorCase: '#d6bd86', fast: '#f6d38c', fastCase: '#c49c4c', minor: '#fdfaf2', minorCase: '#d7ccb8', path: '#b8956a', rail: '#a99f92' };
  const w = (...stops) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops];

  // versione pixel art: il terreno usa le texture disegnate in pixel.js
  const PX = {
    land: 'grass', 'lc-farm': 'farm', 'lc-grass': 'meadow', 'lc-wetland': 'wet', 'lc-sand': 'sand', 'lc-rock': 'rock',
    'lu-city': 'city', 'lu-industry': 'city', 'lu-green': 'meadow', park: 'meadow', 'lc-wood': 'forest', water: 'water', building: 'build',
  };
  const PXROAD = { major: '#b08a58', majorCase: '#6e5232', fast: '#a07c4c', fastCase: '#5e4428', minor: '#a6814f', minorCase: '#6e5232', path: '#9a774a', rail: '#5a4a3a' };
  function style(season = 'primavera', pixel = false) {
    const st = baseStyle(season, pixel);
    if (!pixel) return st;
    const pat = k => `px-${k}-${season}`;
    for (const l of st.layers) {
      const k = PX[l.id];
      if (k && l.type === 'background') l.paint = { 'background-color': PIX.base(k, season), 'background-pattern': pat(k) };
      else if (k) l.paint = { 'fill-pattern': pat(k), ...(l.id === 'building' ? { 'fill-opacity': l.paint['fill-opacity'] } : {}), ...(l.id === 'lu-city' ? { 'fill-opacity': 0.85 } : {}) };
      if (l.id === 'building') st.layers.splice(st.layers.indexOf(l) + 1, 0, { id: 'building-edge', type: 'line', source: 'omt', 'source-layer': 'building', minzoom: 15, paint: { 'line-color': '#3a2a1e', 'line-width': 2 } });
      if (l.id === 'waterway') l.paint['line-color'] = season === 'inverno' ? '#5a8db5' : '#3f7fb2';
      if (l.id === 'lc-ice') l.paint['fill-color'] = '#e8eff2';
      if (l.type === 'symbol') { l.paint['text-halo-color'] = 'rgba(30,40,25,.85)'; l.paint['text-color'] = '#f4efdc'; }
      if (l.id === 'road-path') { delete l.paint['line-dasharray']; l.paint['line-width'] = w(14, 1, 18, 5); }
    }
    return st;
  }
  function baseStyle(season = 'primavera', pixel = false) {
    const ROAD = pixel ? PXROAD : ROADC;
    const C = { ...BASE, ...(SEASON[season] || {}) };
    const lc = cls => ['==', ['get', 'class'], cls];
    const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
    const road = (id, classes, color, casing, width, extra = {}) => [
      { id: id + '-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: extra.minzoom || 5,
        filter: ['all', ['match', ['get', 'class'], classes, true, false], notTunnel],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': casing, 'line-width': w(...width.map((v, i) => i % 2 ? v + 2 : v)) } },
      { id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: extra.minzoom || 5,
        filter: ['all', ['match', ['get', 'class'], classes, true, false], notTunnel],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': color, 'line-width': w(...width) } },
    ];
    return {
      version: 8,
      name: 'SHGame',
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: { omt: { type: 'vector', url: SRC, attribution: ATTR } },
      layers: [
        { id: 'land', type: 'background', paint: { 'background-color': C.land } },
        { id: 'lc-farm', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: lc('farmland'), paint: { 'fill-color': C.farm } },
        { id: 'lc-grass', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: lc('grass'), paint: { 'fill-color': C.grass } },
        { id: 'lc-wetland', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: lc('wetland'), paint: { 'fill-color': C.wetland } },
        { id: 'lc-sand', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: lc('sand'), paint: { 'fill-color': C.sand } },
        { id: 'lc-rock', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: lc('rock'), paint: { 'fill-color': C.rock } },
        { id: 'lc-ice', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: lc('ice'), paint: { 'fill-color': C.ice } },
        { id: 'lu-city', type: 'fill', source: 'omt', 'source-layer': 'landuse',
          filter: ['match', ['get', 'class'], ['residential', 'suburb', 'neighbourhood', 'commercial', 'retail', 'school', 'hospital', 'university', 'college', 'kindergarten'], true, false],
          paint: { 'fill-color': C.city, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 15, 1] } },
        { id: 'lu-industry', type: 'fill', source: 'omt', 'source-layer': 'landuse',
          filter: ['match', ['get', 'class'], ['industrial', 'garages', 'railway', 'military', 'quarry'], true, false], paint: { 'fill-color': C.industry } },
        { id: 'lu-green', type: 'fill', source: 'omt', 'source-layer': 'landuse',
          filter: ['match', ['get', 'class'], ['cemetery', 'pitch', 'stadium', 'playground', 'zoo', 'theme_park'], true, false], paint: { 'fill-color': C.park } },
        { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.park, 'fill-opacity': 0.75 } },
        { id: 'lc-wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: lc('wood'),
          paint: { 'fill-color': C.wood, 'fill-outline-color': C.woodLine } },
        { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', filter: notTunnel,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': C.water, 'line-width': w(10, ['match', ['get', 'class'], 'river', 1, 0.3], 14, ['match', ['get', 'class'], 'river', 4, 1], 18, ['match', ['get', 'class'], 'river', 22, 6]) } },
        { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', filter: notTunnel,
          paint: { 'fill-color': C.water, 'fill-outline-color': C.waterLine } },
        { id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14,
          paint: { 'fill-color': C.building, 'fill-outline-color': C.buildingLine, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 0.9] } },
        { id: 'road-path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 13,
          filter: ['all', ['match', ['get', 'class'], ['path', 'track'], true, false], notTunnel],
          layout: { 'line-cap': 'round' }, paint: { 'line-color': ROAD.path, 'line-width': w(14, 0.8, 18, 2.4), 'line-dasharray': [2, 1.5] } },
        { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11,
          filter: ['all', ['match', ['get', 'class'], ['rail', 'transit'], true, false], notTunnel],
          paint: { 'line-color': ROAD.rail, 'line-width': w(12, 1, 18, 3), 'line-dasharray': [3, 2] } },
        ...road('road-minor', ['minor', 'service'], ROAD.minor, ROAD.minorCase, [12, 0.5, 15, 3, 18, 14], { minzoom: 12 }),
        ...road('road-major', ['primary', 'secondary', 'tertiary'], ROAD.major, ROAD.majorCase, [8, 0.6, 13, 2.5, 18, 20]),
        ...road('road-fast', ['motorway', 'trunk'], ROAD.fast, ROAD.fastCase, [6, 0.8, 12, 2.5, 18, 22]),
        ...['Point', 'LineString'].map(g => ({ id: 'water-name-' + g, type: 'symbol', source: 'omt', 'source-layer': 'water_name',
          filter: ['==', ['geometry-type'], g],
          layout: { 'text-field': NAME, 'text-font': ITAL, 'text-size': 13, 'symbol-placement': g === 'Point' ? 'point' : 'line' },
          paint: { 'text-color': '#2f6f8f', 'text-halo-color': '#eef6fa', 'text-halo-width': 1.4 } })),
        { id: 'road-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 15,
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': 11, 'symbol-placement': 'line', 'text-max-angle': 30 },
          paint: { 'text-color': '#6b5a43', 'text-halo-color': '#fbf7ec', 'text-halo-width': 1.4 } },
        { id: 'peak', type: 'symbol', source: 'omt', 'source-layer': 'mountain_peak', minzoom: 11,
          layout: { 'text-field': ['concat', '▲ ', NAME], 'text-font': FONT, 'text-size': 11, 'text-anchor': 'top' },
          paint: { 'text-color': '#6b4c2e', 'text-halo-color': '#f6f1e3', 'text-halo-width': 1.4 } },
        { id: 'place', type: 'symbol', source: 'omt', 'source-layer': 'place',
          filter: ['match', ['get', 'class'], ['city', 'town', 'village', 'suburb', 'quarter', 'hamlet', 'neighbourhood'], true, false],
          layout: { 'text-field': NAME, 'text-font': BOLD, 'text-max-width': 8,
            'text-size': ['match', ['get', 'class'], 'city', 18, 'town', 15, 'village', 13, 12],
            'text-transform': ['match', ['get', 'class'], ['suburb', 'quarter'], 'uppercase', 'none'], 'text-letter-spacing': 0.04 },
          paint: { 'text-color': '#33452c', 'text-halo-color': '#f4efdf', 'text-halo-width': 1.8 } },
      ],
    };
  }

  // tipo di terreno dalle forme della mappa (il livello più in alto vince)
  const TERR = [
    [/^water|^waterway$/, 'acqua'], [/^road-|^rail$/, 'strada'], [/^building$/, 'citta'], [/^lu-city$|^lu-industry$/, 'citta'],
    [/^lc-wood$/, 'bosco'], [/^lc-sand$/, 'sabbia'], [/^lc-rock$/, 'roccia'], [/^lc-ice$/, 'ghiaccio'], [/^lc-farm$/, 'campi'],
    [/^lc-grass$|^lc-wetland$|^park$|^lu-green$/, 'prato'],
  ];
  const QUERY = ['water', 'waterway', 'road-path', 'rail', 'road-minor', 'road-major', 'road-fast', 'building', 'lu-city', 'lu-industry',
    'lc-wood', 'lc-sand', 'lc-rock', 'lc-ice', 'lc-farm', 'lc-grass', 'lc-wetland', 'park', 'lu-green'];
  function terrainAt(gl, p) {
    if (!gl || !gl.isStyleLoaded() || !gl.areTilesLoaded()) return undefined;
    const pt = gl.project([p.lng, p.lat]);
    const c = gl.getCanvas(), W = c.clientWidth, H = c.clientHeight;
    if (pt.x < 0 || pt.y < 0 || pt.x > W || pt.y > H) return undefined;
    const fs = gl.queryRenderedFeatures([pt.x, pt.y], { layers: QUERY });
    for (const f of fs) for (const [re, t] of TERR) if (re.test(f.layer.id)) return t;
    return 'prato';
  }
  return { style, terrainAt, ATTR };
})();
