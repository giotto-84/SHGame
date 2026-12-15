# Attivare il gioco online

Il gioco online usa **Supabase**, un servizio gratuito che fornisce gli account, il database e il tempo reale.
Finché `js/config.js` è vuoto, il gioco funziona solo offline, come prima.

## 1. Crea il progetto (10 minuti, gratis)
1. Vai su https://supabase.com e registrati.
2. Crea un nuovo progetto: **New project**. Dagli un nome, per esempio `shgame`, scegli una password per il
   database (conservala), regione **Central EU (Frankfurt)**, poi **Create**.
3. Aspetta un paio di minuti che il progetto sia pronto.

## 2. Crea le tabelle
1. Nel menu a sinistra apri **SQL Editor**, poi **New query**.
2. Copia tutto il contenuto del file `supabase/schema.sql`, incollalo e premi **Run**.

## 3. Semplifica la registrazione (consigliato per la beta)
**Authentication → Sign In / Providers → Email**: disattiva **Confirm email**.
Così ci si registra senza dover aprire l'email di conferma. Se lo lasci attivo funziona lo stesso, ma bisogna
confermare l'email prima di accedere.

## 4. Collega il gioco
In **Project Settings → API** (o **Data API**) trovi:
- **Project URL** (tipo `https://abcdefgh.supabase.co`)
- la chiave pubblica **anon** / **publishable**

Questi due valori vanno in `js/config.js`. La chiave pubblica è fatta apposta per stare nel sito: la sicurezza
è garantita dalle regole del database. **Non usare mai la chiave `service_role` / `secret`.**

## Cosa fa l'online
- **Account e salvataggio nel cloud:** la partita si salva ogni 30 secondi e si può continuare su un altro telefono.
- **Altri giocatori:** chi gioca nella stessa zona (circa 5 km) compare sulla mappa in tempo reale.
- **Strutture condivise:** le costruzioni degli altri giocatori si vedono sulla mappa.
- **Regali:** tocca un giocatore vicino (entro 40 m) per regalargli oggetti.

## Prossimi passi possibili
Scambi con offerta e contro-offerta, clan con basi in comune, chat, classifiche.
