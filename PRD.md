# PRD — Khajani

*A shared restaurant wishlist, planner, and rating app for two people, scoped to the Kathmandu Valley.*

> **Khajani** blends *khaja* (snack/meal) with **Sharba-ni**, and echoes *khajana* (treasure) — "your snack treasure." Built by Sambhav & Sharbani.

---

## 1. Overview

### The problem
You and your girlfriend eat out often. New place ideas come up constantly — in conversation, on Instagram, from friends — but they get lost. There's no single place to (a) capture "we should try this," (b) decide *when* to go, and (c) remember whether a place was actually any good after you went.

### The solution
A simple, shared, mobile-friendly website where the two of you can:
1. **Save** places you want to try (a shared wishlist), auto-filled from Google.
2. **Plan** by tagging a place with a date you intend to go.
3. **Rate** places after visiting (simple 5 stars, each of you rates independently).
4. **Discover & locate** places on a Google Map centered on the Kathmandu Valley.

Both accounts see and edit the same data, so it stays in sync no matter who adds what.

### What success looks like
- You stop losing restaurant ideas — every "we should try that" lands in the app.
- Picking where to go this weekend takes 30 seconds, not a back-and-forth.
- Over time you build a personal, rated map of the valley's food scene that's *yours*.

---

## 2. Goals & non-goals

### Goals
- Frictionless capture: adding a place takes under 15 seconds.
- Real two-person sync: changes appear for both partners.
- Useful for *deciding* — filter by "want to try," "planned this week," "loved it."
- Map-first discovery within Kathmandu Valley.

### Non-goals (explicitly out of scope, at least for v1)
- Not a social network — no friends, followers, or public profiles.
- No reservations/booking integration.
- No reminders/notifications (you chose simple date-tagging, not a full calendar).
- No multi-dimensional rating (food/vibe/service) — single 5-star only.
- Not multi-city — built for the Kathmandu Valley, though nothing hard-codes against expanding later.

---

## 3. Target users

Exactly two people: **you and your girlfriend.** Each has their own login. The architecture supports a "shared group of 2," so the data model stays clean if you ever want to add a third person or fork it for friends — but the product is designed for a couple.

---

## 4. Core features

### 4.1 Add a place (with Google auto-fill)
- A search box queries Google Places. As you type "Trisara" or "Le Sherpa," matching Kathmandu Valley restaurants appear.
- Selecting a result auto-fills: **name, address, photo, opening hours, Google rating, price level, lat/lng, and Google Place ID.**
- One tap to save it to the shared wishlist.
- Optional fields you can add manually: a note ("the rooftop is the move"), cuisine tag, who suggested it.

### 4.2 Wishlist (the "want to try" list)
- A scrollable list/grid of saved places, each as a card: photo, name, area, Google rating, status.
- **Status** for every place is one of: `Want to try` → `Planned` → `Visited`.
- Filter and sort: by status, by area (Thamel, Jhamsikhel, Lazimpat, Patan, etc.), by Google rating, by date added.
- Search within your own saved places.

### 4.3 Plan (tag a date)
- On any place, set a **"planned date"** — the day you intend to go.
- Setting a date moves the place into `Planned` status.
- A lightweight **"Upcoming"** view lists everything with a future planned date, soonest first, so "what's the plan this week?" is one glance.
- No notifications, no calendar grid — intentionally minimal.

### 4.4 Rate & review
- After visiting, mark a place `Visited` and give it a **1–5 star rating.**
- **Each partner rates independently** — so a place can show *your* stars and *her* stars side by side. (Great for settling debates.)
- Optional short note per person ("too loud," "best momos in Patan").
- A place's card shows both ratings once both have rated.

### 4.5 Map view
- A Google Map centered on the Kathmandu Valley showing **pins for all your saved places.**
- Pin color/icon reflects status (e.g., grey = want to try, blue = planned, gold = visited & rated).
- Tap a pin → mini card with photo, ratings, and a **"Directions in Google Maps"** button (opens the native Maps app/site).
- Optional: a "search nearby" mode to discover new places on the map and add them directly.

---

## 5. Key user flows

**Flow A — Capture an idea (the most-used flow)**
Open app → tap "+" → type restaurant name → pick from Google results → tap Save. Done. It's now in the shared wishlist as `Want to try`.

**Flow B — Plan the weekend**
Open "Upcoming" or filter wishlist by `Want to try` → pick a place → set planned date → it shows up in Upcoming for both of you.

**Flow C — Rate after going out**
Open the place (or the "Planned" filter) → mark `Visited` → tap stars → optional note → save. Partner does the same separately.

**Flow D — Decide on the spot**
Open Map → see what's nearby and unvisited → tap a gold pin you both loved, or a grey one you've been meaning to try → "Directions."

---

## 6. Data model

A lightweight Postgres schema. The `group` concept ties the two of you together so all data is shared.

