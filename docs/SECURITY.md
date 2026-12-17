# Security Controls & Audit Procedures

## 1. Security Boundaries

- **Credentials Separation**:
  - Client & SSR clients use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`).
  - `SUPABASE_SECRET_KEY` (`sb_secret_...`) lives strictly in `server-only` [admin.ts](file:///c:/Users/Zenity/Documents/Server%20Minecraft/Website/src/lib/supabase/admin.ts) and is never prefixed with `NEXT_PUBLIC_`.
  - `sanitizePublicErrorMessage()` strips secret-bearing strings before returning errors to clients.
- **Database Row Level Security (RLS)**:
  - Enabled on `public.profiles`, `public.user_roles`, and `storage.objects`.
  - `public.profiles` permits public `SELECT` only when `is_public = TRUE` and owner `SELECT`/`UPDATE` when `auth.uid() = id`, with column-level `GRANT UPDATE` excluding `id`, `username_normalized`, and timestamps.
  - `public.user_roles` denies all `anon` and `authenticated` table access directly; only `public.get_my_role()` (own role) and `service_role`-only `public.has_min_role()` run inside `SECURITY DEFINER SET search_path = public, pg_temp`.
- **Anti-Escalation & Input Validation**:
  - `profileUpdateSchema`, `registerFormSchema`, `loginFormSchema`, `forgotPasswordSchema`, and `resetPasswordSchema` use `.strict()` to reject unexpected/privilege fields (`FORBIDDEN_PROFILE_FIELDS`).
  - `handle_new_user()` trigger ignores any role metadata in `raw_user_meta_data` and inserts `'member'`.
- **Ownership & IDOR Prevention**:
  - `requireProfileOwnership()` derives identity strictly from `supabase.auth.getUser()`.
  - `avatarPath` updates are verified server-side (`avatarPath.startsWith("${user.id}/")`), in PostgreSQL (`trg_profiles_normalize`), and in Storage RLS (`(storage.foldername(name))[1] = auth.uid()::text`).
  - `avatars` and `schematics` buckets are both **private** (`public = FALSE`). Short-lived signed URLs for avatars are generated strictly on the server via `resolveAuthorizedAvatarUrl()` (`src/lib/supabase/storage.ts`) only after verifying `isPublic === true` or owner identity (`viewerUserId === profile.id`).
  - `schematics` is guarded by default-deny plus an `AS RESTRICTIVE` storage policy blocking all `anon` and `authenticated` access.
- **CSRF / Origin Checks & Open Redirect Protection**:
  - `PATCH /api/profiles/me` validates `Origin` via `validateSameOrigin()`.
  - `/auth/callback` validates `next` with `sanitizeRedirectPath()` to allow internal paths only.
- **Rate Limiting**:
  - `src/lib/security/rate-limit.ts` provides a `RateLimiter` contract ready for Upstash Redis without claiming an unsafe in-memory limiter protects serverless functions.

---

## 2. Security Verification Procedures

### Automated Checks (Local / CI)
1. `npm test` — Runs unit, API route, middleware, validation, authorization, and static SQL migration assertions.
2. `npm run typecheck` & `npm run lint` & `npm run build` — Confirms strict TypeScript and Next.js production bundle integrity.
3. Scan `.next/static/chunks/**/*.js` to confirm `SUPABASE_SECRET_KEY` and `createAdminClient` never enter browser bundles.

### Live Supabase Database & RLS Checks (Staging / Local Docker)
Run after linking or starting Supabase locally:
1. Run `supabase/tests/rls_and_security.sql` via `psql` to test `anon`, `authenticated` (User A vs User B), private profile visibility, `user_roles` isolation, and signup trigger metadata hardening inside a rolled-back transaction.
2. Test avatar upload ownership via Supabase Studio / client:
   - User A uploads `avatars/{userA_id}/avatar.png` -> allowed.
   - User A attempts upload to `avatars/{userB_id}/hijack.png` -> rejected by Storage RLS.
   - Oversized (> 2 MB) or non-image upload to `avatars` -> rejected by bucket limits.
   - Any direct client upload/download on `schematics` bucket -> rejected by `schematics_deny_direct_client_access`.
3. Test auth flows end-to-end:
   - Signup creates `profiles` + `user_roles ('member')` without duplicating rows.
   - Logout clears SSR cookies and `/dashboard` redirects to `/login`.
   - `PATCH /api/profiles/me` with `{"role":"owner"}` returns HTTP `400`.
   - `GET /api/staff/me` returns HTTP `403` for regular `'member'` accounts and `200` only after manual SQL promotion in `public.user_roles`.
