-- Im Neon-Dashboard (SQL Editor) für dasselbe Projekt ausführen, das schon
-- die "recipes"-Tabelle enthält. Neue, eigenständige Tabellen, kein Konflikt.

create table if not exists hockey_coaches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url_key text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists hockey_entries (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references hockey_coaches(id) on delete cascade,
  entry_date date not null,
  types text[] not null default '{}', -- 'Training' | 'Coaching' | 'Schiedsrichter' | 'Sonstiges'
  team text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists hockey_entries_coach_date_idx
  on hockey_entries (coach_id, entry_date);
