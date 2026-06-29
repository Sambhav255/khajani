# Khajani — Cursor Context

> **Khajani** = khaja (snack/meal) + Sharbani + khajana (treasure).
> A shared restaurant wishlist, planner, and rating app for **Sambhav & Sharbani**, scoped to the Kathmandu Valley.

**Build status:** compiles cleanly (`npm run build` passes). Needs real API keys to run.

---

## What this app does

Two people (Sambhav and Sharbani) use it on their phones to:
1. **Save** restaurants they want to try — one tap from Google Places autocomplete
2. **Plan** by tagging a date to a place — shows up in the Upcoming view
3. **Rate** after visiting — each person rates independently (1–5 stars + note), both ratings shown side by side
4. **Discover** on a map — pins color-coded by status, tap to get directions

There is **no login**. On first open, the app asks "Who are you? Sambhav / Sharbani" and saves the choice to `localStorage`. Both phones read from the same Supabase database — changes sync in real time via Supabase Realtime.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database + Realtime | Supabase (Postgres + Realtime) |
| Auth | Shared PIN (httpOnly cookie `khajani_unlocked`) + localStorage identity |
| Maps | Google Maps JavaScript API (`google.maps.Marker`, InfoWindow) |
| Places autocomplete | Google Places API (AutocompleteService + PlacesService) |
| Hosting target | Vercel |

---

## Project structure

```
src/
├── app/
│   ├── layout.tsx               # Root layout — wraps everything in IdentityProvider
│   ├── page.tsx                 # Redirects / → /wishlist
│   └── (app)/                   # All main screens (force-dynamic, no static prerender)
│       ├── layout.tsx           # Wraps children in AuthGuard + BottomNav
│       ├── wishlist/page.tsx    # Home: filtered/sorted place card list
│       ├── add/page.tsx         # Two-step: Google search → confirm → save
│       ├── places/[id]/page.tsx # Detail: photo, status stepper, date picker, dual ratings
│       ├── upcoming/page.tsx    # Places with future planned dates, soonest first
│       ├── map/page.tsx         # Google Map with status-colored pins
│       └── profile/page.tsx     # Identity switcher, partner display, stats
│
├── components/
│   ├── layout/
│   │   ├── AuthGuard.tsx        # Shows "Who are you?" picker if no identity set
│   │   ├── BottomNav.tsx        # Fixed bottom nav: List / Map / + / Upcoming / Profile
│   │   └── TopBar.tsx           # Sticky header with optional back button + right slot
│   ├── places/
│   │   ├── PlaceCard.tsx        # Card: photo, name, area, status badge, rating
│   │   ├── PlaceCardSkeleton.tsx
│   │   ├── PlaceFilters.tsx     # Status chips + area dropdown + sort select
│   │   ├── PlaceSearch.tsx      # Debounced Google Places autocomplete input
│   │   ├── PlacePreview.tsx     # Confirm card after Google pick (+ cuisine/note fields)
│   │   └── PlaceMiniCard.tsx    # Compact card shown inside map InfoWindow
│   ├── ratings/
│   │   ├── RatingForm.tsx       # Stars + note + visited date — for current user
│   │   └── StarRatingDisplay.tsx # Side-by-side: my rating | partner's rating
│   ├── map/
│   │   └── KhajaniMap.tsx       # Google Map (SSR-disabled), Marker per place (SVG pins, color-coded by status)
│   └── ui/
│       ├── Button.tsx           # primary / secondary / ghost / danger variants
│       ├── Badge.tsx            # StatusBadge (want_to_try/planned/visited) + generic Badge
│       ├── StarRating.tsx       # Interactive + read-only star widget
│       ├── Input.tsx
│       ├── Textarea.tsx
│       ├── DatePicker.tsx       # Thin wrapper around <input type="date">
│       ├── Modal.tsx            # Bottom-sheet modal with backdrop
│       └── Skeleton.tsx
│
├── context/
│   └── IdentityContext.tsx      # Provides myName, partnerName, setMyName — backed by localStorage
│
├── hooks/
│   ├── useAuth.ts               # Re-exports useIdentityContext (legacy alias)
│   ├── useGroup.ts              # Re-exports useIdentityContext (legacy alias)
│   ├── usePlaces.ts             # Full CRUD + Supabase Realtime subscription
│   └── useRatings.ts            # Fetch + upsert ratings for a place, split by user_name
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts            # createBrowserClient() singleton
│   │   └── server.ts            # createServerClient() with Next.js cookies (for server components)
│   ├── google/
│   │   ├── loader.ts            # getGoogleMapsLoader() — singleton Loader with API key
│   │   └── places.ts            # searchPlaces() and fetchPlaceDetails() with Kathmandu bias
│   └── utils.ts                 # cn(), formatDate(), priceSymbol(), statusLabel(), statusColor()
│
└── types/
    └── index.ts                 # Place, Rating, PlaceStatus, UserName, AddPlaceInput, USERS const
```

---

## Database schema

Two tables only. Run `supabase/migrations/001_schema.sql` in the Supabase SQL editor.

```sql
places (
  id              uuid pk
  name            text
  google_place_id text          -- from Google Places API
  address         text
  area            text          -- Thamel, Jhamsikhel, Lazimpat, Patan, etc.
  lat             double precision
  lng             double precision
  photo_url       text          -- fetched at save time via photo.getUrl()
  hours           jsonb
  google_rating   numeric
  price_level     int           -- 0-4
  cuisine         text
  note            text
  status          text          -- 'want_to_try' | 'planned' | 'visited'
  planned_date    date
  created_at      timestamptz
)

ratings (
  id           uuid pk
  place_id     uuid → places.id (cascade delete)
  user_name    text              -- 'Sambhav' or 'Sharbani'
  stars        int (1–5)
  note         text
  visited_date date
  created_at   timestamptz
  UNIQUE (place_id, user_name)
)
```

