// Grafica disegnata (SVG piatti, 64x64): uguale su tutti i telefoni.
'use strict';

const ART = (() => {
  const O = 'stroke="#243320" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const sh = (rx = 16) => `<ellipse cx="32" cy="57" rx="${rx}" ry="4" fill="#000" opacity=".18"/>`;
  const log = (x, y, w, r = 0) => `<g transform="rotate(${r} ${x + w / 2} ${y + 4})"><rect x="${x}" y="${y}" width="${w}" height="8" rx="4" fill="#8a5a35" ${O}/><circle cx="${x + w - 4}" cy="${y + 4}" r="3" fill="#c99a62"/></g>`;
  const flame = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="flame"><path d="M0 0c-8-6-6-14 0-22 2 6 8 8 6 15 3-2 3-5 3-7 4 6 2 14-9 14z" fill="#f08a2c" ${O}/><path d="M0-3c-4-3-3-8 0-12 1 4 5 5 3 9z" fill="#ffd34d"/></g></g>`;

  const A = {
    // ---- risorse ----
    albero: `${sh(14)}<rect x="28" y="36" width="8" height="20" rx="2" fill="#7a5233" ${O}/>
      <circle cx="20" cy="31" r="11" fill="#4f8a3c" ${O}/><circle cx="44" cy="31" r="11" fill="#4f8a3c" ${O}/>
      <circle cx="32" cy="22" r="15" fill="#5d9a44" ${O}/><circle cx="27" cy="17" r="5" fill="#7fbf5c"/>`,
    pino: `${sh(12)}<rect x="29" y="44" width="6" height="12" fill="#7a5233" ${O}/>
      <path d="M32 4 18 26h7L13 42h12L10 48h44L39 42h12L39 26h7z" fill="#2f6b3a" ${O}/><path d="M32 8 24 22h6z" fill="#4a8c4f"/>`,
    roccia: `${sh(18)}<path d="M12 52 16 34 26 24 40 22 50 32 54 52z" fill="#8d949a" ${O}/>
      <path d="M26 24 32 36 16 34zM40 22 50 32 36 34z" fill="#b5bcc0"/><path d="M32 36 54 52H12z" fill="#757c82" opacity=".6"/>`,
    ferro: `${sh(18)}<path d="M12 52 16 34 26 24 40 22 50 32 54 52z" fill="#7a7f86" ${O}/>
      <path d="M26 24 32 36 16 34z" fill="#a3a9ae"/><circle cx="24" cy="44" r="4" fill="#c8682f"/><circle cx="40" cy="38" r="3" fill="#d98b45"/><circle cx="42" cy="48" r="3.5" fill="#b75a26"/>`,
    erba: `${sh(14)}<g fill="#6aab47" ${O}><path d="M20 56c0-14-6-22-8-26 6 4 12 12 12 26z"/><path d="M30 56c0-18 2-30 4-38 2 10 2 24 0 38z"/>
      <path d="M38 56c2-14 8-22 14-26-4 8-8 16-8 26z"/><path d="M26 56c-2-10 0-16 2-20 2 6 2 12 2 20z" fill="#8cc95f"/></g>`,
    cespuglio: `${sh(17)}<circle cx="22" cy="42" r="11" fill="#3f7d3a" ${O}/><circle cx="42" cy="42" r="11" fill="#3f7d3a" ${O}/>
      <circle cx="32" cy="34" r="13" fill="#4d8f42" ${O}/><g fill="#4b5bd6" stroke="#1d2566" stroke-width="1.5">
      <circle cx="26" cy="34" r="3.5"/><circle cx="38" cy="30" r="3.5"/><circle cx="34" cy="42" r="3.5"/><circle cx="20" cy="44" r="3"/><circle cx="45" cy="43" r="3"/></g>`,
    sorgente: `<ellipse cx="32" cy="44" rx="24" ry="12" fill="#4aa3df" ${O}/><ellipse cx="28" cy="41" rx="12" ry="5" fill="#7cc3ef"/>
      <path d="M40 46c3 1 6 1 8-1" stroke="#d8f0ff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    fontanella: `${sh(10)}<rect x="24" y="18" width="16" height="38" rx="3" fill="#2f5d3a" ${O}/><rect x="22" y="14" width="20" height="7" rx="3" fill="#3f7a4c" ${O}/>
      <path d="M24 30h-6v5" fill="none" ${O}/><path d="M18 36c0 6-1 12-2 18" stroke="#6cc0f0" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    rovine: `${sh(20)}<rect x="12" y="46" width="40" height="8" fill="#cfc2a3" ${O}/>
      <rect x="15" y="18" width="9" height="28" fill="#e3d8bc" ${O}/><path d="M38 46V28l4-6 5 4v20z" fill="#e3d8bc" ${O}/>
      <rect x="13" y="14" width="13" height="5" fill="#cfc2a3" ${O}/><path d="M18 22v20M21 22v20" stroke="#bfae8a" stroke-width="1.5"/>`,
    magazzino: `${sh(20)}<rect x="12" y="26" width="40" height="30" fill="#c9a57b" ${O}/><path d="M8 28 32 12l24 16" fill="none" ${O}/>
      <path d="M8 28 32 12l12 8-6 4z" fill="#8f5f3b" ${O}/><rect x="18" y="34" width="12" height="10" fill="#5a4a3a" ${O}/>
      <path d="M17 36l14 6M17 42l14-6" stroke="#a37d55" stroke-width="2.5"/><rect x="36" y="38" width="10" height="18" fill="#7a5a3e" ${O}/>`,
    farmacia: `${sh(20)}<rect x="12" y="24" width="40" height="32" fill="#e8e3d6" ${O}/><rect x="10" y="20" width="44" height="6" fill="#b9b2a1" ${O}/>
      <rect x="24" y="30" width="16" height="16" rx="2" fill="#3aa35a" ${O}/><path d="M32 33v10M27 38h10" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`,
    rottami: `${sh(20)}<path d="M10 54 18 40l12 4 8-10 16 20z" fill="#8a7a6a" ${O}/>
      <circle cx="24" cy="38" r="7" fill="#9aa0a6" ${O}/><circle cx="24" cy="38" r="2.5" fill="#243320"/>
      <rect x="34" y="34" width="16" height="6" rx="1" fill="#b4602f" ${O} transform="rotate(-25 42 37)"/><path d="M14 50h10" ${O}/>`,

    // ---- animali (guardano a sinistra) ----
    coniglio: `${sh(12)}<ellipse cx="36" cy="44" rx="14" ry="10" fill="#e9e4dc" ${O}/><circle cx="22" cy="38" r="8" fill="#e9e4dc" ${O}/>
      <path d="M20 31c-2-10 0-16 3-17 2 4 2 10 1 17M25 31c1-9 4-14 7-14 1 4-1 10-4 15" fill="#e9e4dc" ${O}/>
      <circle cx="19" cy="37" r="1.8" fill="#243320"/><circle cx="50" cy="42" r="4" fill="#fff" ${O}/><path d="M28 53h4M42 53h4" ${O}/>`,
    cinghiale: `${sh(18)}<ellipse cx="36" cy="40" rx="18" ry="12" fill="#5c4130" ${O}/><path d="M24 32 10 38l2 8 14 2z" fill="#6b4c38" ${O}/>
      <path d="M26 30l2-6 4 5" fill="#5c4130" ${O}/><circle cx="18" cy="38" r="1.8" fill="#fff"/><path d="M12 45c-2 0-4-3-3-6" stroke="#f3ead8" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M26 50v6M34 51v5M42 51v5M48 49v6" ${O}/><path d="M30 28c4-3 10-3 14 0" stroke="#3b281c" stroke-width="3" fill="none"/>`,
    lupo: `${sh(18)}<path d="M50 36c6-2 9-6 10-10-1 8-4 12-10 14" fill="#7d838a" ${O}/><ellipse cx="36" cy="40" rx="16" ry="9" fill="#8e959c" ${O}/>
      <path d="M24 34 10 40l4 6 12-2z" fill="#9aa1a8" ${O}/><path d="M18 34l1-8 5 6M23 33l3-7 3 7" fill="#8e959c" ${O}/>
      <circle cx="17" cy="38" r="1.8" fill="#243320"/><path d="M26 48v8M32 49v7M42 49v7M48 47v8" ${O}/><circle cx="11" cy="41" r="1.5" fill="#243320"/>`,
    capobranco: `${sh(20)}<path d="M50 34c6-2 9-6 10-10-1 8-4 12-10 14" fill="#4a4f55" ${O}/><ellipse cx="36" cy="40" rx="17" ry="10" fill="#565c63" ${O}/>
      <path d="M24 33 9 40l4 6 13-2z" fill="#62686f" ${O}/><path d="M17 34l1-9 5 6M22 33l3-8 3 7" fill="#565c63" ${O}/>
      <circle cx="17" cy="38" r="2.2" fill="#ff3b30"/><path d="M20 35l4 5" stroke="#d9d9d9" stroke-width="1.5"/>
      <path d="M26 49v8M32 50v7M42 50v7M48 48v8" ${O}/><circle cx="10" cy="41" r="1.5" fill="#243320"/>`,
    cervo: `${sh(16)}<ellipse cx="38" cy="38" rx="15" ry="9" fill="#a8703f" ${O}/><path d="M26 34 20 18l-6 2 4 14z" fill="#a8703f" ${O}/>
      <ellipse cx="15" cy="20" rx="7" ry="5" fill="#b57c48" ${O}/><path d="M16 15l-4-9M14 10l-5-2M19 15l4-9M21 10l5-1" stroke="#6b4a2a" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="12" cy="19" r="1.5" fill="#243320"/><path d="M28 46v10M34 47v9M44 47v9M50 45v10" ${O}/><circle cx="52" cy="34" r="3" fill="#f3ead8"/>`,
    orso: `${sh(22)}<ellipse cx="36" cy="38" rx="20" ry="14" fill="#5a3a24" ${O}/><circle cx="16" cy="34" r="10" fill="#644128" ${O}/>
      <circle cx="13" cy="25" r="3.5" fill="#644128" ${O}/><circle cx="22" cy="25" r="3.5" fill="#644128" ${O}/>
      <ellipse cx="10" cy="37" rx="4" ry="3" fill="#a07a58"/><circle cx="8" cy="36" r="1.5" fill="#243320"/><circle cx="14" cy="32" r="1.6" fill="#243320"/>
      <path d="M22 50v6M30 51v5M44 51v5M52 48v7" stroke="#243320" stroke-width="5" stroke-linecap="round"/>`,
    gallina: `${sh(11)}<ellipse cx="34" cy="42" rx="12" ry="10" fill="#f5f1e8" ${O}/><path d="M44 38c6-6 8-2 8 4-2 0-5-1-8 0" fill="#f5f1e8" ${O}/>
      <circle cx="24" cy="30" r="7" fill="#f5f1e8" ${O}/><path d="M21 23c1-3 3-3 4-1 1-2 3-2 4 1z" fill="#e0412f"/><path d="M17 30l-5 2 5 2z" fill="#f2b636" ${O}/>
      <circle cx="22" cy="29" r="1.4" fill="#243320"/><path d="M22 35c-1 3 0 5 1 5" stroke="#e0412f" stroke-width="2.5" fill="none"/><path d="M30 52v4M38 52v4" stroke="#f2b636" stroke-width="2.5"/>`,

    // ---- strutture ----
    falo: `${sh(16)}${log(14, 46, 36, -12)}${log(14, 46, 36, 12)}<g fill="#8d949a" ${O}><circle cx="14" cy="52" r="4"/><circle cx="50" cy="52" r="4"/><circle cx="32" cy="55" r="4"/></g>${flame(32, 46, 1.25)}`,
    banco: `${sh(20)}<rect x="8" y="28" width="48" height="8" fill="#a06a3c" ${O}/><path d="M12 36v18M52 36v18M14 46h36" ${O}/>
      <path d="M18 28 30 16l4 4-10 8" fill="#b6bcc0" ${O}/><rect x="38" y="20" width="12" height="8" fill="#7a5233" ${O}/><path d="M42 20v-4h4v4" fill="#8d949a" ${O}/>`,
    fornace: `${sh(20)}<path d="M10 56V36c0-14 10-22 22-22s22 8 22 22v20z" fill="#9b8f84" ${O}/><path d="M14 30h36M12 42h40M22 18v12M40 18v12M30 30v12" stroke="#7d7268" stroke-width="2"/>
      <path d="M24 56V46a8 8 0 0 1 16 0v10z" fill="#3a2a22" ${O}/>${flame(32, 55, 0.6)}<rect x="40" y="6" width="7" height="12" fill="#7d7268" ${O}/>`,
    cassa: `${sh(18)}<rect x="12" y="28" width="40" height="26" rx="2" fill="#a8743f" ${O}/><path d="M12 36h40" ${O}/>
      <path d="M12 28c0-8 40-8 40 0" fill="#bb8550" ${O}/><rect x="28" y="32" width="8" height="8" rx="1" fill="#e1b545" ${O}/><path d="M20 28v26M44 28v26" stroke="#7a5233" stroke-width="2"/>`,
    tenda: `${sh(22)}<path d="M6 54 32 12l26 42z" fill="#5e8a4a" ${O}/><path d="M32 12 44 54H20z" fill="#3f6a33" ${O}/><path d="M32 30 38 54H26z" fill="#2a3a22"/><path d="M32 12v-4" ${O}/>`,
    tettoia: `${sh(22)}<path d="M8 24h48l-6-10H14z" fill="#b48a4e" ${O}/><path d="M12 24v32M52 24v32" stroke="#7a5233" stroke-width="4" stroke-linecap="round"/>
      <path d="M14 20h36M18 16h28" stroke="#8f6a38" stroke-width="2"/>`,
    pollaio: `${sh(20)}<rect x="14" y="28" width="36" height="22" fill="#c58c52" ${O}/><path d="M10 30 32 14l22 16z" fill="#a0522d" ${O}/>
      <path d="M28 50V40a4 4 0 0 1 8 0v10z" fill="#3a2a22" ${O}/><path d="M14 50l-4 6M50 50l4 6M18 36h6M40 36h6" ${O}/><circle cx="46" cy="22" r="3" fill="#f5f1e8" ${O}/>`,
    orto: `<rect x="6" y="34" width="52" height="20" rx="3" fill="#7b5235" ${O}/><path d="M10 42h44M10 48h44" stroke="#5e3d26" stroke-width="2"/>
      <g fill="#6aab47" ${O}><path d="M16 40c-4-6-2-10 0-12 2 4 2 8 0 12zM16 40c4-5 8-5 10-4-3 3-6 4-10 4z"/>
      <path d="M32 40c-4-6-2-10 0-12 2 4 2 8 0 12zM32 40c4-5 8-5 10-4-3 3-6 4-10 4z"/><path d="M48 40c-4-6-2-10 0-12 2 4 2 8 0 12z"/></g>
      <circle cx="44" cy="37" r="2.5" fill="#4b5bd6"/>`,
    torcia: `${sh(6)}<path d="M32 56V26" stroke="#7a5233" stroke-width="5" stroke-linecap="round"/><path d="M28 26h8" stroke="#b6bcc0" stroke-width="4"/>${flame(32, 24, 0.8)}`,
    recinto: `${sh(22)}<g fill="#b4875a" ${O}><path d="M10 56V26l4-4 4 4v30zM28 56V26l4-4 4 4v30zM46 56V26l4-4 4 4v30z"/></g><path d="M8 34h48M8 46h48" stroke="#8a5a35" stroke-width="4" stroke-linecap="round"/>`,
    muro: `${sh(22)}<g fill="#9a6a3e" ${O}><path d="M8 56V18l4-6 4 6v38zM18 56V14l4-6 4 6v42zM28 56V18l4-6 4 6v38zM38 56V14l4-6 4 6v42zM48 56V18l4-6 4 6v38z"/></g>
      <path d="M6 30h52M6 46h52" stroke="#6b4527" stroke-width="3" stroke-linecap="round"/>`,
    muroPietra: `${sh(22)}<rect x="6" y="18" width="52" height="38" fill="#a7a39b" ${O}/><path d="M6 31h52M6 44h52M20 18v13M38 18v13M12 31v13M30 31v13M48 31v13M22 44v12M42 44v12" stroke="#6f6b64" stroke-width="2"/>
      <rect x="6" y="12" width="12" height="7" fill="#a7a39b" ${O}/><rect x="26" y="12" width="12" height="7" fill="#a7a39b" ${O}/><rect x="46" y="12" width="12" height="7" fill="#a7a39b" ${O}/>`,
    trappola: `<ellipse cx="32" cy="50" rx="24" ry="7" fill="#6b4c38" ${O}/><g fill="#c9c3b5" ${O}><path d="M14 50l3-16 3 16zM24 52l3-20 3 20zM34 52l3-20 3 20zM44 50l3-16 3 16z"/></g>`,

    // ---- interfaccia ----
    heart: `<path d="M32 54C14 42 6 32 6 22a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 10-8 20-26 32z" fill="#d64b3c" ${O}/><circle cx="20" cy="20" r="4" fill="#f08a7c"/>`,
    bolt: `<path d="M36 4 12 36h16l-4 24 26-34H34z" fill="#e8c52c" ${O}/>`,
    // ---- giocatore ----
    player: `${sh(12)}<rect x="34" y="26" width="12" height="16" rx="3" fill="#8a5a35" ${O}/>
      <path d="M24 42h16v12h-6v-6h-4v6h-6z" fill="#3b4a5a" ${O}/><rect x="22" y="26" width="20" height="18" rx="6" fill="#5e8a4a" ${O}/>
      <circle cx="31" cy="18" r="9" fill="#f0c9a0" ${O}/><path d="M22 18c0-8 5-12 10-12s10 4 10 10c-4-2-8-2-12-1-3 1-6 2-8 3z" fill="#3f6a33" ${O}/>
      <circle cx="27" cy="19" r="1.6" fill="#243320"/><path d="M24 34l-4 8" stroke="#f0c9a0" stroke-width="5" stroke-linecap="round"/>`,
    // ---- 0.10: fattoria, grotte, casa ----
    mucca: `${sh(20)}<g ${O}><rect x="14" y="40" width="5" height="14" fill="#f3ead8"/><rect x="40" y="40" width="5" height="14" fill="#f3ead8"/>
      <rect x="10" y="26" width="38" height="20" rx="9" fill="#f3ead8"/></g><path d="M18 28c4 2 6 8 2 12-3-2-6-6-2-12zM34 38c3-4 8-4 10 0-3 3-7 3-10 0z" fill="#3b3b3b"/>
      <rect x="44" y="20" width="14" height="16" rx="6" fill="#f3ead8" ${O}/><rect x="47" y="30" width="11" height="7" rx="3.5" fill="#e8a8a0" ${O}/>
      <path d="M46 20l-3-5M56 20l3-5" ${O}/><circle cx="53" cy="25" r="1.5" fill="#243320"/><path d="M10 32c-4 2-5 8-3 12" fill="none" ${O}/>`,
    pecora: `${sh(17)}<path d="M18 44v10M26 46v8M38 46v8M44 44v10" ${O}/>
      <g fill="#f8f4ea" ${O}><circle cx="20" cy="34" r="8"/><circle cx="30" cy="30" r="9"/><circle cx="40" cy="34" r="8"/><circle cx="30" cy="40" r="9"/><circle cx="20" cy="41" r="6"/><circle cx="40" cy="41" r="6"/></g>
      <ellipse cx="50" cy="30" rx="6" ry="7.5" fill="#3b3b3b" ${O}/><circle cx="52" cy="28" r="1.3" fill="#fff"/><path d="M45 26c-3-1-5 0-6 2" stroke="#3b3b3b" stroke-width="3" fill="none"/>`,
    erbe: `${sh(12)}<g ${O}><path d="M32 56V30" fill="none"/><path d="M32 40c-8 0-12-6-12-10 6 0 12 4 12 10zM32 34c8 0 12-6 12-10-6 0-12 4-12 10zM32 46c-6 2-12 0-14-4 6-2 12 0 14 4z" fill="#5aa86b"/></g>
      <g fill="#f3ead8" stroke="#243320" stroke-width="1.5"><circle cx="32" cy="26" r="3"/><circle cx="26" cy="22" r="2.4"/><circle cx="38" cy="20" r="2.4"/></g>`,
    grotta: `${sh(24)}<path d="M4 56c2-20 10-38 28-40 18 2 26 20 28 40z" fill="#8d949a" ${O}/><path d="M16 56c0-14 6-24 16-24s16 10 16 24z" fill="#1d2320" ${O}/>
      <path d="M20 20l4 6M44 22l-3 5M30 16l1 5" stroke="#6f767c" stroke-width="2"/><circle cx="32" cy="44" r="2" fill="#ffd34d" opacity=".7"/>`,
    meraviglia: `${sh(22)}<path d="M10 56h44v-4H10z" fill="#cfc2a3" ${O}/><path d="M14 52V28h36v24" fill="#e8dcc0" ${O}/>
      <path d="M8 28 32 10l24 18z" fill="#d6b453" ${O}/><path d="M20 52V32M28 52V32M36 52V32M44 52V32" stroke="#b6a684" stroke-width="3"/>
      <path d="M32 2l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z" fill="#ffd34d" stroke="#8a6a1e" stroke-width="1.2"/>`,
    stalla: `${sh(24)}<path d="M6 30 32 10l26 20v26H6z" fill="#b0453a" ${O}/><path d="M6 30 32 10l26 20" fill="none" stroke="#f3ead8" stroke-width="3"/>
      <rect x="22" y="34" width="20" height="22" fill="#7a2f28" ${O}/><path d="M22 34l20 22M42 34 22 56" stroke="#f3ead8" stroke-width="2.5"/><rect x="28" y="20" width="8" height="8" fill="#f3ead8" ${O}/>`,
    letto: `${sh(22)}<rect x="6" y="34" width="52" height="14" rx="3" fill="#8a5a35" ${O}/><rect x="8" y="28" width="48" height="10" rx="4" fill="#3d6fa0" ${O}/>
      <rect x="40" y="24" width="14" height="9" rx="4" fill="#f3ead8" ${O}/><path d="M6 48v8M58 48v8" ${O}/><path d="M6 22v26" stroke="#6b4527" stroke-width="5" stroke-linecap="round"/>`,
    armadio: `${sh(16)}<rect x="14" y="8" width="36" height="48" rx="3" fill="#9a6a3e" ${O}/><path d="M32 10v44" ${O}/>
      <circle cx="29" cy="32" r="2" fill="#e1b545"/><circle cx="35" cy="32" r="2" fill="#e1b545"/><path d="M14 52h36" stroke="#6b4527" stroke-width="2"/>`,
    pavimento: `<path d="M4 40 32 26l28 14-28 14z" fill="#b48a4e" ${O}/><path d="M11 36.5l28 14M18 33l28 14M25 29.5l28 14" stroke="#8a6436" stroke-width="1.5"/>`,
    porta: `${sh(22)}<g fill="#9a6a3e" ${O}><path d="M6 56V16h12v40zM46 56V16h12v40z"/></g><rect x="18" y="18" width="28" height="38" rx="2" fill="#7a4e2e" ${O}/>
      <path d="M18 30h28M18 44h28" stroke="#5a3a24" stroke-width="2"/><circle cx="40" cy="38" r="2.2" fill="#c9ced3" stroke="#243320" stroke-width="1.2"/>`,
  };

  // ---- oggetti (icone dello zaino) ----
  const metal = '#c9ced3', stone = '#9aa1a6';
  const head = (c, d) => `<path d="${d}" fill="${c}" ${O}/>`;
  const I = {
    legno: `${log(8, 26, 48, -20)}${log(8, 34, 44, 6)}`,
    pietra: `<path d="M8 50 12 36l10-6 10 4 4 16z" fill="#8d949a" ${O}/><path d="M30 52l4-14 10-4 10 6 2 12z" fill="#a3aaae" ${O}/>`,
    fibra: `<g fill="#c9b15a" ${O}><path d="M22 56C20 40 14 22 10 12c8 8 14 26 16 44z"/><path d="M32 56c0-18 0-34 2-46 4 14 2 32 2 46z"/><path d="M42 56c2-16 8-32 14-42-2 14-6 30-8 42z"/></g><path d="M18 42h28" stroke="#8a5a35" stroke-width="5" stroke-linecap="round"/>`,
    bacche: `<path d="M32 16c2-6 8-8 14-6-4 4-8 6-14 6z" fill="#5d9a44" ${O}/><g fill="#4b5bd6" ${O}><circle cx="22" cy="34" r="9"/><circle cx="42" cy="34" r="9"/><circle cx="32" cy="48" r="9"/></g><circle cx="19" cy="31" r="2.5" fill="#9aa5ff"/>`,
    carne: `<path d="M12 36c0-14 16-22 30-18s14 22 2 28-32 6-32-10z" fill="#d9574a" ${O}/><path d="M20 34c6-4 14-6 20-2" stroke="#f3b2a6" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="44" cy="36" r="5" fill="#f3ead8" ${O}/>`,
    carneCotta: `<path d="M38 26a14 14 0 1 0-12 22l-8 8" fill="#a8582d" ${O}/><circle cx="34" cy="28" r="14" fill="#b8652f" ${O}/><path d="M20 48l-8 8" stroke="#f3ead8" stroke-width="7" stroke-linecap="round"/><circle cx="29" cy="23" r="3" fill="#d98b55"/>`,
    stufato: `<path d="M8 32h48c0 14-10 22-24 22S8 46 8 32z" fill="#8a5a35" ${O}/><ellipse cx="32" cy="32" rx="24" ry="6" fill="#c9733a" ${O}/><circle cx="24" cy="31" r="3" fill="#e0a060"/><circle cx="38" cy="32" r="3" fill="#6aab47"/><path d="M24 22c0-4 4-4 4-8M36 22c0-4 4-4 4-8" stroke="#bbb" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    pelle: `<path d="M14 14c6 4 10 4 18 0 8 4 12 4 18 0l-2 14 6 8-8 4 2 12c-8-4-24-4-32 0l2-12-8-4 6-8z" fill="#a8703f" ${O}/><path d="M24 26c4 4 12 4 16 0" stroke="#c99a62" stroke-width="2.5" fill="none"/>`,
    ferroGrezzo: `<path d="M10 48 16 26l18-8 18 10 4 20-16 8z" fill="#7a7f86" ${O}/><circle cx="24" cy="34" r="5" fill="#c8682f"/><circle cx="40" cy="30" r="4" fill="#d98b45"/><circle cx="36" cy="46" r="5" fill="#b75a26"/>`,
    lingotto: `<path d="M10 44 18 28h28l8 16z" fill="${metal}" ${O}/><path d="M18 28h28l-4 8H22z" fill="#e6eaee"/><path d="M10 44h44v6H10z" fill="#a9afb5" ${O}/>`,
    acqua: `<path d="M32 8C24 22 16 30 16 40a16 16 0 0 0 32 0c0-10-8-18-16-32z" fill="#4aa3df" ${O}/><path d="M24 40c0 4 3 8 7 8" stroke="#d8f0ff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    corda: `<g fill="none" stroke="#b58b4c" stroke-width="5"><circle cx="32" cy="32" r="18"/><circle cx="32" cy="32" r="10"/></g><circle cx="32" cy="32" r="22" fill="none" stroke="#243320" stroke-width="2"/><path d="M48 46l8 10" stroke="#b58b4c" stroke-width="5" stroke-linecap="round"/>`,
    benda: `<rect x="10" y="22" width="44" height="20" rx="10" fill="#f3ead8" ${O} transform="rotate(-25 32 32)"/><rect x="26" y="24" width="12" height="16" fill="#e8b4a8" transform="rotate(-25 32 32)"/><path d="M28 30h8M32 26v8" stroke="#d9574a" stroke-width="3" transform="rotate(-25 32 32)"/>`,
    ascia: `<path d="M18 56 44 12" stroke="#8a5a35" stroke-width="6" stroke-linecap="round"/>${head(stone, 'M36 10c8-2 16 4 16 14-6-2-12-2-16 2l-4-6z')}`,
    asciaFerro: `<path d="M18 56 44 12" stroke="#5c3d22" stroke-width="6" stroke-linecap="round"/>${head(metal, 'M36 8c10-2 20 6 18 18-6-4-14-2-18 2l-6-8z')}`,
    piccone: `<path d="M32 58V18" stroke="#8a5a35" stroke-width="6" stroke-linecap="round"/>${head(stone, 'M8 22c8-10 40-10 48 0-6-2-14-2-24-2s-18 0-24 2z')}`,
    picconeFerro: `<path d="M32 58V18" stroke="#5c3d22" stroke-width="6" stroke-linecap="round"/>${head(metal, 'M6 24c8-12 44-12 52 0-6-3-16-4-26-4S12 21 6 24z')}`,
    lancia: `<path d="M14 58 46 18" stroke="#8a5a35" stroke-width="5" stroke-linecap="round"/>${head(stone, 'M44 20 56 6 52 24z')}<path d="M38 26l6 4" stroke="#c9b15a" stroke-width="4"/>`,
    spadaFerro: `<path d="M14 50 46 10l6 4-34 38z" fill="${metal}" ${O}/><path d="M10 42l14 12" stroke="#8a5a35" stroke-width="6" stroke-linecap="round"/><path d="M14 50l-6 8" stroke="#5c3d22" stroke-width="5" stroke-linecap="round"/>`,
    borraccia: `<rect x="18" y="20" width="28" height="36" rx="12" fill="#a8703f" ${O}/><rect x="26" y="10" width="12" height="10" fill="#7a5233" ${O}/><path d="M18 34h28" stroke="#7a5233" stroke-width="3"/>`,
    canna: `<path d="M12 58 50 8" stroke="#8a5a35" stroke-width="4" stroke-linecap="round"/><path d="M50 8c4 10 4 24 0 34" stroke="#ccc" stroke-width="1.5" fill="none"/><path d="M48 42c0 4 4 6 6 2" stroke="#243320" stroke-width="2" fill="none"/><circle cx="20" cy="48" r="5" fill="#7a7f86" ${O}/>`,
    zainoPelle: `<rect x="14" y="16" width="36" height="42" rx="10" fill="#a8703f" ${O}/><rect x="20" y="34" width="24" height="16" rx="4" fill="#8a5a35" ${O}/><path d="M24 16c0-8 16-8 16 0" fill="none" ${O}/>`,
    zainoGrande: `<rect x="12" y="12" width="40" height="46" rx="10" fill="#5e8a4a" ${O}/><rect x="18" y="32" width="28" height="18" rx="4" fill="#3f6a33" ${O}/><path d="M22 12c0-8 20-8 20 0" fill="none" ${O}/><rect x="16" y="8" width="32" height="6" rx="3" fill="#b48a4e" ${O}/>`,
    mantello: `<path d="M20 12h24l10 44H10z" fill="#8a5a35" ${O}/><path d="M24 12c4 6 12 6 16 0" fill="#c99a62" ${O}/><path d="M32 18v36" stroke="#6b4527" stroke-width="2"/>`,
    pesce: `<path d="M8 32c10-14 30-14 40 0-10 14-30 14-40 0z" fill="#6aa0c8" ${O}/><path d="M48 32l10-10v20z" fill="#5585aa" ${O}/><circle cx="18" cy="30" r="2.5" fill="#243320"/><path d="M26 26c2 4 2 8 0 12" stroke="#4a7aa0" stroke-width="2" fill="none"/>`,
    pesceCotto: `<path d="M8 32c10-14 30-14 40 0-10 14-30 14-40 0z" fill="#c9883a" ${O}/><path d="M48 32l10-10v20z" fill="#a86a2a" ${O}/><path d="M20 28l4 8M28 26l4 10M36 28l4 8" stroke="#7a4a1a" stroke-width="2.5"/><path d="M4 32h56" stroke="#8a5a35" stroke-width="3"/>`,
    uovo: `<ellipse cx="32" cy="36" rx="16" ry="20" fill="#f5ead6" ${O}/><ellipse cx="26" cy="28" rx="4" ry="6" fill="#fff"/>`,
    frittata: `<ellipse cx="32" cy="36" rx="26" ry="16" fill="#3b3b3b" ${O}/><ellipse cx="32" cy="34" rx="20" ry="11" fill="#f2d24a"/><circle cx="28" cy="33" r="6" fill="#f7a823"/><path d="M56 36h6" stroke="#243320" stroke-width="5" stroke-linecap="round"/>`,
  };
  Object.assign(I, {
    giubba: `<path d="M18 14h28l8 12-8 4v26H18V30l-8-4z" fill="#8a5a35" ${O}/><path d="M32 16v40M26 24h-4M42 24h-4" stroke="#c99a62" stroke-width="2"/>`,
    armatura: `<path d="M18 14h28l8 12-8 4v26H18V30l-8-4z" fill="#b9c0c6" ${O}/><path d="M18 30h28M18 40h28M32 14v42" stroke="#7d868e" stroke-width="2"/><circle cx="14" cy="22" r="6" fill="#9aa3ab" ${O}/><circle cx="50" cy="22" r="6" fill="#9aa3ab" ${O}/>`,
    cappello: `<ellipse cx="32" cy="40" rx="26" ry="8" fill="#e2c46a" ${O}/><path d="M20 40c0-14 6-20 12-20s12 6 12 20z" fill="#d6b453" ${O}/><path d="M20 36h24" stroke="#a0522d" stroke-width="4"/>`,
    cappuccio: `<path d="M12 50c0-24 8-38 20-38s20 14 20 38H40c0-10-4-18-8-18s-8 8-8 18z" fill="#7a5233" ${O}/>`,
    elmo: `<path d="M12 40c0-16 9-26 20-26s20 10 20 26z" fill="#b9c0c6" ${O}/><path d="M10 40h44v6H10z" fill="#9aa3ab" ${O}/><path d="M32 40v14" stroke="#7d868e" stroke-width="5" stroke-linecap="round"/>`,
    sandali: `<path d="M8 46h22l2 6H8zM34 46h22l2 6H34z" fill="#c9a46a" ${O}/><path d="M14 38l8 8M22 38l-8 8M40 38l8 8M48 38l-8 8" stroke="#8a5a35" stroke-width="3"/>`,
    stivali: `<path d="M10 14h14v30h8v10H10zM36 14h14v30h8v10H36z" fill="#6b4527" ${O}/><path d="M10 22h14M36 22h14" stroke="#a37d55" stroke-width="3"/>`,
    lanterna: `<path d="M24 12h16M28 12V6h8v6" fill="none" ${O}/><rect x="20" y="14" width="24" height="36" rx="4" fill="#3b3b3b" ${O}/><rect x="25" y="19" width="14" height="26" rx="3" fill="#ffd34d"/><circle cx="32" cy="32" r="18" fill="#ffd34d" opacity=".25"/>`,
    amuleto: `<path d="M10 10c4 22 40 22 44 0" fill="none" stroke="#8a5a35" stroke-width="3"/><path d="M26 28l6 26 6-26z" fill="#f3ead8" ${O}/><path d="M18 24l3 12 4-10zM46 24l-3 12-4-10z" fill="#f3ead8" ${O}/>`,
    zanna: `<path d="M22 10c14 6 20 24 14 44-4-14-12-28-14-44z" fill="#f3ead8" ${O}/>`,
    zattera: `<g fill="#a06a3c" ${O}><rect x="6" y="24" width="52" height="8" rx="4"/><rect x="6" y="34" width="52" height="8" rx="4"/><rect x="6" y="44" width="52" height="8" rx="4"/></g><path d="M16 22v32M48 22v32" stroke="#c9b15a" stroke-width="3"/>`,
  });
  Object.assign(A, {
    cane: `${sh(16)}<path d="M50 36c5-3 8-8 8-12" fill="none" stroke="#243320" stroke-width="5" stroke-linecap="round"/><path d="M50 36c5-3 8-8 8-12" fill="none" stroke="#c8894a" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="38" cy="40" rx="14" ry="8" fill="#c8894a" ${O}/><path d="M26 34 13 38l2 7 12-1z" fill="#d79a5c" ${O}/>
      <path d="M20 33c-2-4 0-8 3-8l2 8z" fill="#8a5a35" ${O}/><circle cx="18" cy="37" r="1.7" fill="#243320"/><circle cx="13" cy="40" r="1.6" fill="#243320"/>
      <path d="M28 47v9M33 48v8M43 48v8M48 46v9" ${O}/><path d="M27 41c3 2 6 2 8 0" stroke="#c0392b" stroke-width="2.5" fill="none"/>`,
    mercante: `${sh(22)}<rect x="30" y="30" width="28" height="18" rx="3" fill="#a06a3c" ${O}/><path d="M28 30c4-10 28-10 32 0z" fill="#e8d8b0" ${O}/>
      <circle cx="36" cy="52" r="5" fill="#6b4527" ${O}/><circle cx="52" cy="52" r="5" fill="#6b4527" ${O}/>
      <rect x="12" y="30" width="12" height="20" rx="5" fill="#2f6f8f" ${O}/><circle cx="18" cy="22" r="7" fill="#f0c9a0" ${O}/>
      <path d="M8 21c0-3 20-3 20 0l-3-6H11z" fill="#c0392b" ${O}/><path d="M14 50v7M21 50v7" ${O}/><circle cx="44" cy="38" r="3" fill="#ffd34d"/>`,
    relitto: `<path d="M4 46c6-4 10-4 16 0s10 4 16 0 10-4 16 0 8 3 8 3v8H4z" fill="#4aa3df" opacity=".7"/>
      <path d="M10 42l6 10h32l8-14-14 4z" fill="#6b4527" ${O}/><path d="M30 42V14M30 16l14 8-14 4" fill="#e8d8b0" ${O}/>
      <path d="M16 46h34" stroke="#8a5a35" stroke-width="2"/>`,
  });
  Object.assign(I, {
    perla: `<path d="M8 40c0-16 12-26 24-26s24 10 24 26c-8 6-40 6-48 0z" fill="#d6c3a5" ${O}/><circle cx="32" cy="34" r="8" fill="#f8f4ff" ${O}/><circle cx="29" cy="31" r="2.5" fill="#fff"/>`,
    grano: `<g stroke="#8a6a1e" stroke-width="2" stroke-linecap="round"><path d="M24 58 30 14M32 58V10M40 58 34 14"/></g><g fill="#e2c46a" stroke="#8a6a1e" stroke-width="1.5"><ellipse cx="29" cy="20" rx="3" ry="6"/><ellipse cx="32" cy="15" rx="3" ry="6"/><ellipse cx="35" cy="20" rx="3" ry="6"/><ellipse cx="32" cy="27" rx="3" ry="5"/></g>`,
    patata: `<ellipse cx="32" cy="36" rx="20" ry="15" fill="#c9a06a" ${O}/><g fill="#8a6a3e"><circle cx="24" cy="32" r="2"/><circle cx="38" cy="30" r="2"/><circle cx="34" cy="42" r="2"/></g>`,
    mela: `<circle cx="32" cy="38" r="18" fill="#d64a3a" ${O}/><path d="M32 22c0-6 2-10 4-12" ${O} fill="none"/><path d="M34 16c6-6 12-4 14-2-4 4-10 4-14 2z" fill="#5d9a44" ${O}/><circle cx="25" cy="32" r="4" fill="#f08a7a"/>`,
    pane: `<path d="M8 40c0-12 10-18 24-18s24 6 24 18c0 6-4 10-10 10H18c-6 0-10-4-10-10z" fill="#d99a4e" ${O}/><path d="M20 30l4 8M30 28l4 8M40 30l4 8" stroke="#a8682a" stroke-width="2.5" stroke-linecap="round"/>`,
    latte: `<path d="M22 14h20v8l6 8v26H16V30l6-8z" fill="#f8f4ea" ${O}/><rect x="22" y="8" width="20" height="7" rx="2" fill="#3d6fa0" ${O}/><rect x="16" y="36" width="32" height="10" fill="#9cc4e4"/>`,
    lana: `<g fill="#f8f4ea" ${O}><circle cx="22" cy="36" r="10"/><circle cx="34" cy="30" r="12"/><circle cx="44" cy="40" r="10"/><circle cx="30" cy="44" r="9"/></g>`,
    oro: `<path d="M8 46 16 30h32l8 16z" fill="#e8c34a" ${O}/><path d="M16 30h32l-4-8H20z" fill="#f5d96b" ${O}/><path d="M22 36h8" stroke="#fff6c8" stroke-width="3" stroke-linecap="round"/>`,
    cristallo: `<path d="M32 6 44 22 38 58H26L20 22z" fill="#9fd8ef" ${O}/><path d="M32 6v52M20 22h24" stroke="#5fa8c8" stroke-width="1.5"/><path d="M26 18l4-8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
    tisana: `<path d="M12 28h34v14c0 8-6 14-14 14h-6c-8 0-14-6-14-14z" fill="#f3ead8" ${O}/><path d="M46 32h4c4 0 4 10 0 10h-4" fill="none" ${O}/><ellipse cx="29" cy="30" rx="15" ry="3" fill="#8fbf5a"/><path d="M24 22c0-4 3-4 3-8M32 22c0-4 3-4 3-8" stroke="#b5bcc0" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    maglione: `<path d="M18 14h28l10 12-8 6-4-4v28H20V28l-4 4-8-6z" fill="#b8452f" ${O}/><path d="M26 14c2 4 10 4 12 0" fill="none" ${O}/><path d="M20 46h24M20 50h24" stroke="#8a2f20" stroke-width="2"/>`,
    berretto: `<path d="M12 44c0-16 9-26 20-26s20 10 20 26z" fill="#2f6f8f" ${O}/><rect x="10" y="42" width="44" height="8" rx="3" fill="#24566e" ${O}/><circle cx="32" cy="15" r="5" fill="#f3ead8" ${O}/>`,
    cappelloEsp: `<ellipse cx="32" cy="42" rx="28" ry="8" fill="#c8b27a" ${O}/><path d="M16 40c0-14 7-22 16-22s16 8 16 22z" fill="#d8c48c" ${O}/><path d="M16 36h32" stroke="#5a3a24" stroke-width="4"/>`,
    stivaliMonte: `<path d="M10 14h14v26l14 6c4 2 4 10 0 10H10z" fill="#4a3a2a" ${O}/><path d="M10 50h28" stroke="#d9a34a" stroke-width="3"/><path d="M12 20h10M12 26h10" stroke="#d9a34a" stroke-width="2"/>`,
    anello: `<circle cx="32" cy="38" r="14" fill="none" stroke="#e8c34a" stroke-width="6"/><circle cx="32" cy="38" r="14" fill="none" stroke="#243320" stroke-width="1"/><path d="M26 20 32 12l6 8-6 6z" fill="#9fd8ef" ${O}/>`,
    barca: `<path d="M6 42h52l-8 12H14z" fill="#8a5a35" ${O}/><path d="M32 8v34" stroke="#5a3a24" stroke-width="3"/><path d="M34 10l18 26H34z" fill="#f3ead8" ${O}/><path d="M30 14 16 36h14z" fill="#e8d8b0" ${O}/>`,
  });
  for (const k in I) A['i_' + k] = I[k];
  return A;
})();

