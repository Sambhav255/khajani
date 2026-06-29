# Khajani — Supabase Setup Instructions for Cursor

> **Auth model update:** Magic-link email auth and Supabase Auth users have been superseded by a shared PIN gate (`KHAJANI_PIN` env var) + httpOnly cookie, with open RLS on all tables. Do **not** re-create auth users or apply auth-gated RLS policies. The app uses the anon key with open `using (true)` policies.

You have a live Supabase connection. Execute every step below in order using that connection. Do not skip steps. After each SQL block, confirm it ran without errors before moving on.

---

## Step 1 — Run the schema migration

The base schema may or may not already exist. Run this idempotently:

```sql
-- Places table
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

-- Ratings table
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

-- RLS must be on
alter table public.places  enable row level security;
alter table public.ratings enable row level security;
```

---

## Step 2 — Apply secure RLS policies

Drop the old open policies (safe to run even if they don't exist) and create auth-gated ones:

```sql
-- Remove open policies
drop policy if exists "public read places"   on public.places;
drop policy if exists "public insert places" on public.places;
drop policy if exists "public update places" on public.places;
drop policy if exists "public delete places" on public.places;
drop policy if exists "public read ratings"  on public.ratings;
drop policy if exists "public insert ratings" on public.ratings;
drop policy if exists "public update ratings" on public.ratings;
drop policy if exists "public delete ratings" on public.ratings;

-- Only authenticated users can read or write anything
create policy "auth all places" on public.places
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "auth all ratings" on public.ratings
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
```

---

## Step 3 — Enable Realtime

Both tables need to be in the Supabase Realtime publication so live sync between Sambhav's and Sharbani's phones works:

```sql
alter publication supabase_realtime add table public.places, public.ratings;
```

If this errors with "relation already exists in publication", that's fine — it means it was already done. Continue.

---

## Step 4 — Create the two user accounts

Create exactly two auth users. These are the only people who will ever use this app.

Use the Supabase Auth admin API (or the MCP equivalent) to invite/create:

1. **Sambhav** — email: `sambhavlamichhane25@gmail.com`
2. **Sharbani** — ask the user what Sharbani's email address is before creating this account, then create it

For each user:
- Set `email_confirm = true` so they don't need to confirm via email before the first magic-link login works
- Do **not** set a password — the app uses passwordless magic links only

If your connection supports it, the SQL equivalent is:

```sql
-- Check who already exists
select email, created_at, email_confirmed_at
from auth.users
order by created_at;
```

Run this first and show the result. If either user already exists, skip creating them.

---

## Step 5 — Set the Site URL for magic-link redirects

In Supabase Authentication settings, the `Site URL` must be set so magic-link emails redirect to the correct domain.

Run this SQL to check the current value:

```sql
select key, value
from vault.secrets
where key = 'site_url';
```

Then set it via the Supabase dashboard: **Authentication → URL Configuration → Site URL**.

Set it to the production Vercel URL once deployed (e.g. `https://khajani.vercel.app`). For local dev, also add `http://localhost:3000` to the **Redirect URLs** allowlist on that same page.

---

## Step 6 — Verify everything

Run these queries and confirm the output matches expectations:

```sql
-- Should show 2 policies on each table (one 'auth all' each)
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- Should show places and ratings in the publication
select pubname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime';

-- Should show the two users (or however many have been created)
select email, email_confirmed_at, created_at
from auth.users
order by created_at;
```

Expected results:
- `pg_policies`: two rows — `auth all places` and `auth all ratings`. No `public *` policies.
- `pg_publication_tables`: two rows — `places` and `ratings` under `supabase_realtime`.
- `auth.users`: one row for Sambhav (and one for Sharbani once created).

Report the actual query results so the user can confirm setup is complete.

---

## Notes for Cursor

- The Supabase project is `plzltznfhjmqxjsltjcz` (visible in the URL/anon key).
- This is a private two-person app. There are no other users or tenants.
- Do not create any additional tables, columns, or policies beyond what is specified here.
- If any step fails with a clear error, report the error message and stop — do not attempt workarounds.
