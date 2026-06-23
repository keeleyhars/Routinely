-- Routinely — database schema (Step 2)
-- Run this in the Supabase SQL Editor. It creates the 7 tables from the data model
-- in CLAUDE.md, and opens them up for this single-user, no-login app.
--
-- Safe to re-run: every table uses "create table if not exists".

-- 1. Recurring tasks — the daily checklist template.
create table if not exists recurring_tasks (
  id         uuid primary key default gen_random_uuid(),
  title      text    not null,
  sort_order integer not null default 0,
  active     boolean not null default true
);

-- 2. Recurring task log — which recurring task was ticked off on which day.
--    One row per task per day (that's what the unique rule enforces).
create table if not exists recurring_task_log (
  id                uuid primary key default gen_random_uuid(),
  recurring_task_id uuid not null references recurring_tasks (id) on delete cascade,
  date              date    not null,
  completed         boolean not null default false,
  unique (recurring_task_id, date)
);

-- 3. Tasks — the general ad-hoc to-do list for a given day.
create table if not exists tasks (
  id         uuid primary key default gen_random_uuid(),
  title      text    not null,
  completed  boolean not null default false,
  date       date    not null,
  created_at timestamptz not null default now()
);

-- 4. Priorities — the 3–4 important tasks for a day.
create table if not exists priorities (
  id         uuid primary key default gen_random_uuid(),
  title      text    not null,
  completed  boolean not null default false,
  date       date    not null,
  sort_order integer not null default 0
);

-- 5. Time blocks — items with a specific time (meetings, filming, calls).
create table if not exists time_blocks (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  start_time time not null,
  date       date not null
);

-- 6. Notes — one free-text note per day.
create table if not exists notes (
  id      uuid primary key default gen_random_uuid(),
  date    date not null unique,
  content text not null default ''
);

-- 7. Reflections — one end-of-day reflection per day.
create table if not exists reflections (
  id                 uuid primary key default gen_random_uuid(),
  date               date not null unique,
  productivity_score integer check (productivity_score between 1 and 5),
  notes              text not null default ''
);

-- -------------------------------------------------------------------------
-- Access rules (Row Level Security).
-- This is a personal, single-user app with no login, so we turn security ON
-- (Supabase best practice) and then add one rule per table that allows full
-- read/write access. If we add a login later, we tighten these rules.
-- -------------------------------------------------------------------------
alter table recurring_tasks    enable row level security;
alter table recurring_task_log enable row level security;
alter table tasks              enable row level security;
alter table priorities         enable row level security;
alter table time_blocks        enable row level security;
alter table notes              enable row level security;
alter table reflections        enable row level security;

create policy "Allow all (personal app)" on recurring_tasks    for all using (true) with check (true);
create policy "Allow all (personal app)" on recurring_task_log for all using (true) with check (true);
create policy "Allow all (personal app)" on tasks              for all using (true) with check (true);
create policy "Allow all (personal app)" on priorities         for all using (true) with check (true);
create policy "Allow all (personal app)" on time_blocks        for all using (true) with check (true);
create policy "Allow all (personal app)" on notes              for all using (true) with check (true);
create policy "Allow all (personal app)" on reflections        for all using (true) with check (true);

-- -------------------------------------------------------------------------
-- Step 10 addition: categories (subheadings) for the daily recurring tasks.
-- -------------------------------------------------------------------------
create table if not exists recurring_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text    not null,
  sort_order integer not null default 0
);

alter table recurring_categories enable row level security;
create policy "Allow all (personal app)" on recurring_categories for all using (true) with check (true);

-- Link each recurring task to a category. Deleting a category removes its tasks.
alter table recurring_tasks
  add column if not exists category_id uuid references recurring_categories (id) on delete cascade;

-- Seed the four starting categories (only if the table is currently empty).
insert into recurring_categories (name, sort_order)
select v.name, v.sort_order
from (values ('Film', 0), ('Edit', 1), ('Post', 2), ('Scroll', 3)) as v(name, sort_order)
where not exists (select 1 from recurring_categories);