RLS is enabled but all policies are `using (true)` — publicly readable/writable. Fine for a two-person personal app.

---

## Identity model

Two-layer auth:

1. **PIN gate** — a shared 4–6 digit PIN stored in `KHAJANI_PIN` (server-only env var, never `NEXT_PUBLIC_`). On first visit, `AuthGuard` shows a PIN entry form. Correct PIN → `POST /api/unlock` → sets httpOnly cookie `khajani_unlocked=1` (1-year expiry). `src/proxy.ts` protects all `/(app)/` routes and redirects to `/` if the cookie is missing.

2. **Identity picker** — after unlocking, `AuthGuard` checks `localStorage.getItem('khajani_identity')`. If not set, shows Sambhav / Sharbani buttons. The choice is saved to `localStorage` and never shown again unless you tap "Switch person" on the Profile page.

**Lock app** (Profile page) → `DELETE /api/unlock` clears the cookie → next visit requires PIN again.
**Switch person** → clears `localStorage` identity only (stays unlocked).

`usePlaces` has no user dependency — it fetches all places.
`useRatings` uses `myName` / `partnerName` strings to split ratings into "mine" vs "theirs".

---

## Environment variables

Fill in `.env.local` (already exists with placeholders):

```
NEXT_PUBLIC_SUPABASE_URL=        # from Supabase Dashboard → Settings → API
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # same page, "anon public" key
SUPABASE_SERVICE_ROLE_KEY=       # same page — only used server-side if needed
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY= # Google Cloud Console → Credentials
KHAJANI_PIN=                     # 4-6 digit shared PIN — server-only, never NEXT_PUBLIC_
```

---

## Setup checklist (what needs to happen before first use)

### 1. Supabase

- [ ] Create a new project at supabase.com
- [ ] Open **SQL Editor** and run `supabase/migrations/001_schema.sql` (creates tables + RLS policies)
- [ ] Copy **Project URL** and **anon key** from Settings → API into `.env.local`
- [ ] Enable **Realtime** on the `places` table: Table Editor → places → Realtime toggle ON (needed for live sync between two phones)
- [ ] Enable **Realtime** on the `ratings` table too

### 2. Google Maps

- [ ] Create a project in [Google Cloud Console](https://console.cloud.google.com)
- [ ] Enable **Maps JavaScript API** and **Places API**
- [ ] Create an API key → restrict it to your Vercel domain (HTTP referrers)
- [ ] Set a **billing budget alert** at $1 — usage for two people is basically free but good practice
- [ ] Add the key to `.env.local` as `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`

### 3. Run locally

```bash
npm run dev
# open http://localhost:3000 on both your phone and hers (same WiFi or via ngrok)
```

### 4. Deploy to Vercel

- [ ] Push to a GitHub repo
- [ ] Import in [vercel.com](https://vercel.com) → it auto-detects Next.js
- [ ] Add all 5 env vars in Vercel → Settings → Environment Variables (including `KHAJANI_PIN`)
- [ ] Set Google API key HTTP referrer restriction to `*.vercel.app` or your custom domain
- [ ] Deploy → add to both home screens as a PWA (Share → Add to Home Screen on iOS)

---

## What still needs to be done / known gaps

### Must-do before daily use
- **Google Maps API key** — add real key to `.env.local` as `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. Without it, the search/map won't work. No Map ID needed — pins use `google.maps.Marker` with SVG icons (color-coded by status).
- **Supabase Realtime** — must be explicitly enabled per-table in the Supabase dashboard (not on by default).

### Nice to have
- **"Surprise me" button** on the wishlist — pick a random `want_to_try` place for indecisive nights. Easy to add.
- **Search within saved places** — filter the wishlist by name. Just a `<input>` filtering the `places` array client-side.
- **Opening hours display** on place detail — `place.hours.weekday_text` is already stored as JSON, just needs rendering.
- **Pull-to-refresh** on wishlist and map — `usePlaces` already exposes `refetch()`.
- **Map "search nearby"** — `PlaceSearch` component could be embedded in the map view to add directly from the map.
- **Visited date auto-fill** — when marking a place as Visited, default `visited_date` to today in the rating form (it currently does, but double-check UX flow).

### Out of scope (deliberately)
- Notifications / reminders
- Multi-dimensional ratings (food/vibe/service)
- Multi-city support (schema is already city-agnostic if needed later)
- Social features

---

## Key conventions

- All data-fetching hooks live in `src/hooks/` and use the Supabase browser client directly — no API routes needed for CRUD.
- `KhajaniMap` must stay `dynamic(..., { ssr: false })` in the page — Google Maps requires `window`.
- `PlaceSearch` calls `searchPlaces()` which lazy-loads the Google Maps SDK on first keystroke — no upfront bundle cost.
- Status transitions: setting `planned_date` → auto-sets status to `planned`. Clearing it → reverts to `want_to_try`. Marking `visited` → clears `planned_date`.
- Photo URLs from Google Places are fetched at save time via `photo.getUrl({ maxWidth: 800 })` and stored in `photo_url` — this avoids re-calling the API later and keeps the key off the client after the initial add.
