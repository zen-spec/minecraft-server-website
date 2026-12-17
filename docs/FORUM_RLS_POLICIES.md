# Forum Row Level Security (RLS) & Permissions

All 9 forum tables in `public` enable Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) and enforce column-level SQL `GRANT` restrictions so authenticated users cannot touch counter columns (`view_count`, `reply_count`, `reaction_count`), moderation columns (`status`, `is_pinned`, `is_locked`), or audit records directly.

## Helper Function

- `public.is_my_min_role(p_required_role public.app_role)`: `SECURITY DEFINER SET search_path = public, pg_temp` helper granted to `authenticated, service_role`. Evaluates strictly against `auth.uid()` and `public.user_roles` so RLS policies can verify moderator/admin/owner rank without opening direct SELECT access to `user_roles`.

## Policy Summary by Table

| Table | `anon` (Public Visitors) | `authenticated` (Members) | Staff (`moderator` / `admin` / `owner`) |
| --- | --- | --- | --- |
| `forum_categories` | `SELECT` active categories (`is_active = TRUE`) | `SELECT` active categories | `SELECT` all; `admin`/`owner` update via `manage_forum_category` RPC |
| `forum_threads` | `SELECT` when `status = 'published'` and `deleted_at IS NULL` | `SELECT` published (and own non-removed); `INSERT` own (`category_id, author_id, title, slug, content`); `UPDATE` own unlocked non-deleted (`category_id, title, content`); soft delete via RPC | `SELECT` all non-removed; hide/restore/remove/pin/lock via `moderate_forum_thread` RPC |
| `forum_posts` | `SELECT` when `status = 'published'`, `deleted_at IS NULL`, and parent thread is published | `SELECT` visible; `INSERT` own on published & unlocked threads; `UPDATE` own unlocked (`content`); soft delete via RPC | `SELECT` all non-removed; moderate via `moderate_forum_post` RPC |
| `forum_thread_likes` | Denied | `SELECT`, `INSERT (thread_id, user_id)`, `DELETE` scoped to `user_id = auth.uid()` | Same |
| `forum_post_likes` | Denied | `SELECT`, `INSERT (post_id, user_id)`, `DELETE` scoped to `user_id = auth.uid()` | Same |
| `forum_bookmarks` | Denied | `SELECT`, `INSERT (thread_id, user_id)`, `DELETE` scoped to `user_id = auth.uid()` | Same |
| `forum_thread_views` | Denied (`forum_thread_views_deny_all`) | Denied direct table access; incremented only via `record_forum_thread_view` RPC | Denied direct table access |
| `forum_reports` | Denied | `SELECT` own reports; `INSERT` own (`reporter_id, thread_id, post_id, reason, description`) | `moderator+` can `SELECT` all reports and resolve via `review_forum_report` RPC |
| `forum_moderation_logs` | Denied | Denied | `moderator+` read-only `SELECT`; inserted exclusively by `SECURITY DEFINER` RPCs (no `UPDATE` or `DELETE` grants) |

## Verification

A transactional test script exists at [`supabase/tests/forum_rls_and_security.sql`](../supabase/tests/forum_rls_and_security.sql) (wraps in `BEGIN ... ROLLBACK`) to test anonymous reads/writes, cross-user ownership blocks, reply lock/depth enforcement, duplicate likes, report isolation, and moderation RPC privileges against a migrated Postgres instance.

**Note:** Migration `20261216000003_forum_system.sql` has not yet been pushed to the remote Production database (`db push` was intentionally withheld per project safety policy), so live remote RLS execution awaits operator review and migration application.
