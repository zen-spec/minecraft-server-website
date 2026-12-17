# Forum Moderation Workflows & Staff Roles

## Authority Model

Staff authorization comes strictly from `public.user_roles` via `getStaffMembership` / `requireStaff` (`src/lib/security/authorization.ts`) on the server and `public.is_my_min_role` / `public.has_min_role` inside PostgreSQL. User profiles and client metadata are never used for role decisions.

Minimum required roles:
- **Member (`member`)**: Create threads/replies, edit or soft-delete own unlocked content, react, bookmark, submit reports.
- **Moderator (`moderator`)**: Hide/restore/remove threads or replies, lock/unlock threads, pin/unpin threads, inspect and review reports (`reviewed`, `dismissed`, `action_taken`), read `forum_moderation_logs`.
- **Admin (`admin`) & Owner (`owner`)**: All moderator permissions plus `manage_forum_category` to edit category names, descriptions, and active status.

## Database `SECURITY DEFINER` RPCs

All moderation and soft-deletion mutations execute inside locked-down PostgreSQL functions with `SET search_path = public, pg_temp`, `REVOKE ALL FROM PUBLIC`, explicit `auth.uid()` checks, and role verification:

1. `soft_delete_forum_thread(p_thread_id)` — Verifies caller owns the thread (`author_id = auth.uid()`), sets `deleted_at = NOW()` and `status = 'removed'`.
2. `soft_delete_forum_post(p_post_id)` — Verifies caller owns the reply, sets `deleted_at = NOW()` and `status = 'removed'`, triggering atomic `reply_count` update.
3. `moderate_forum_thread(p_thread_id, p_action, p_reason)` — Requires `moderator+`. Supports `hide`, `restore`, `remove`, `lock`, `unlock`, `pin`, `unpin` and writes a row to `forum_moderation_logs`.
4. `moderate_forum_post(p_post_id, p_action, p_reason)` — Requires `moderator+`. Supports `hide`, `restore`, `remove` and writes to `forum_moderation_logs`.
5. `review_forum_report(p_report_id, p_status, p_reason)` — Requires `moderator+`. Updates `status`, `reviewed_by`, `reviewed_at` and writes to `forum_moderation_logs`.
6. `manage_forum_category(p_category_id, p_name, p_description, p_is_active)` — Requires `admin+`. Updates category fields and writes to `forum_moderation_logs`.

## Staff Moderation UI (`/forum/moderation`)

Accessible only to verified `moderator`, `admin`, and `owner` accounts (enforced in both `src/lib/supabase/middleware.ts` and `src/app/forum/moderation/page.tsx`):
- **Reports Queue**: Inspect pending/resolved reports against threads and replies, hide reported content, and mark reports `reviewed`, `dismissed`, or `action_taken`.
- **Audit Log**: View chronological append-only records from `forum_moderation_logs` (who, action, target type/ID, reason, timestamp).
- **Category Management**: Visible and executable for `admin` and `owner` roles.
