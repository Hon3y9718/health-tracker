-- Run this in your Supabase SQL editor

create table if not exists daily_logs (
  id uuid default gen_random_uuid() primary key,
  log_date date not null unique,
  sleep boolean default false,
  fasting boolean default false,
  multivit boolean default false,
  b12 boolean default false,
  vitd boolean default false,
  exercise boolean default false,
  no_oily_food boolean default false,
  weight_kg numeric(5,2),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index for fast date lookups
create index if not exists daily_logs_date_idx on daily_logs(log_date desc);

-- Allow public read/write (since this is personal use, no auth needed)
alter table daily_logs enable row level security;
create policy "Allow all" on daily_logs for all using (true) with check (true);
