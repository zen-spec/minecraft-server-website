# Schematic Library Database Schema (Migration 004)

Migration file: [`supabase/migrations/20261216000004_schematics_system.sql`](../supabase/migrations/20261216000004_schematics_system.sql)

Depends on `public.profiles`, `public.user_roles`, and `public.is_my_min_role(app_role)`.

## Tables

1. **`public.schematic_categories`**
   - Seeded with 10 categories: `Survival Bases`, `Farms`, `Redstone`, `Storage Systems`, `Shops`, `Medieval Builds`, `Modern Builds`, `Spawn Structures`, `Decorations`, `Other`.
   - Editable only by `admin` / `owner` via `manage_schematic_category` RPC.

2. **`public.schematics`**
   - Primary metadata, dimensions (`width <= 1024`, `height <= 512`, `length <= 1024`), optional `block_count`, `file_format IN ('.schem', '.schematic', '.litematic')`, `file_path`, `preview_path`, `status IN ('draft', 'pending_upload', 'pending_review', 'approved', 'rejected', 'hidden', 'deleted')`, atomic `download_count` / `favorite_count`, and generated `search_tsv` GIN full-text index.
   - Trigger guard `handle_schematic_guard` locks moderation fields and counters against direct client manipulation.

3. **`public.schematic_versions`**
   - Tracks uploaded revisions (`version_label`, `file_path`, `file_format`, `file_size`, `changelog`, `uploaded_by`, `status IN ('pending_upload', 'pending_review', 'approved', 'rejected')`).
   - Approved versions atomically promote the new binary metadata onto `public.schematics` inside `moderate_schematic_version`.

4. **`public.schematic_favorites`**
   - `UNIQUE (schematic_id, user_id)` constraint with trigger `handle_schematic_favorite_counter` maintaining `schematics.favorite_count`.

5. **`public.schematic_downloads`**
   - Restricted audit log (`schematic_downloads_deny_all`) accessed strictly by `record_schematic_download(p_schematic_id, p_version_id)` RPC with a 10-minute per-user cooldown window to prevent counter inflation.

6. **`public.schematic_reports`**
   - Member reports against approved schematics with partial unique index preventing duplicate `pending` reports from the same reporter (`idx_schematic_reports_unique_pending`).

7. **`public.schematic_moderation_logs`**
   - Append-only audit log readable only by `moderator+`.
