# SHGame — sopravvivenza in un mondo pixel (beta 0.18.0)

Novità e piano verso la 1.0: vedi [CHANGELOG.md](CHANGELOG.md).

Gioco survival in italiano in pixel art, in un mondo generato dal gioco: prati, boschi, laghi, fiumi, rocce e ghiacciai.
Funziona dal browser del telefono e si può installare sulla schermata Home.

## Novità
- Zaino a spazi, casse, 30+ missioni, suoni e vibrazione
- Mondo generato con stagioni, luoghi da esplorare (rovine, grotte, miniere, sorgenti, punti di riferimento, isole), un capitolo da completare e meteo reale
- Cervi, orsi, galline, pesca, pollaio, attrezzi che si consumano
- Muri, trappole e assedi ogni 7 notti
- Grafica in pixel art uguale su tutti i telefoni, case con pavimento, pareti e porta
- Gioco online: account, salvataggio nel cloud, altri giocatori, strutture condivise, regali (vedi [ONLINE.md](ONLINE.md))

## Come si gioca
- **Muoversi:** tocca un punto della mappa oppure usa la levetta in basso a sinistra (su PC: WASD / frecce).
- **Raccogliere:** tocca alberi 🌳, rocce 🪨, erba 🌿, cespugli 🫐 e vene di ferro, oppure premi il pulsante arancione.
- **Sopravvivere:** tieni d'occhio salute ❤️, fame 🍖, sete 💧 ed energia ⚡. Bevi a laghi, fiumi, sorgenti e fontanelle, mangia bacche e carne cotta.
- **Creare:** corda, bende, ascia, piccone, lancia, borraccia, poi attrezzi di ferro (servono banco da lavoro e fornace).
- **Costruire:** falò, banco da lavoro, fornace, tenda, orto, torcia, recinto.
- **Notte:** arrivano i lupi 🐺, che hanno paura del fuoco. Dormi nella tenda per arrivare al mattino.
- **Modalità GPS** (dal menu ☰): il personaggio si muove solo se cammini davvero.

Ogni terreno ha le sue risorse: bacche e fibra nei prati, legna nei boschi, pietra e ferro tra le rocce,
sorgenti sulle rive. Il mondo è sempre uguale nello stesso posto, anche senza rete.

## Tecnica
- HTML/CSS/JS puro, nessuna build. Mappa con [Leaflet](https://leafletjs.com) (incluso in `vendor/`).
- Mondo: generato sul telefono con rumore procedurale (`js/gen.js`) e disegnato in pixel art (`js/pixel.js`), nessun download di mappe.
- Salvataggio in `localStorage` sul dispositivo; online opzionale con Supabase (`js/config.js`, `supabase/schema.sql`).
- Meteo: open-meteo.com. Suoni sintetizzati con Web Audio, grafica in pixel art (`js/pixel.js`, `js/art.js`).
- PWA: `manifest.webmanifest` + `sw.js` per installarla e avviarla velocemente.

Per provarla in locale: `python3 -m http.server` nella cartella e apri `http://localhost:8000`.

## File
- `js/data.js` — oggetti, risorse, animali, ricette, strutture (bilanciamento del gioco)
- `js/gen.js` — terreno del mondo (acqua, prati, boschi, rocce...) e disegno della mappa
- `js/world.js` — risorse, animali e luoghi in base al terreno
- `js/game.js` — ciclo di gioco, comandi, interfaccia, salvataggio
- `js/pixel.js` — pixel art di terreni, alberi, animali, personaggio e icone
- `js/art.js` — disegni di base degli oggetti (convertiti in pixel)
- `js/audio.js` — suoni e vibrazione
- `js/online.js` — account, cloud, altri giocatori, regali

Mondo e grafica generati da SHGame. Meteo: open-meteo.com.
