-- Places saved to the shared wishlist
create table if not exists public.places (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  google_place_id text,
  address         text,
  area            text,
  lat             double precision,
  lng             double precision,
  photo_url       text,
  hours           jsonb,
  google_rating   numeric,
  price_level     int,
  cuisine         text,
  note            text,
  status          text not null default 'want_to_try'
                  check (status in ('want_to_try', 'planned', 'visited')),
  planned_date    date,
  created_at      timestamptz default now()
);

-- Per-person ratings (one per person per place)
create table if not exists public.ratings (
  id           uuid primary key default gen_random_uuid(),
  place_id     uuid not null references public.places(id) on delete cascade,
  user_name    text not null,
  stars        int not null check (stars between 1 and 5),
  note         text,
  visited_date date,
  created_at   timestamptz default now(),
  unique (place_id, user_name)
);

-- Allow public read/write (no auth — personal couple app)
alter table public.places enable row level security;
alter table public.ratings enable row level security;

create policy "public read places"  on public.places for select using (true);
create policy "public insert places" on public.places for insert with check (true);
create policy "public update places" on public.places for update using (true);
create policy "public delete places" on public.places for delete using (true);

create policy "public read ratings"  on public.ratings for select using (true);
create policy "public insert ratings" on public.ratings for insert with check (true);
create policy "public update ratings" on public.ratings for update using (true);
create policy "public delete ratings" on public.ratings for delete using (true);

-- Enable Realtime for live sync between devices
alter publication supabase_realtime add table public.places, public.ratings;
