# Khajani

A shared restaurant wishlist and food tracker for two people. Save restaurants you want to try, plan visits, rate after going, and explore everything on a map — all synced in real time.

## Features

- **Wishlist** — save restaurants from Google Places autocomplete with one tap
- **Status tracking** — Want to try → Planned → Visited, with planned date for upcoming visits
- **Dual ratings** — each person rates independently (½-star increments), displayed side by side
- **Map** — color-coded pins by status, tap for directions
- **Upcoming** — places with future planned dates, sorted soonest first
- **Real-time sync** — changes on one device appear instantly on the other via Supabase Realtime
- **PWA** — installable on iOS and Android (Add to Home Screen)
- **PIN gate** — shared PIN protects the app; identity (who you are) is saved per device

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database + Realtime | Supabase (Postgres + Realtime) |
| Maps | Google Maps JavaScript API |
| Places search | Google Places API (New) |
| Hosting | Vercel |

## Setup

### 1. Environment variables

Copy `.env.example` to `.env.local` and fill in all values:

```
NEXT_PUBLIC_SUPABASE_URL=       # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=  # Supabase anon/public key
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY= # Google Maps API key
KHAJANI_PIN=                    # 4–6 digit shared PIN (server-only)
```

### 2. Supabase

Create a project at [supabase.com](https://supabase.com), then run the migrations in order in the SQL editor:

```
supabase/migrations/001_schema.sql   — tables, RLS enabled
supabase/migrations/002_rls.sql      — open RLS policies
supabase/migrations/004_revert_open_rls.sql  — ensure open policies
supabase/migrations/005_half_star_ratings.sql — numeric stars column
```

Enable **Realtime** on the `places` and `ratings` tables in the Supabase dashboard (Table Editor → toggle Realtime).

### 3. Google Maps

1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable **Maps JavaScript API** and **Places API (New)**
3. Create an API key and restrict it to your domain
4. Add to `.env.local` as `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`

### 4. Run locally

```bash
npm install
npm run dev
```

### 5. Deploy to Vercel

1. Push to GitHub
2. Import the repo at [vercel.com](https://vercel.com)
3. Add all 4 environment variables in **Settings → Environment Variables** (including `KHAJANI_PIN`)
4. Deploy

After deploying, restrict the Google Maps API key to your Vercel domain in the Google Cloud Console.
