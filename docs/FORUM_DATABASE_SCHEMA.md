# Forum Database Schema (Migration 003)

Migration file: [`supabase/migrations/20261216000003_forum_system.sql`](../supabase/migrations/20261216000003_forum_system.sql)

This additive migration depends on `public.profiles`, `public.user_roles`, and `public.app_role` from migration `20261216000001_initial_auth_profiles_roles.sql`.

## Tables Created

### 1. `public.forum_categories`
Seeded with 7 active default categories (`General Discussion`, `Questions & Help`, `Suggestions`, `Bug Reports`, `Redstone & Farms`, `Builds & Showcase`, `Team Recruitment`).
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `name TEXT NOT NULL`
- `slug TEXT NOT NULL UNIQUE`
- `description TEXT`
- `icon TEXT NOT NULL`
- `display_order INTEGER NOT NULL DEFAULT 0`
- `is_active BOOLEAN NOT NULL DEFAULT TRUE`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### 2. `public.forum_threads`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `category_id UUID NOT NULL REFERENCES public.forum_categories(id)`
- `author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`
- `title TEXT NOT NULL` (bounded length constraint)
- `slug TEXT NOT NULL UNIQUE`
- `content TEXT NOT NULL` (bounded length constraint)
- `status TEXT NOT NULL DEFAULT 'published'` (`'published' | 'hidden' | 'pending' | 'removed'`)
- `is_pinned BOOLEAN NOT NULL DEFAULT FALSE`
- `is_locked BOOLEAN NOT NULL DEFAULT FALSE`
- `view_count BIGINT NOT NULL DEFAULT 0`
- `reply_count BIGINT NOT NULL DEFAULT 0`
- `reaction_count BIGINT NOT NULL DEFAULT 0`
- `last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `search_tsv TSVECTOR` (generated column indexed with GIN)
- `created_at`, `updated_at`, `deleted_at TIMESTAMPTZ NULL`

### 3. `public.forum_posts`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `thread_id UUID NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE`
- `author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`
- `parent_id UUID NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE`
- `depth SMALLINT NOT NULL DEFAULT 0` (`CHECK (depth BETWEEN 0 AND 2)`)
- `content TEXT NOT NULL`
- `status TEXT NOT NULL DEFAULT 'published'` (`'published' | 'hidden' | 'removed'`)
- `reaction_count BIGINT NOT NULL DEFAULT 0`
- `created_at`, `updated_at`, `deleted_at TIMESTAMPTZ NULL`

### 4. Engagement Tables
- `public.forum_thread_likes` (`id`, `thread_id`, `user_id`, `created_at`, `UNIQUE (thread_id, user_id)`)
- `public.forum_post_likes` (`id`, `post_id`, `user_id`, `created_at`, `UNIQUE (post_id, user_id)`)
- `public.forum_bookmarks` (`id`, `thread_id`, `user_id`, `created_at`, `UNIQUE (thread_id, user_id)`)
- `public.forum_thread_views` (`thread_id`, `user_id`, `last_viewed_at`) tracking per-user 15-minute cooldowns for view counter increments.

### 5. `public.forum_reports`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`
- `thread_id UUID NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE`
- `post_id UUID NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE`
- `reason TEXT NOT NULL`
- `description TEXT NULL`
- `status TEXT NOT NULL DEFAULT 'pending'` (`'pending' | 'reviewed' | 'dismissed' | 'action_taken'`)
- `reviewed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL`
- `reviewed_at TIMESTAMPTZ NULL`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- Single-target check constraint ensures `thread_id IS NOT NULL` XOR `post_id IS NOT NULL`.
- Partial unique indexes prevent duplicate `pending` reports by the same reporter on the same target.

### 6. `public.forum_moderation_logs`
Append-only audit trail for staff actions:
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `moderator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT`
- `action TEXT NOT NULL`
- `target_type TEXT NOT NULL`
- `target_id UUID NOT NULL`
- `reason TEXT NULL`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

## Triggers and Atomic Counters
- `handle_forum_category_touch`: keeps `updated_at` current on category updates.
- `handle_forum_thread_guard`: validates non-empty title/content and resets protected moderation/counter columns for non-staff updates.
- `handle_forum_post_guard`: verifies target thread is `published` and unlocked, verifies parent reply belongs to the same thread, enforces max `depth <= 2`, and locks protected fields on update.
- `handle_forum_post_counter`: atomically updates `forum_threads.reply_count` and `last_activity_at` on visible post insert, status transition, or soft deletion.
- `handle_forum_thread_like_counter` / `handle_forum_post_like_counter`: atomically increment/decrement `reaction_count`.
