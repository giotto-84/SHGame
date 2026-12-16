-- SHGame: schema del database online (Supabase / PostgreSQL)
-- Da eseguire una volta: Supabase → SQL Editor → New query → incolla tutto → Run.

-- Profili dei giocatori (nome visibile agli altri)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique check (char_length(nickname) between 3 and 20),
  created_at timestamptz not null default now()
);

-- Salvataggio della partita (uno per giocatore)
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  day int not null default 1,
  updated_at timestamptz not null default now()
);

-- Strutture costruite, visibili agli altri giocatori
create table if not exists public.structures (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users (id) on delete cascade default auth.uid(),
  local_id int not null,
  type text not null,
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz not null default now(),
  unique (owner, local_id)
);
create index if not exists structures_pos on public.structures (lat, lng);

-- Regali tra giocatori
create table if not exists public.gifts (
  id bigint generated always as identity primary key,
  from_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  to_id uuid not null references auth.users (id) on delete cascade,
  items jsonb not null,
  claimed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists gifts_to on public.gifts (to_id) where not claimed;

-- Sicurezza: ognuno modifica solo i propri dati
alter table public.profiles enable row level security;
alter table public.saves enable row level security;
alter table public.structures enable row level security;
alter table public.gifts enable row level security;

drop policy if exists "profili visibili" on public.profiles;
create policy "profili visibili" on public.profiles for select using (true);
drop policy if exists "crea il tuo profilo" on public.profiles;
create policy "crea il tuo profilo" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "modifica il tuo profilo" on public.profiles;
create policy "modifica il tuo profilo" on public.profiles for update using (auth.uid() = id);

drop policy if exists "il tuo salvataggio" on public.saves;
create policy "il tuo salvataggio" on public.saves for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "strutture visibili" on public.structures;
create policy "strutture visibili" on public.structures for select using (true);
drop policy if exists "costruisci le tue" on public.structures;
create policy "costruisci le tue" on public.structures for insert with check (auth.uid() = owner);
drop policy if exists "smonta le tue" on public.structures;
create policy "smonta le tue" on public.structures for delete using (auth.uid() = owner);

drop policy if exists "vedi i tuoi regali" on public.gifts;
create policy "vedi i tuoi regali" on public.gifts for select using (auth.uid() = to_id or auth.uid() = from_id);
drop policy if exists "manda regali" on public.gifts;
create policy "manda regali" on public.gifts for insert with check (auth.uid() = from_id and to_id <> from_id);
drop policy if exists "ritira i tuoi regali" on public.gifts;
create policy "ritira i tuoi regali" on public.gifts for update using (auth.uid() = to_id) with check (auth.uid() = to_id);

-- Classifica (aggiunta nella versione 0.9.0: si può rieseguire tutto il file)
create table if not exists public.scores (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  nickname text not null,
  best_day int not null default 1,
  level int not null default 8,
  sieges int not null default 0,
  kills int not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists scores_rank on public.scores (best_day desc, level desc);
alter table public.scores enable row level security;
drop policy if exists "classifica visibile" on public.scores;
create policy "classifica visibile" on public.scores for select using (true);
drop policy if exists "il tuo punteggio" on public.scores;
create policy "il tuo punteggio" on public.scores for insert with check (auth.uid() = user_id);
drop policy if exists "aggiorna il tuo punteggio" on public.scores;
create policy "aggiorna il tuo punteggio" on public.scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
