-- WARNING: deletes ALL EventSnap events, uploads and reactions, then rebuilds.
-- Other schemas, Storage files and Google Drive files are not touched.
begin;
drop schema if exists eventsnap cascade;

-- EventSnap setup and upgrade. Safe to run again; keeps existing data.
create schema if not exists eventsnap;

create table if not exists eventsnap.events (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  drive_folder_id text not null,
  cover_path text,
  is_open boolean not null default true
);

create table if not exists eventsnap.uploads (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references eventsnap.events on delete cascade,
  drive_file_id text unique not null,
  thumb_path text,
  mime_type text not null,
  guest_id uuid not null,
  guest_name text,
  caption text,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- Upgrades for tables made by an earlier version
alter table eventsnap.events add column if not exists cover_path text;
alter table eventsnap.uploads add column if not exists caption text;

create index if not exists uploads_event_created_idx on eventsnap.uploads (event_id, created_at desc);

create table if not exists eventsnap.reactions (
  upload_id uuid references eventsnap.uploads on delete cascade,
  guest_id uuid,
  emoji text not null check (emoji in ('❤️','😂','😮','👏')),
  created_at timestamptz not null default now(),
  primary key (upload_id, guest_id)
);

-- No policies on purpose: only the server (service_role) can access these.
alter table eventsnap.events enable row level security;
alter table eventsnap.uploads enable row level security;
alter table eventsnap.reactions enable row level security;

grant usage on schema eventsnap to service_role;
grant all on all tables in schema eventsnap to service_role;
alter default privileges in schema eventsnap grant all on tables to service_role;

insert into storage.buckets (id, name, public)
values ('eventsnap-thumbs', 'eventsnap-thumbs', true)
on conflict (id) do nothing;

notify pgrst, 'reload schema';

commit;
