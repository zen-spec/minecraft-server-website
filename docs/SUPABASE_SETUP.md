# Supabase Setup & Deployment Guide

This guide covers configuring **Lunex Community** with **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security) locally and on Vercel.

## 1. Create a Supabase Project

1. Create a new project in the Supabase Dashboard (choose the region closest to your community).
2. In **Project Settings -> API Keys**, locate:
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable Key** (`sb_publishable_...`) -> `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - **Secret Key** (`sb_secret_...`, optional server-only key) -> `SUPABASE_SECRET_KEY`
3. Do **not** prefix `SUPABASE_SECRET_KEY` with `NEXT_PUBLIC_`, and do **not** use the legacy `anon` key in new setups.

## 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_APP_URL` (`http://localhost:3000` locally, your HTTPS production domain on Vercel)
- `SUPABASE_SECRET_KEY` *(optional; required only if running trusted `service_role` server routines)*

## 3. Supabase CLI, Migrations & Type Generation

Review `supabase/migrations/` carefully before running anything remotely.

### Initialize & Link Supabase CLI
```bash
npx supabase init      # skip if supabase/config.toml is already present
npx supabase login
npx supabase link --project-ref <YOUR_PROJECT_REF>
```

### Local Development (Docker required)
```bash
npx supabase start
npx supabase db reset  # applies migrations locally only
```

### Apply Migrations to Remote Project (After Review)
```bash
npx supabase db push
```

### Generate TypeScript Types from Schema
```bash
npx supabase gen types typescript --linked > src/types/database.ts
```

### Run PostgreSQL RLS Verification Script
Against a local or linked test database (`psql` inside a rolled-back transaction):
```bash
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_and_security.sql
```

## 4. Configure Auth Redirect URLs & SMTP

In **Supabase Dashboard -> Authentication -> URL Configuration**:
- **Site URL**: `https://your-domain.example` (or `http://localhost:3000` in dev)
- **Additional Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`
  - `http://localhost:3000/verify-email`
  - Add your Vercel production/preview callback URLs (`https://your-domain.example/auth/callback`, etc.).

In **Authentication -> Email / SMTP Settings**, configure custom SMTP before relying on signup confirmation and password recovery emails in production.

## 5. Manual Owner Role Assignment

Never auto-promote the first user. After your owner account registers through `/register`, promote them manually via SQL Editor:

```sql
UPDATE public.user_roles
SET role = 'owner'
WHERE user_id = '<OWNER_AUTH_USER_UUID>';
```

## 6. Vercel Deployment Checklist

1. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`, and optional `SUPABASE_SECRET_KEY` in Vercel Project Settings.
2. Ensure `supabase db push` has applied both migrations cleanly before production traffic hits `/register` or `/dashboard`.
3. Verify `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` pass before deploying.

## 7. Backup Recommendations

- Enable automated daily backups / Point-in-Time Recovery (PITR) on Supabase Pro before launch.
- Store SQL migrations under Git (`supabase/migrations/`) and verify periodic `pg_dump` exports prior to major schema changes.
