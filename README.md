# SHGame — sopravvivenza sulla mappa reale (beta 0.11.0)

Novità e piano verso la 1.0: vedi [CHANGELOG.md](CHANGELOG.md).

Gioco survival in italiano che si gioca sulla vera mappa del mondo (OpenStreetMap).
Funziona dal browser del telefono e si può installare sulla schermata Home.

## Novità
- Zaino a spazi, casse, 30+ missioni, suoni e vibrazione
- Luoghi reali da esplorare (chiese, monumenti, negozi, farmacie, zone industriali) e meteo reale
- Cervi, orsi, galline, pesca, pollaio, attrezzi che si consumano
- Muri, trappole e assedi ogni 7 notti
- Grafica disegnata (SVG) uguale su tutti i telefoni
- Gioco online: account, salvataggio nel cloud, altri giocatori, strutture condivise, regali (vedi [ONLINE.md](ONLINE.md))

## Come si gioca
- **Muoversi:** tocca un punto della mappa oppure usa la levetta in basso a sinistra (su PC: WASD / frecce).
- **Raccogliere:** tocca alberi 🌳, rocce 🪨, erba 🌿, cespugli 🫐 e vene di ferro, oppure premi il pulsante arancione.
- **Sopravvivere:** tieni d'occhio salute ❤️, fame 🍖, sete 💧 ed energia ⚡. Bevi all'acqua e alle fontanelle vere, mangia bacche e carne cotta.
- **Creare:** corda, bende, ascia, piccone, lancia, borraccia, poi attrezzi di ferro (servono banco da lavoro e fornace).
- **Costruire:** falò, banco da lavoro, fornace, tenda, orto, torcia, recinto.
- **Notte:** arrivano i lupi 🐺, che hanno paura del fuoco. Dormi nella tenda per arrivare al mattino.
- **Modalità GPS** (dal menu ☰): il personaggio si muove solo se cammini davvero.

Nei parchi, nei boschi, lungo fiumi e laghi e vicino alle fontanelle reali (dati OpenStreetMap)
trovi più risorse. Altrove le risorse sono generate in modo casuale, ma sempre uguali nello stesso posto.

## Tecnica
- HTML/CSS/JS puro, nessuna build. Mappa con [Leaflet](https://leafletjs.com) e [MapLibre GL](https://maplibre.org) (inclusi in `vendor/`).
- Mappe: vettoriale con [OpenFreeMap](https://openfreemap.org) (stile del gioco in `js/mapstyle.js`); in alternativa tile di OpenStreetMap, CARTO e OpenTopoMap. Dati reali: Overpass API (in cache sul dispositivo).
- Salvataggio in `localStorage` sul dispositivo; online opzionale con Supabase (`js/config.js`, `supabase/schema.sql`).
- Meteo: open-meteo.com. Suoni sintetizzati con Web Audio, grafica in SVG (`js/art.js`).
- PWA: `manifest.webmanifest` + `sw.js` per installarla e avviarla velocemente.

Per provarla in locale: `python3 -m http.server` nella cartella e apri `http://localhost:8000`.

## File
- `js/data.js` — oggetti, risorse, animali, ricette, strutture (bilanciamento del gioco)
- `js/world.js` — generazione del mondo e dati reali da OpenStreetMap
- `js/game.js` — ciclo di gioco, comandi, interfaccia, salvataggio
- `js/art.js` — disegni SVG di mappa, personaggi e oggetti
- `js/audio.js` — suoni e vibrazione
- `js/online.js` — account, cloud, altri giocatori, regali

Mappa © OpenStreetMap contributors · OpenFreeMap · © OpenMapTiles. MapLibre GL (licenza BSD-3).