// Personaggio composto a strati: vestiti, zaino, arma e accessori si vedono addosso.
// Guarda a destra; opts: { swim, raft }
// Aspetto del personaggio: ogni scelta è un numero (indice nella lista)
const LOOK = {
  skin: ['#f6d7b8', '#f0c9a0', '#d9a577', '#b97f52', '#8d5a37', '#5e3b22'],
  hair: ['Corti', 'Lunghi', 'Coda', 'Ricci', 'Cresta', 'Rasati'],
  hairC: ['#2b1d14', '#5a3a24', '#a0652e', '#d9b45a', '#e8e0d0', '#b8b8b8', '#c0392b', '#2f6f8f'],
  beard: ['Niente', 'Baffi', 'Pizzetto', 'Barba'],
  eyes: ['#243320', '#3b6fa0', '#4f7a4a', '#7a4e2e'],
  shirt: ['#d9c9a3', '#c0392b', '#2f6f8f', '#4f7a4a', '#e8a33a', '#6b4c8a', '#f3ead8', '#3b3b3b'],
  pants: ['#4a5866', '#6b4527', '#2f4f3f', '#3b3b3b', '#8a7d6a', '#3b4f7a'],
};
const DEFAULT_LOOK = { skin: 1, hair: 0, hairC: 1, beard: 0, eyes: 0, shirt: 0, pants: 0 };
function cleanLook(l) {
  const out = { ...DEFAULT_LOOK };
  if (l && typeof l === 'object') for (const k in LOOK) if (Number.isInteger(l[k]) && l[k] >= 0 && l[k] < LOOK[k].length) out[k] = l[k];
  return out;
}
// scurisce un colore esadecimale
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.min(255, Math.round(v * f)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function playerArt(eq = {}, opts = {}) {
  const O = 'stroke="#243320" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const L = cleanLook(opts.look);
  const skin = LOOK.skin[L.skin], hc = LOOK.hairC[L.hairC], shirt = LOOK.shirt[L.shirt];
  const dye = opts.dye || {}, col = (k, def) => (k && dye[k]) || def;
  const torso = col(eq.corpo, { giubba: '#8a5a35', armatura: '#b9c0c6', mantello: shirt, maglione: '#b8452f' }[eq.corpo] || shirt);
  const sleeve = eq.corpo && (dye[eq.corpo] || eq.corpo === 'maglione') ? shade(torso, 0.86) : { giubba: '#7a4e2e', armatura: '#9aa3ab' }[eq.corpo] || shade(shirt, 0.88);
  let g = '';
  if (opts.swim && opts.raft) {
    // in piedi sulla zattera, sull'acqua
    g += '<path d="M2 58c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0 4-2 4-2v6H2z" fill="#4aa3df" opacity=".85"/>';
    if (opts.raft === 'barca') g += `<path d="M14 4v50" stroke="#5a3a24" stroke-width="2.5"/><path d="M15 6c10 10 10 30 0 42z" fill="#f3ead8" ${O}/>` +
      `<path d="M4 52h56l-7 9H11z" fill="#8a5a35" ${O}/><path d="M8 55h48" stroke="#c99a62" stroke-width="1.5"/>`;
    else g += `<g fill="#a06a3c" ${O}><rect x="10" y="53" width="44" height="5" rx="2.5"/><rect x="12" y="57" width="40" height="4" rx="2"/></g>`;
    opts = { ...opts, swim: false, onRaft: true };
  } else if (!opts.swim) g += '<ellipse cx="32" cy="60" rx="12" ry="3" fill="#000" opacity=".2"/>';
  // dietro il corpo: mantello e zaino
  if (eq.corpo === 'mantello') g += `<path d="M24 25h14l6 25H18z" fill="${col('mantello', '#6b4527')}" ${O}/>`;
  if (eq.zaino) g += `<rect x="15" y="25" width="11" height="17" rx="4" fill="${eq.zaino === 'zainoGrande' ? '#5e8a4a' : '#a8703f'}" ${O}/>` +
    (eq.zaino === 'zainoGrande' ? `<rect x="14" y="21" width="12" height="5" rx="2.5" fill="#b48a4e" ${O}/>` : '');
  // gambe
  if (!opts.swim) {
    const shoe = col(eq.piedi, { stivali: '#6b4527', sandali: '#c9a46a', stivaliMonte: '#4a3a2a' }[eq.piedi] || skin);
    const bootH = eq.piedi === 'stivali' ? 7 : eq.piedi === 'stivaliMonte' ? 9 : 3;
    for (const [cls, x] of [['leg l', 26], ['leg r', 33]]) {
      g += `<g class="${cls}"><rect x="${x}" y="43" width="6" height="${opts.onRaft ? 10 : 13}" rx="2" fill="${LOOK.pants[L.pants]}" ${O}/>` +
        `<rect x="${x - 1}" y="${56 - bootH - (opts.onRaft ? 3 : 0)}" width="9" height="${bootH + 1}" rx="1.5" fill="${shoe}" ${O}/></g>`;
    }
  }
  // busto
  g += `<rect x="23" y="24" width="18" height="21" rx="6" fill="${torso}" ${O}/>`;
  if (eq.corpo === 'giubba') g += '<path d="M32 26v18M26 32h3M35 32h3" stroke="#c99a62" stroke-width="1.5"/>';
  if (eq.corpo === 'armatura') g += `<path d="M23 33h18M23 39h18" stroke="#7d868e" stroke-width="1.5"/><circle cx="25" cy="27" r="4" fill="#9aa3ab" ${O}/>`;
  if (eq.corpo === 'mantello') g += `<path d="M24 25c4 4 12 4 16 0" fill="${shade(col('mantello', '#6b4527'), 1.25)}" ${O}/>`;
  if (eq.corpo === 'maglione') g += `<path d="M26 25c2 3 10 3 12 0" fill="none" stroke="${shade(torso, 0.7)}" stroke-width="2"/><path d="M24 36h16M24 39h16" stroke="${shade(torso, 0.75)}" stroke-width="1.3"/>`;
  g += `<path d="M23 41h18" stroke="#5a3a24" stroke-width="2.5"/>`;
  if (eq.cintura === 'borraccia') g += `<path d="M26 37c-2 0-3 1-3 3v6c0 1 1 2 2 2h4c1 0 2-1 2-2v-6c0-2-1-3-3-3z" fill="#a8703f" ${O}/><rect x="25.5" y="35" width="3" height="2.5" fill="#5a3a24"/>`;
  if (eq.accessorio === 'amuleto') g += '<path d="M28 25l4 5 4-5" fill="none" stroke="#5a3a24" stroke-width="1.2"/><path d="M31 30l1 4 1-4z" fill="#f3ead8" stroke="#243320" stroke-width="1"/>';
  if (eq.accessorio === 'lanterna') g += `<circle cx="24" cy="47" r="9" fill="#ffd34d" opacity=".3"/><rect x="21" y="43" width="6" height="8" rx="1.5" fill="#3b3b3b" ${O}/><rect x="22.5" y="45" width="3" height="4" fill="#ffd34d"/>`;
  // capelli dietro la testa (lunghi e coda si vedono anche col cappello)
  if (L.hair === 1) g += `<path d="M27 10c-5 3-6 12-3 18h7c-2-5-2-11 0-15z" fill="${hc}" ${O}/>`;
  if (L.hair === 2) g += `<path d="M26 13c-5 1-8 6-7 12 4-2 6-6 7-9z" fill="${hc}" ${O}/><circle cx="26" cy="13" r="2" fill="${shade(hc, 0.7)}"/>`;
  // testa
  g += `<circle cx="33" cy="16" r="8" fill="${skin}" ${O}/><circle cx="37" cy="15" r="1.4" fill="${LOOK.eyes[L.eyes]}"/>`;
  if (L.beard === 1) g += `<path d="M35.5 19.6c1.6-1.2 3.8-1.2 5.3 0" stroke="${hc}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  if (L.beard === 2) g += `<path d="M37 21c0 2 1.5 3.5 3 3.2 0-1.5-.3-2.6-1-3.4z" fill="${hc}" stroke="${hc}" stroke-width="1"/>`;
  if (L.beard === 3) g += `<path d="M28 17c0 6 3 9 7 9s6-3 6-7c-1 1-3 2-5 1-2-1-4-2-6-1z" fill="${hc}" ${O}/>`;
  const hat = col(eq.testa, { cappello: '#e2c46a', cappuccio: '#7a5233', berretto: '#2f6f8f', cappelloEsp: '#c8b27a' }[eq.testa] || '#b9c0c6');
  if (eq.testa === 'cappello') g += `<ellipse cx="33" cy="11" rx="13" ry="3" fill="${hat}" ${O}/><path d="M27 11c0-6 3-8 6-8s6 2 6 8z" fill="${shade(hat, 0.94)}" ${O}/><path d="M27 9.5h12" stroke="#a0522d" stroke-width="2"/>`;
  else if (eq.testa === 'cappuccio') g += `<path d="M24 22c-2-10 2-16 9-16s10 4 10 8c-4-2-8-2-11 1-2 2-3 5-3 8z" fill="${hat}" ${O}/>`;
  else if (eq.testa === 'berretto') g += `<path d="M25 14c0-6 4-9 8-9s8 3 8 9z" fill="${hat}" ${O}/><path d="M25 13.5h16" stroke="${shade(hat, 0.75)}" stroke-width="3" stroke-linecap="round"/><circle cx="33" cy="4.5" r="2.4" fill="#f3ead8" stroke="#243320" stroke-width="1.2"/>`;
  else if (eq.testa === 'cappelloEsp') g += `<ellipse cx="33" cy="11" rx="15" ry="3.4" fill="${hat}" ${O}/><path d="M26 11c0-5 3-7.5 7-7.5s7 2.5 7 7.5z" fill="${shade(hat, 1.08)}" ${O}/><path d="M26 9.5h14" stroke="#5a3a24" stroke-width="2"/>`;
  else if (eq.testa === 'elmo') g += `<path d="M24 15c0-7 4-10 9-10s9 3 9 10z" fill="#b9c0c6" ${O}/><path d="M23 15h20" stroke="#7d868e" stroke-width="3"/><path d="M39 15v6" stroke="#7d868e" stroke-width="2.5"/>`;
  else if (L.hair === 3) g += `<g fill="${hc}" ${O}><circle cx="27" cy="12" r="3.6"/><circle cx="31" cy="8.6" r="3.6"/><circle cx="36" cy="8.4" r="3.6"/><circle cx="40" cy="11.5" r="3.2"/><circle cx="25.6" cy="16" r="3"/></g>`;
  else if (L.hair === 4) g += `<path d="M26 13c1-2 3-3 5-3M26 13l1-1" stroke="${shade(hc, 0.8)}" stroke-width="2" fill="none"/><path d="M28 9c2-6 8-8 12-4-2 0-4 1-5 4z" fill="${hc}" ${O}/>`;
  else if (L.hair === 5) g += `<path d="M25.5 14c0-5 4-7.5 7.5-7.5s7.5 2 7.5 5c-3-.6-5 .2-7 1-2 .8-5 1-8 1.5z" fill="${hc}" opacity=".55"/>`;
  else g += `<path d="M25 15c0-6 4-9 8-9s8 2 8 6c-3-1-6 0-8 1-2 1-5 1-8 2z" fill="${hc}" ${O}/>`;
  // braccio con l'arma
  const w = eq.arma;
  let weapon = '';
  if (w === 'lancia') weapon = `<path d="M30 58 46 10" stroke="#8a5a35" stroke-width="2.5" stroke-linecap="round"/><path d="M44 12l5-9 0 11z" fill="#9aa1a6" ${O}/>`;
  else if (w === 'spadaFerro') weapon = `<path d="M37 41 49 13l3 1-9 30z" fill="#c9ced3" ${O}/><path d="M33 40l9 4" stroke="#8a5a35" stroke-width="3" stroke-linecap="round"/>`;
  else if (w === 'ascia' || w === 'asciaFerro') weapon = `<path d="M34 50 44 22" stroke="#8a5a35" stroke-width="3" stroke-linecap="round"/><path d="M42 20c5-2 9 1 9 6-3-1-6-1-8 1l-3-3z" fill="${w === 'asciaFerro' ? '#c9ced3' : '#9aa1a6'}" ${O}/>`;
  else if (w === 'piccone' || w === 'picconeFerro') weapon = `<path d="M36 50 42 22" stroke="#8a5a35" stroke-width="3" stroke-linecap="round"/><path d="M32 22c4-6 16-6 20 2-4-1-8-2-10-2s-6 0-10 0z" fill="${w === 'picconeFerro' ? '#c9ced3' : '#9aa1a6'}" ${O}/>`;
  g += `<g class="arm">${weapon}<rect x="33" y="27" width="6" height="15" rx="3" fill="${sleeve}" ${O}/><circle cx="36" cy="42" r="3" fill="${skin}" ${O}/>${eq.accessorio === 'anello' ? '<circle cx="37.5" cy="41" r="1.3" fill="#e8c34a" stroke="#8a6a1e" stroke-width=".6"/>' : ''}</g>`;
  // acqua
  if (opts.swim) g += `<path d="M6 44c4-3 8-3 12 0s8 3 12 0 8-3 12 0 8 3 12 0 6-2 6-2v18H6z" fill="#4aa3df" opacity=".85"/><path d="M10 46c3-2 6-2 9 0M38 46c3-2 6-2 9 0" stroke="#d8f0ff" stroke-width="1.5" fill="none"/>`;
  return `<svg class="art pl" viewBox="0 0 64 64" aria-hidden="true">${g}</svg>`;
}

// restituisce l'SVG per una chiave, oppure null
function art(key, cls = '') {
  const a = ART[key];
  // stile pixel: la versione convertita in pixel, se è già pronta
  const px = a && typeof PIX !== 'undefined' && PIX.on() && PIX.baked[key];
  if (px) return `<img class="art pix ${cls}" src="${px}" alt="">`;
  if (!a && typeof PIX !== 'undefined' && PIX.has(key)) return PIX.sprite(key);
  return a ? `<svg class="art ${cls}" viewBox="0 0 64 64" aria-hidden="true">${a}</svg>` : null;
}
// icona di un oggetto: disegno se c'è, altrimenti emoji
function itemArt(k) {
  return art('i_' + k) || art(k) || `<span class="emo">${ITEMS[k].icon}</span>`;
}
