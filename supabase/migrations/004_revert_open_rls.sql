-- Remove auth-gated policies
drop policy if exists "auth all places" on public.places;
drop policy if exists "auth all ratings" on public.ratings;

-- Restore open policies (two-person private app; gate is app-level PIN)
create policy "public read places"   on public.places for select using (true);
create policy "public insert places" on public.places for insert with check (true);
create policy "public update places" on public.places for update using (true);
create policy "public delete places" on public.places for delete using (true);

create policy "public read ratings"   on public.ratings for select using (true);
create policy "public insert ratings" on public.ratings for insert with check (true);
create policy "public update ratings" on public.ratings for update using (true);
create policy "public delete ratings" on public.ratings for delete using (true);
