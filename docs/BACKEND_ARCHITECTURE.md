# Backend Architecture (Supabase)

Lunex Community's backend runs exclusively on **Supabase** (PostgreSQL + Auth + Storage + Row Level Security) integrated with **Next.js 15.5.29 App Router** via `@supabase/ssr` and `@supabase/supabase-js`.

## Scope Implemented

- **Auth & SSR Session Lifecycle**: `src/middleware.ts` refreshes tokens via `supabase.auth.getClaims()` and protects `/dashboard` and `/settings/*`.
- **Auth Workflows**: Registration, Login, Logout, Password Recovery, and Email Verification using Supabase Auth + `/auth/callback`.
- **PostgreSQL Database & RLS**: `public.profiles`, `public.user_roles`, `on_auth_user_created` signup trigger, role helpers, and strict RLS policies.
- **Storage Buckets & Policies**: `avatars` (public reads for public profiles, owner-only authenticated image uploads <= 2 MB) and `schematics` (private bucket reserved for Phase 2 moderation/server downloads).
- **Member UI Integration**: Navbar, `UserMenu`, `MobileNavigation`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/dashboard`, `/settings/profile`, and `/members/[username]`.

## Directory Structure

```text
src/
  middleware.ts                     # Next.js 15 middleware calling Supabase updateSession()
  lib/
    supabase/
      config.ts                     # Env validation & public avatar URL helper
      client.ts                     # Browser Supabase client (createBrowserClient)
      server.ts                     # Per-request Server Component/Action SSR client
      admin.ts                      # Optional server-only SUPABASE_SECRET_KEY client
      middleware.ts                 # getClaims() refresh + protected route redirect
    security/
      validation.ts                 # Strict Zod schemas, username normalization, origin check
      permissions.ts                # Role hierarchy, public/private profile projections
      authorization.ts              # getCurrentUser, requireUser, requireStaff, requireOwner, requireProfileOwnership
      rate-limit.ts                 # Upstash-ready RateLimiter contract
  server/dal/
    profiles.ts                     # RLS-backed Supabase queries/updates & RPC username checks
    roles.ts                        # Server-side role lookup via get_my_role() / admin fallback
  features/
    auth/                           # Schemas, Supabase auth service, Server Actions
    profiles/                       # Schemas, profile service, queries, Server Actions
  types/
    database.ts                     # Generated-style Supabase Database schema types
    auth.ts                         # AuthenticatedUser, AppRole, StaffRole, ActionResult
    profile.ts                      # MemberProfileRecord, Public/PrivateMemberProfile
supabase/
  config.toml                       # Supabase CLI local & auth config
  migrations/                       # SQL migrations (tables, triggers, RLS, storage)
  seed.sql                          # Non-destructive documentation seed file
  tests/rls_and_security.sql        # Database role & RLS verification SQL script
```

## HTTP Routes

- `GET /auth/callback`: Exchanges PKCE `code` or verifies `token_hash` OTP tokens with relative-path Open Redirect validation.
- `GET / PATCH /api/profiles/me`: Authenticated member profile read and validated update.
- `GET /api/profiles/[username]`: Public profile lookup (only when `is_public = TRUE`, never exposes email).
- `GET /api/staff/me`: Staff role verification gated by `requireStaff("moderator")`.

## Remaining Future Phases (Preserving Sample UI)

- Forum threads, replies, and reactions remain clearly labeled sample data until Phase 2 PostgreSQL tables & RLS are added.
- Schematic uploads, moderation workflows, and signed downloads in the `schematics` bucket are deferred to Phase 2.
- Showcase, leaderboard rankings, and persistent notifications remain sample UI previews.
