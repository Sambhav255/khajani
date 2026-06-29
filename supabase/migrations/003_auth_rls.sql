-- Drop open policies from 001_schema.sql
drop policy if exists "public read places"   on public.places;
drop policy if exists "public insert places" on public.places;
drop policy if exists "public update places" on public.places;
drop policy if exists "public delete places" on public.places;
drop policy if exists "public read ratings"   on public.ratings;
drop policy if exists "public insert ratings" on public.ratings;
drop policy if exists "public update ratings" on public.ratings;
drop policy if exists "public delete ratings" on public.ratings;

-- Authenticated users share all data
create policy "auth all places"  on public.places
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all ratings" on public.ratings
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