```
users            (managed by auth provider)
  id              uuid (pk)
  email           text
  display_name    text
  group_id        uuid (fk -> groups.id)

groups            -- a "household" of up to 2 (or more) people sharing data
  id              uuid (pk)
  name            text            -- e.g. "Us"
  created_at      timestamptz

places
  id              uuid (pk)
  group_id        uuid (fk -> groups.id)     -- shared ownership
  added_by        uuid (fk -> users.id)
  name            text
  google_place_id text                       -- from Google Places
  address         text
  area            text                       -- Thamel, Patan, Jhamsikhel...
  lat             double precision
  lng             double precision
  photo_url       text
  hours           jsonb                      -- opening hours from Google
  google_rating   numeric
  price_level     int                        -- 0-4 from Google
  cuisine         text
  note            text
  status          text  -- 'want_to_try' | 'planned' | 'visited'
  planned_date    date                       -- null unless planned
  created_at      timestamptz

ratings           -- one row per user per place (so both can rate)
  id              uuid (pk)
  place_id        uuid (fk -> places.id)
  user_id         uuid (fk -> users.id)
  stars           int    -- 1..5
  note            text
  visited_date    date
  created_at      timestamptz
  unique (place_id, user_id)
```

---

## 7. Recommended tech stack

Chosen to be **Cursor-friendly, fast to build, free for two users, and good at real-time sync.**

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript** | The default Cursor "just works" stack; responsive web out of the box. |
| Styling | **Tailwind CSS** | Fast, mobile-first; Cursor writes it well. |
| Auth + Database | **Supabase** (Postgres + Auth + Row-Level Security) | Two synced accounts, shared data, generous free tier, near-zero backend code. |
| Maps & places | **Google Maps Platform** — Maps JavaScript API + Places API | Map display, search, and auto-fill (see §8). |
| Hosting | **Vercel** | One-click deploy of Next.js, free tier, gives both of you a URL on your phones. |

This stack means you barely write a server — Supabase handles auth and the database, Vercel hosts the site, and most of your Cursor work is the React UI plus a few Supabase queries.

---

## 8. Google Maps integration (setup notes)

You'll need a **Google Cloud project with billing enabled** and an **API key**. Enable these APIs:

- **Maps JavaScript API** — renders the interactive map and pins.
- **Places API** — the search box autocomplete + place details (photo, hours, rating, price, place_id).
- *(Optional)* **Directions** — you can skip the API and just deep-link to Google Maps for directions, which is simpler and free.

**Cost note:** Google Maps Platform requires a billing account, but usage from just two people will be tiny and very likely free under Google's monthly free usage allowances. Still, treat it carefully:
- Set a **billing budget alert** (e.g., at $1) so you're never surprised.
- **Restrict the API key** to your Vercel domain and to only the APIs above.
- Cap daily quotas in the Cloud console.
- Pricing changes over time — check the current Google Maps Platform pricing page before launch.

**Kathmandu Valley scoping:** bias Places autocomplete and the map to the valley by setting the map's default center/bounds around Kathmandu (~27.7172° N, 85.3240° E) and passing a location bias to Places requests, so searches surface local results first.

---

## 9. Screens (MVP)

1. **Login / Sign-up** — email or Google sign-in via Supabase; first user creates the group, second joins via an invite link.
2. **Home / Wishlist** — the card list with filters (status, area, rating) and the "+" add button.
3. **Add Place** — Google search → pick → confirm/save.
4. **Place detail** — photo, Google info, status control, planned-date picker, both partners' star ratings + notes.
5. **Upcoming** — places with future planned dates, soonest first.
6. **Map** — pins by status, tap for mini-card + directions.

---

## 10. Build roadmap (suggested phases for Cursor)

**Phase 1 — Skeleton (get something on screen)**
Next.js + Tailwind project, Supabase connected, auth working, the two accounts linked to one group. Hardcode a couple of places to render cards.

**Phase 2 — Core CRUD**
Add Place form (manual entry first), wishlist list with status changes, place detail page. Get the database flow solid before adding Google.

**Phase 3 — Google integration**
Wire up Places autocomplete + auto-fill on the Add Place flow. Then the Map view with status-colored pins and the directions deep-link.

**Phase 4 — Planning & ratings**
Planned-date tagging + Upcoming view. Per-user 5-star ratings showing both partners' scores.

**Phase 5 — Polish & deploy**
Filters/sorting, mobile spacing, empty states, then deploy to Vercel and put it on both home screens.

Ship Phase 1–2 first and actually use it — it'll tell you what matters before you build the rest.

---

## 11. Open questions / decisions to revisit later
- Do you want a "surprise me" / random pick button for indecisive nights? (Easy, fun, optional.)
- Should `Visited` places drop off the map by default to reduce clutter, with a toggle to show them?
- Any interest in tracking *price actually paid* or *what you ordered* later? (Out of scope for v1, easy to add to the `ratings` table.)
- Expand beyond Kathmandu Valley someday? The schema already allows it.

---

## 12. Risks & mitigations
- **Google billing surprise** → budget alert + quota caps + key restrictions (see §8).
- **Two-account sync confusion** → use Supabase Row-Level Security so both users in a group read/write the same `places`/`ratings`, and test with both logins early.
- **Scope creep** → the calendar, notifications, and multi-dimensional ratings are deliberately out. Resist adding them until the simple version earns its keep.
