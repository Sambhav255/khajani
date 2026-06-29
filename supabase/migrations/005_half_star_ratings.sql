-- Allow half-star ratings (0.5 increments) in the ratings table
alter table public.ratings
  alter column stars type numeric(3,1) using stars::numeric(3,1);

-- Drop the old integer check constraint (Postgres names it ratings_stars_check)
alter table public.ratings
  drop constraint if exists ratings_stars_check;

-- Re-add with decimal range; app ensures 0.5 increments
alter table public.ratings
  add constraint ratings_stars_check check (stars >= 0.5 and stars <= 5);
