-- Spusti v Supabase: SQL Editor -> New query -> Run
create extension if not exists pgcrypto;

create table if not exists public.planner_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('Písomka','Úloha','Prebrať učivo','Projekt')),
  title text not null,
  school_class text not null check (school_class in ('5A','5B','5C','6A','6B','6C','7A','7B','7C','8A','8B','8C','9A','9B','9C')),
  subject text not null check (subject in ('INF','TCH')),
  event_date date not null,
  note text default '',
  created_at timestamptz not null default now()
);
alter table public.planner_entries enable row level security;
drop policy if exists "owner entries select" on public.planner_entries;
create policy "owner entries select" on public.planner_entries for select to authenticated using (auth.uid() = user_id);
drop policy if exists "owner entries insert" on public.planner_entries;
create policy "owner entries insert" on public.planner_entries for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "owner entries delete" on public.planner_entries;
create policy "owner entries delete" on public.planner_entries for delete to authenticated using (auth.uid() = user_id);
drop policy if exists "owner entries update" on public.planner_entries;
create policy "owner entries update" on public.planner_entries for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "owner subscriptions select" on public.push_subscriptions;
create policy "owner subscriptions select" on public.push_subscriptions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "owner subscriptions insert" on public.push_subscriptions;
create policy "owner subscriptions insert" on public.push_subscriptions for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "owner subscriptions update" on public.push_subscriptions;
create policy "owner subscriptions update" on public.push_subscriptions for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "owner subscriptions delete" on public.push_subscriptions;
create policy "owner subscriptions delete" on public.push_subscriptions for delete to authenticated using (auth.uid() = user_id);

-- Technická tabuľka proti duplicitnému rannému upozorneniu.
create table if not exists public.push_daily_sends (
  marker text primary key,
  sent_at timestamptz not null default now()
);
alter table public.push_daily_sends enable row level security;
-- Prístup má iba serverový service-role kľúč; klient nedostáva žiadnu politiku.
