-- Shared catch metadata for the nearby list and the length board.
-- Photos are not a column: they stay in the browser.
-- The secret key (service_role) is the only role that can touch this table,
-- and only from the Next.js server.

create table if not exists public.shared_catches (
  id text primary key check (char_length(id) between 8 and 80),
  created_at timestamptz not null,
  device_id text not null check (char_length(device_id) between 8 and 80),
  nickname text not null check (char_length(nickname) between 1 and 24),
  species text not null check (species in ('Chinook', 'Coho', 'Sockeye', 'Pink', 'Chum')),
  length_cm numeric check (length_cm is null or (length_cm > 0 and length_cm < 200)),
  spot_id text not null,
  spot_name text not null,
  region text not null,
  kept boolean not null
);

create index if not exists shared_catches_region_created
  on public.shared_catches (region, created_at desc);

create index if not exists shared_catches_length
  on public.shared_catches (length_cm desc nulls last);

alter table public.shared_catches enable row level security;

revoke all on public.shared_catches from anon, authenticated;
grant select, insert, update, delete on public.shared_catches to service_role;
