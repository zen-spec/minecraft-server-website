# Database Schema & RLS Policies

Lunex Community uses **Supabase PostgreSQL** defined through declarative SQL migrations in `supabase/migrations/`.

## Migration 1: `20261216000001_initial_auth_profiles_roles.sql`

### Enum: `public.app_role`
Values: `'owner'`, `'admin'`, `'moderator'`, `'member'`

### Table: `public.profiles`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Derived from Supabase Auth user UUID |
| `username` | `TEXT` | `NOT NULL`, `3..20` chars, `^[a-zA-Z0-9_]+$` | Display casing preserved |
| `username_normalized` | `TEXT` | `NOT NULL`, `UNIQUE`, lowercased + trimmed | Case-insensitive uniqueness & reserved-word blocklist |
| `display_name` | `TEXT` | `NOT NULL`, `2..40` trimmed chars | Public display name |
| `minecraft_ign` | `TEXT` | `NULL`, `^[a-zA-Z0-9_]{3,16}$` | Optional Minecraft Java/Bedrock username |
| `bio` | `TEXT` | `NULL`, `<= 400` chars | Optional builder bio |
| `avatar_path` | `TEXT` | `NULL`, `<= 255` chars, `{uuid}/{filename}` | Path in `avatars` Storage bucket |
| `is_public` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Controls `/members/[username]` visibility |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT timezone('utc', now())` | Immutable via trigger |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT timezone('utc', now())` | Maintained automatically by trigger |

- Member `email` addresses live strictly in `auth.users` and are **never** stored in `public.profiles`.
- Trigger `trg_profiles_normalize` trims inputs, enforces `username_normalized`, enforces `avatar_path` ownership prefix, prevents `id`/`created_at` mutation, and updates `updated_at`.

### Table: `public.user_roles`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | One role record per user |
| `role` | `public.app_role` | `NOT NULL DEFAULT 'member'` | Protected role enum |
| `granted_by` | `UUID` | `NULL REFERENCES auth.users(id)` | Optional audit attribution |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | Auto-set |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | Auto-updated |

### Trigger: `on_auth_user_created` (`AFTER INSERT ON auth.users`)
- Runs as `SECURITY DEFINER SET search_path = public, pg_temp`.
- Creates one `public.profiles` row (`ON CONFLICT (id) DO NOTHING`) using validated non-privileged metadata (`username`, `display_name`, `minecraft_ign`).
- Creates one `public.user_roles` row (`role = 'member'`, `ON CONFLICT (user_id) DO NOTHING`).
- **Ignores** any attacker-supplied `role`, `staff_role`, or privilege fields in `raw_user_meta_data`.

### Row Level Security & Column Privileges
- **`profiles`**:
  - `REVOKE ALL` from `anon, authenticated`; only `SELECT` and `UPDATE (username, display_name, minecraft_ign, bio, avatar_path, is_public)` are granted to `authenticated`.
  - No `INSERT` or `DELETE` grants/policies for `anon`/`authenticated`.
  - `profiles_select_public`: `anon`/`authenticated` can read rows where `is_public = TRUE`.
  - `profiles_select_own`: `authenticated` can read their own row (`(SELECT auth.uid()) = id`).
  - `profiles_update_own`: `authenticated` can update only their own row (`(SELECT auth.uid()) = id`).
- **`user_roles`**:
  - `REVOKE ALL` from `anon, authenticated` + `user_roles_deny_all` policy (`USING (FALSE) WITH CHECK (FALSE)`).
  - Staff checks happen exclusively through trusted SQL functions (`public.get_my_role()` for own role, `public.has_min_role(...)` restricted to `service_role`).

## Migration 2: `20261216000002_storage_buckets_and_policies.sql`

- **`avatars` bucket**: `public = FALSE` (private bucket), `2 MiB` max file size, `image/png`, `image/jpeg`, `image/webp` allowlist. Authenticated members may only `SELECT`/`INSERT`/`UPDATE`/`DELETE` inside `{user_id}/{filename}`. Public viewers and profile owners receive short-lived server-signed URLs (`resolveAuthorizedAvatarUrl`) only when `is_public = TRUE` or viewing their own profile.
- **`schematics` bucket**: `public = FALSE`, `10 MiB` max file size, `.schem`/archive MIME allowlist. Protected by default-deny plus an `AS RESTRICTIVE` policy blocking all `anon` and `authenticated` client access; moderation and approved downloads will run server-side in Phase 2.
