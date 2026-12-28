-- Bhajan Tracker — Supabase Schema & Row Level Security (RLS)
-- Scope: User-owned tables keyed by auth.users(id) with UUID IDs, local YYYY-MM-DD dates,
-- updated_at timestamps, and deleted_at tombstones. No client-side encryption.
-- Never embed service_role keys in the client.

create extension if not exists pgcrypto;

-- 1. Profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  selected_guru text,
  custom_guru_name text,
  custom_sampradaya text,
  onboarding_complete boolean not null default false,
  naam_jap_level text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 2. Naam Jap entries
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  method text not null check (method in ('maala', 'counter', 'time')),
  category text check (category in ('maala', 'counter', 'inapp', 'time', 'typing')),
  source text check (source in ('tap', 'type', 'timer')),
  value numeric not null,
  chants numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists entries_user_date_idx
  on public.entries (user_id, local_date);

-- 3. Mantra Practice entries
create table if not exists public.mantra_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  method text not null check (method in ('maala', 'counter', 'time')),
  category text check (category in ('maala', 'counter', 'inapp', 'time', 'typing')),
  source text check (source in ('tap', 'type', 'timer')),
  value numeric not null,
  chants numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists mantra_entries_user_date_idx
  on public.mantra_entries (user_id, local_date);

-- 4. Target history (Naam & Mantra)
create table if not exists public.target_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  practice text not null check (practice in ('naam', 'mantra')),
  start_date date not null,
  unit text not null check (unit in ('naam', 'maala', 'time')),
  value numeric not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, practice, start_date)
);

create index if not exists target_history_user_practice_idx
  on public.target_history (user_id, practice, start_date);

-- 5. Brahmacharya days (treated identically to other habit tables)
create table if not exists public.brahmacharya_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, local_date)
);

create index if not exists brahmacharya_days_user_date_idx
  on public.brahmacharya_days (user_id, local_date);

-- 6. Wake Up entries
create table if not exists public.wakeup_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  wake_time text not null,
  bed_time text,
  is_night_vigil boolean not null default false,
  tz_offset_minutes integer,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, local_date)
);

create index if not exists wakeup_entries_user_date_idx
  on public.wakeup_entries (user_id, local_date);

-- 7. App settings (JSON payload per user)
create table if not exists public.settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  selected_mantra_id text,
  custom_mantra text,
  wakeup_window jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Enable Row Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.entries enable row level security;
alter table public.mantra_entries enable row level security;
alter table public.target_history enable row level security;
alter table public.brahmacharya_days enable row level security;
alter table public.wakeup_entries enable row level security;
alter table public.settings enable row level security;

-- Owner-only policies (auth.uid() = user_id)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'entries',
    'mantra_entries',
    'target_history',
    'brahmacharya_days',
    'wakeup_entries',
    'settings'
  ]
  loop
    execute format('drop policy if exists %I_select_own on public.%I', tbl, tbl);
    execute format('create policy %I_select_own on public.%I for select using (auth.uid() = user_id)', tbl, tbl);

    execute format('drop policy if exists %I_insert_own on public.%I', tbl, tbl);
    execute format('create policy %I_insert_own on public.%I for insert with check (auth.uid() = user_id)', tbl, tbl);

    execute format('drop policy if exists %I_update_own on public.%I', tbl, tbl);
    execute format('create policy %I_update_own on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', tbl, tbl);

    execute format('drop policy if exists %I_delete_own on public.%I', tbl, tbl);
    execute format('create policy %I_delete_own on public.%I for delete using (auth.uid() = user_id)', tbl, tbl);
  end loop;
end $$;

-- Explicit CRUD privileges for authenticated users (RLS still enforces row ownership)
revoke all on table
  public.profiles,
  public.entries,
  public.mantra_entries,
  public.target_history,
  public.brahmacharya_days,
  public.wakeup_entries,
  public.settings
from anon;

grant select, insert, update, delete on table
  public.profiles,
  public.entries,
  public.mantra_entries,
  public.target_history,
  public.brahmacharya_days,
  public.wakeup_entries,
  public.settings
to authenticated;

-- Single-transaction account-data cleanup RPC (authenticated owner only).
-- Deleting the auth.users row itself should be handled by a trusted Edge Function
-- using the server-side service_role key; this RPC safely clears all user rows in one transaction.
create or replace function public.delete_my_cloud_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.entries where user_id = uid;
  delete from public.mantra_entries where user_id = uid;
  delete from public.target_history where user_id = uid;
  delete from public.brahmacharya_days where user_id = uid;
  delete from public.wakeup_entries where user_id = uid;
  delete from public.settings where user_id = uid;
  delete from public.profiles where user_id = uid;
end;
$$;

revoke all on function public.delete_my_cloud_data() from public;
grant execute on function public.delete_my_cloud_data() to authenticated;