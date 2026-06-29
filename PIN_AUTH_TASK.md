# Claude Code task: Replace magic-link auth with shared PIN

Supabase is already configured (migration `004_revert_open_rls.sql` applied). Your job is the **app code only**.

## Goal

Remove email magic-link login. Replace with:

1. **Shared PIN** (one PIN for Sambhav + Sharbani)
2. **Who are you?** picker (Sambhav / Sharbani) — same as before
3. No Supabase Auth — database uses anon key + open RLS (already live)

## Target UX

```
Open app → Enter PIN → Pick Sambhav or Sharbani → Wishlist
```

No email. PIN remembered on device via httpOnly cookie.

---

## Implementation spec

### 1. Environment

Add to `.env.local` and `.env.example` (server-only, **not** `NEXT_PUBLIC_`):

```
KHAJANI_PIN=<pick a 4-6 digit PIN, e.g. 2847>
```

Add to Vercel env vars when deploying.

### 2. API route: `src/app/api/unlock/route.ts`

- `POST` body: `{ "pin": string }`
- Compare `pin` to `process.env.KHAJANI_PIN` (use timing-safe compare if easy, optional)
- On match: set httpOnly cookie `khajani_unlocked=1`, `maxAge: 60*60*24*365`, `sameSite: 'lax'`, `secure` in production
- Return `{ ok: true }` or `401 { error: 'Wrong PIN' }`

Optional `DELETE` handler to clear cookie (for "lock app" on profile).

### 3. Middleware: `src/middleware.ts`

- For routes under `/(app)/` (wishlist, map, add, profile, upcoming, places/*):
  - If cookie `khajani_unlocked` is missing → redirect to `/` (or `/unlock`)
- Exclude: `/`, `/api/*`, `/_next/*`, static files, `/auth/*` (will be deleted)

Or handle gate entirely in `AuthGuard` without middleware — middleware is preferred so data hooks don't fire before unlock.

### 4. Rewrite `src/components/layout/AuthGuard.tsx`

Remove all magic-link / email UI. Two steps:

**Step A — PIN (if not unlocked)**  
- Single `<input type="password" inputMode="numeric">` + Submit  
- `fetch('/api/unlock', { method: 'POST', body: JSON.stringify({ pin }) })`  
- On success, set local state `unlocked = true` (cookie is set by API)

**Step B — Identity (if unlocked but no `myName`)**  
- Keep existing Sambhav / Sharbani buttons (rose styling)

**Step C** — render `children`

Remove `session`, `sent`, `email`, `handleSendMagicLink` entirely.

### 5. Rewrite `src/context/IdentityContext.tsx`

Revert to **localStorage-only** identity (no Supabase Auth):

- `STORAGE_KEY = 'khajani_identity'`
- On mount: read `localStorage`, validate against `USERS`
- `setMyName(name)` → `localStorage.setItem` + state
- Remove: `session`, `signOut` via `supabase.auth`, `onAuthStateChange`, `getSession`, `updateUser`
- Add `clearIdentity()` for profile switcher if needed
- Keep `ready` flag to avoid hydration mismatch (existing pattern)
- `partnerName` derived from `myName` as today

### 6. Profile page `src/app/(app)/profile/page.tsx`

- Replace "Sign out" with **"Lock app"** → `DELETE /api/unlock` + `clearIdentity()` + redirect `/`
- Optional: **"Switch person"** → `clearIdentity()` only (stay unlocked)

### 7. Delete dead auth code

- Delete `src/app/auth/callback/route.ts` (and `auth/` folder)
- Remove any `signInWithOtp`, `exchangeCodeForSession`, `signOut` usage
- `src/lib/supabase/client.ts` stays as browser anon client (no auth changes needed)
- `src/lib/supabase/server.ts` — remove auth/cookie session code if only used by callback; simplify if possible

### 8. Update docs

- `CURSOR.md` — identity model section: PIN + localStorage, not magic link
- `SUPABASE_SETUP.md` — add note at top: **auth users + magic link superseded by PIN gate + open RLS**

Do **not** re-enable auth RLS policies.

---

## Files likely touched

| File | Action |
|------|--------|
| `src/app/api/unlock/route.ts` | Create |
| `src/middleware.ts` | Create |
| `src/components/layout/AuthGuard.tsx` | Rewrite |
| `src/context/IdentityContext.tsx` | Rewrite |
| `src/app/(app)/profile/page.tsx` | Update buttons |
| `src/app/auth/callback/route.ts` | Delete |
| `.env.example` | Add `KHAJANI_PIN` |
| `CURSOR.md` | Update identity section |

---

## Verify

1. `npm run dev`
2. Open `/wishlist` → should redirect or show PIN screen
3. Wrong PIN → error message
4. Correct PIN → Sambhav / Sharbani picker
5. Pick name → wishlist loads with existing places
6. Refresh page → should skip PIN (cookie) but keep identity (localStorage)
7. Profile → Lock app → PIN required again
8. No console errors about legacy Places or auth

---

## Security note (for README one-liner)

PIN + obscurity of URL is intentional for a two-person app. Anon key + open RLS means anyone with the URL **and** PIN can access data. Do not commit `KHAJANI_PIN` or put it in `NEXT_PUBLIC_*`.
