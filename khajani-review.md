# Khajani — Code Review & Fix List

A prioritized, actionable list of issues found in a review of the Khajani repo, written for an AI coding agent to execute. Each item has the **file(s)**, the **problem**, and a **suggested fix**. Work top-to-bottom; P0 is the only one that should be considered blocking.

> Context: Khajani is a Next.js 16 / React 19 / Supabase / Google Places PWA — a shared restaurant wishlist for two people (Sambhav & Sharbani), scoped to the Kathmandu Valley. Overall the codebase is clean and well-structured; these are improvements, not a rescue.

---

## P0 — Security: the database is world-readable and world-writable

**Files:** `supabase/migrations/001_schema.sql`, `src/components/layout/AuthGuard.tsx`, `src/context/IdentityContext.tsx`

**Problem:**
RLS is enabled but every policy is `using (true)` / `with check (true)`, and there is no real authentication — the "login" is just a name saved to `localStorage`. The Supabase URL and anon key ship in the client bundle (normal), but combined with permissive policies and public Realtime, **anyone with the site URL can read, insert, update, and delete all places and ratings**, and subscribe to live changes, from a browser console. The only thing protecting the data is the obscurity of the Vercel URL.

Note: the original PRD (§6, §12) specified Supabase Auth + `users`/`groups` tables + RLS scoped by group. The shipped schema dropped that. We don't need the full group model for two people, but we do need real auth.

**Fix (recommended, minimal):**
1. Enable Supabase Auth (email/password or magic link) and create the two accounts (Sambhav, Sharbani).
2. Replace the open policies with authenticated-only policies. In a new migration `supabase/migrations/003_auth_rls.sql`:

```sql
-- Drop the open policies
drop policy if exists "public read places"   on public.places;
drop policy if exists "public insert places" on public.places;
drop policy if exists "public update places" on public.places;
drop policy if exists "public delete places" on public.places;
drop policy if exists "public read ratings"   on public.ratings;
drop policy if exists "public insert ratings" on public.ratings;
drop policy if exists "public update ratings" on public.ratings;
drop policy if exists "public delete ratings" on public.ratings;

-- Authenticated-only access (both users share all data)
create policy "auth all places"  on public.places
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all ratings" on public.ratings
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
```

3. Add a real login screen backed by Supabase Auth and an auth-state listener. Keep the existing name-picker UX as a lightweight layer for "which of us is rating" **only if** you still want the two of them to share one logged-in identity — but the cleaner path is to derive `myName` from the authenticated user (e.g. map `user.email` → `'Sambhav' | 'Sharbani'`) instead of a `localStorage` pick, so identity can't be spoofed by editing localStorage.
4. Gate the app on a real session in `AuthGuard` (check `supabase.auth.getSession()` / `onAuthStateChange`) instead of just the presence of a localStorage name.

**Acceptance:** an unauthenticated `fetch`/console call against the `places` table returns no rows and cannot insert. Both real users can still read/write everything after logging in.

---

## P1 — Realtime INSERT can create duplicate cards

**File:** `src/hooks/usePlaces.ts`

**Problem:**
The Realtime INSERT handler unconditionally prepends the new row:
```js
setPlaces((prev) => [payload.new as Place, ...prev]);
```
If an INSERT event races with a `fetchPlaces()` (common on the device that just added a place, or on websocket reconnect), the same row appears twice → duplicate React `key` → a ghost card.

**Fix:** dedupe by `id` before prepending.
```js
if (payload.eventType === 'INSERT') {
  setPlaces((prev) =>
    prev.some((p) => p.id === (payload.new as Place).id)
      ? prev
      : [payload.new as Place, ...prev]
  );
}
```
Optionally apply the same guard logic to UPDATE (it already maps by id, so it's fine) and confirm DELETE handles a missing id gracefully (it does).

**Acceptance:** adding a place from one device never shows two identical cards; no duplicate-key console warning.

---

## P1 — Multiple Supabase clients and colliding Realtime channels

**Files:** `src/lib/supabase/client.ts`, `src/hooks/usePlaces.ts`, `src/hooks/useRatings.ts`, `src/hooks/useAllRatings.ts`

**Problem:**
Every hook does `useRef(createClient()).current`, so each mounted component creates its **own** browser client and its **own** websocket. Worse, channels are created with hard-coded shared names (e.g. `'khajani-places'`, `'khajani-all-ratings'`). When wishlist + map + detail are mounted near each other, you get multiple clients and same-named channels, which is wasteful and can cause subscription collisions.

**Fix:**
1. Make the browser client a module-level singleton:
```ts
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export function createClient() {
  if (browserClient) return browserClient;
  browserClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  return browserClient;
}
```
2. Give each channel a unique name where appropriate (e.g. include a random suffix or the placeId for per-place channels — `useRatings` already scopes by `placeId`, good; `usePlaces` and `useAllRatings` are app-wide singletons so a single stable channel each is fine **once** there's only one subscriber).
3. **Better architecture:** lift `places` into a React context/provider so there is exactly one `usePlaces` subscription for the whole app, and have wishlist/map/detail read from it. This removes redundant fetches and subscriptions entirely.

**Acceptance:** one websocket connection in the Network tab regardless of how many screens are visited; no duplicate subscription warnings.

---

## P2 — "Open today" hours highlight can be off by a day

**File:** `src/app/(app)/places/[id]/page.tsx`

**Problem:**
```js
const todayDow = new Date().getDay();
const todayIdx = todayDow === 0 ? 6 : todayDow - 1; // assumes Monday-first
```
This assumes Google's `regularOpeningHours.weekdayDescriptions` array is always Monday-first. Google returns it in the place's locale order, which can be Sunday-first — when it is, the wrong day gets bolded as "today".

**Fix:** match on the day **name** in each string rather than the array index. Build today's weekday name (`new Date().toLocaleDateString('en-US', { weekday: 'long' })`) and compare against the `day` portion you already parse out of each line (`h.slice(0, colonIdx)`), case-insensitively.

**Acceptance:** the highlighted "today" row matches the actual current weekday regardless of whether Google returns Sunday- or Monday-first data.

---

## P2 — `price_level === 0` ("Free") treated as falsy

**Files:** `src/app/(app)/places/[id]/page.tsx`, anywhere using `price_level` with `?`/`||`

**Problem:**
`priceSymbol()` in `src/lib/utils.ts` correctly handles `0`, but call sites use truthiness, e.g. `place.price_level ? priceSymbol(...) : null`, which drops a legitimate `0`. Same falsy trap exists for `lat`/`lng` guarded with `|| undefined` (harmless for Kathmandu since 0,0 isn't local, but still incorrect).

**Fix:** use explicit null checks. Replace truthiness with `!= null`:
```js
const priceStr = place.price_level != null ? priceSymbol(place.price_level) : null;
```
Audit `add/page.tsx` and the detail page for `?`/`||` on numeric fields (`price_level`, `lat`, `lng`, `google_rating`) and switch to `?? undefined` / `!= null` consistently.

**Acceptance:** a place with `price_level = 0` still renders a price indicator; numeric `0` is never silently dropped.

---

## P3 — Smaller polish items

**Manual entries are invisible on the map** — `src/components/map/KhajaniMap.tsx` skips `if (!place.lat || !place.lng)`, and manual adds store no coords (by design). Add a small "not on map — no location set" hint on such cards (`PlaceCard`) so it isn't confusing. Optionally let users drop a pin / enter coords for manual places.

**Deprecated `google.maps.Marker`** — `src/components/map/KhajaniMap.tsx` uses `google.maps.Marker`, which Google has deprecated in favor of `AdvancedMarkerElement`. Still works; migrate when convenient to silence warnings and stay current.

**Status revert loses planned date** — `src/hooks/usePlaces.ts` `updateStatus` nulls `planned_date` when moving to `visited`; flipping back to `planned` starts blank. Confirm this is intended; if not, preserve the date.

**Fail-fast on missing env vars** — `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/google/loader.ts` use `process.env.X!`. A missing key throws a cryptic runtime error. Add a clear startup check that surfaces a readable message naming the missing variable.

**Accessibility** — add `aria-label` to icon-only buttons: the delete trash-can and "Get directions" in `places/[id]/page.tsx`, and the 🎲 "Surprise me" button in `wishlist/page.tsx`. Verify `src/components/ui/StarRating.tsx` is keyboard-operable (arrow keys / focusable, with `role`/`aria-label`).

**Dead/inconsistent config** — `src/hooks/useGroup.ts` and `src/hooks/useAuth.ts` are just re-exports of the identity context (leftovers from the abandoned group model); remove or repurpose once real auth lands. Also `package.json` `dev` script runs `next dev --webpack` while `next.config.ts` configures `turbopack` — pick one to avoid confusion.

---

## Suggested order of work
1. **P0 auth + RLS** (do before sharing the URL anywhere).
2. **P1 dedupe** and **P1 singleton client / lifted context** (correctness + resource usage).
3. **P2 hours day-match** and **P2 falsy `0`** (data-accuracy bugs).
4. **P3 polish** as time allows.

After P0–P1, manually test with both users logged in on two devices: add, plan, visit, rate, delete — and confirm changes sync live and no duplicates appear.
