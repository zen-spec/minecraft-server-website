-- ============================================================================
-- Lunex Community — Phase 2 Migration 003
-- Community Forum Tables, Counters, Views, Reports, Moderation & RLS
-- Additive migration: preserves all Phase 1 tables, triggers, and role rules.
-- ============================================================================

-- 1. Self-Scoped Staff Check Helper (safe for use inside RLS policies)
CREATE OR REPLACE FUNCTION public.is_my_min_role(p_required_role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (
      SELECT public.role_rank(ur.role) >= public.role_rank(p_required_role)
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
    ),
    FALSE
  );
$$;

REVOKE ALL ON FUNCTION public.is_my_min_role(public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_my_min_role(public.app_role) TO authenticated, service_role;

-- 2. Forum Categories
CREATE TABLE IF NOT EXISTS public.forum_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT NULL,
  icon TEXT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT forum_categories_name_len_chk
    CHECK (char_length(btrim(name)) BETWEEN 2 AND 50),
  CONSTRAINT forum_categories_slug_fmt_chk
    CHECK (slug ~ '^[a-z0-9-]+$' AND char_length(slug) BETWEEN 2 AND 50),
  CONSTRAINT forum_categories_desc_len_chk
    CHECK (description IS NULL OR char_length(description) <= 300),
  CONSTRAINT forum_categories_icon_len_chk
    CHECK (icon IS NULL OR char_length(icon) <= 40)
);

CREATE INDEX IF NOT EXISTS forum_categories_active_order_idx
  ON public.forum_categories (is_active, display_order ASC, name ASC);

INSERT INTO public.forum_categories (name, slug, description, icon, display_order, is_active)
VALUES
  ('General Discussion', 'general-discussion', 'Server news, survival stories, and everyday LunexSMP conversation.', 'message-square', 1, TRUE),
  ('Questions & Help', 'questions-help', 'Get assistance with claims, cross-play connection, commands, and mechanics.', 'help-circle', 2, TRUE),
  ('Suggestions', 'suggestions', 'Propose quality-of-life improvements, economy tweaks, and community events.', 'lightbulb', 3, TRUE),
  ('Bug Reports', 'bug-reports', 'Report Bedrock parity quirks, world glitches, or plugin edge cases.', 'bug', 4, TRUE),
  ('Redstone & Farms', 'redstone-farms', 'Discuss mob farm rates, storage tech, chunk loading, and TPS-friendly designs.', 'cpu', 5, TRUE),
  ('Builds & Showcase', 'builds-showcase', 'Share work-in-progress builds, palette tests, and town collaborations.', 'hammer', 6, TRUE),
  ('Team Recruitment', 'team-recruitment', 'Recruit builders, diggers, and shop partners for shared survival bases.', 'users', 7, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 3. Forum Threads
CREATE TABLE IF NOT EXISTS public.forum_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.forum_categories(id) ON DELETE RESTRICT,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  view_count BIGINT NOT NULL DEFAULT 0,
  reply_count BIGINT NOT NULL DEFAULT 0,
  reaction_count BIGINT NOT NULL DEFAULT 0,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  search_tsv TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  deleted_at TIMESTAMPTZ NULL,

  CONSTRAINT forum_threads_title_len_chk
    CHECK (char_length(btrim(title)) BETWEEN 8 AND 120),
  CONSTRAINT forum_threads_slug_fmt_chk
    CHECK (slug ~ '^[a-z0-9-]+$' AND char_length(slug) BETWEEN 3 AND 140),
  CONSTRAINT forum_threads_content_len_chk
    CHECK (char_length(btrim(content)) BETWEEN 24 AND 10000),
  CONSTRAINT forum_threads_status_chk
    CHECK (status IN ('published', 'hidden', 'pending', 'removed')),
  CONSTRAINT forum_threads_counts_chk
    CHECK (view_count >= 0 AND reply_count >= 0 AND reaction_count >= 0)
);

CREATE INDEX IF NOT EXISTS forum_threads_feed_latest_idx
  ON public.forum_threads (status, deleted_at, is_pinned DESC, last_activity_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS forum_threads_cat_feed_idx
  ON public.forum_threads (category_id, status, deleted_at, is_pinned DESC, last_activity_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS forum_threads_feed_popular_idx
  ON public.forum_threads (status, deleted_at, is_pinned DESC, reaction_count DESC, id DESC);

CREATE INDEX IF NOT EXISTS forum_threads_feed_replied_idx
  ON public.forum_threads (status, deleted_at, is_pinned DESC, reply_count DESC, id DESC);

CREATE INDEX IF NOT EXISTS forum_threads_author_idx
  ON public.forum_threads (author_id, created_at DESC);

CREATE INDEX IF NOT EXISTS forum_threads_search_tsv_gin_idx
  ON public.forum_threads USING GIN (search_tsv);

-- 4. Forum Posts (Replies / Comments with bounded max depth = 2)
CREATE TABLE IF NOT EXISTS public.forum_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
  depth SMALLINT NOT NULL DEFAULT 0,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  reaction_count BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  deleted_at TIMESTAMPTZ NULL,

  CONSTRAINT forum_posts_depth_chk
    CHECK (depth BETWEEN 0 AND 2),
  CONSTRAINT forum_posts_content_len_chk
    CHECK (char_length(btrim(content)) BETWEEN 3 AND 4000),
  CONSTRAINT forum_posts_status_chk
    CHECK (status IN ('published', 'hidden', 'pending', 'removed')),
  CONSTRAINT forum_posts_reaction_chk
    CHECK (reaction_count >= 0)
);

CREATE INDEX IF NOT EXISTS forum_posts_thread_order_idx
  ON public.forum_posts (thread_id, status, deleted_at, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS forum_posts_parent_idx
  ON public.forum_posts (parent_id);

CREATE INDEX IF NOT EXISTS forum_posts_author_idx
  ON public.forum_posts (author_id, created_at DESC);

-- 5. Thread Likes, Post Likes, Bookmarks, and View Deduplication
CREATE TABLE IF NOT EXISTS public.forum_thread_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT forum_thread_likes_unique UNIQUE (thread_id, user_id)
);

CREATE INDEX IF NOT EXISTS forum_thread_likes_user_idx
  ON public.forum_thread_likes (user_id, thread_id);

CREATE TABLE IF NOT EXISTS public.forum_post_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT forum_post_likes_unique UNIQUE (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS forum_post_likes_user_idx
  ON public.forum_post_likes (user_id, post_id);

CREATE TABLE IF NOT EXISTS public.forum_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT forum_bookmarks_unique UNIQUE (thread_id, user_id)
);

CREATE INDEX IF NOT EXISTS forum_bookmarks_user_created_idx
  ON public.forum_bookmarks (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.forum_thread_views (
  thread_id UUID NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
  viewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (thread_id, viewer_id)
);

-- 6. Forum Reports & Append-Only Moderation Audit Logs
CREATE TABLE IF NOT EXISTS public.forum_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  thread_id UUID NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
  post_id UUID NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  description TEXT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT forum_reports_single_target_chk
    CHECK (((thread_id IS NOT NULL)::int + (post_id IS NOT NULL)::int) = 1),
  CONSTRAINT forum_reports_reason_len_chk
    CHECK (char_length(btrim(reason)) BETWEEN 3 AND 60),
  CONSTRAINT forum_reports_desc_len_chk
    CHECK (description IS NULL OR char_length(description) <= 1000),
  CONSTRAINT forum_reports_status_chk
    CHECK (status IN ('pending', 'reviewed', 'dismissed', 'action_taken'))
);

CREATE UNIQUE INDEX IF NOT EXISTS forum_reports_pending_thread_uidx
  ON public.forum_reports (reporter_id, thread_id)
  WHERE thread_id IS NOT NULL AND status = 'pending';

CREATE UNIQUE INDEX IF NOT EXISTS forum_reports_pending_post_uidx
  ON public.forum_reports (reporter_id, post_id)
  WHERE post_id IS NOT NULL AND status = 'pending';

CREATE INDEX IF NOT EXISTS forum_reports_status_created_idx
  ON public.forum_reports (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.forum_moderation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moderator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  reason TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT forum_mod_logs_action_len_chk
    CHECK (char_length(btrim(action)) BETWEEN 2 AND 60),
  CONSTRAINT forum_mod_logs_target_type_chk
    CHECK (target_type IN ('thread', 'post', 'report', 'category')),
  CONSTRAINT forum_mod_logs_reason_len_chk
    CHECK (reason IS NULL OR char_length(reason) <= 500)
);

CREATE INDEX IF NOT EXISTS forum_moderation_logs_target_idx
  ON public.forum_moderation_logs (target_type, target_id, created_at DESC);

CREATE INDEX IF NOT EXISTS forum_moderation_logs_created_idx
  ON public.forum_moderation_logs (created_at DESC);

-- 7. Trigger Functions (Normalization, Immutability & Atomic Counters)
CREATE OR REPLACE FUNCTION public.handle_forum_category_touch()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.name := btrim(NEW.name);
  NEW.slug := lower(btrim(NEW.slug));
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_forum_categories_touch ON public.forum_categories;
CREATE TRIGGER trg_forum_categories_touch
  BEFORE INSERT OR UPDATE ON public.forum_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_forum_category_touch();

REVOKE ALL ON FUNCTION public.handle_forum_category_touch() FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.handle_forum_thread_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.title := btrim(NEW.title);
  NEW.content := btrim(NEW.content);

  IF TG_OP = 'INSERT' THEN
    NEW.slug := lower(btrim(NEW.slug));
    -- Always force safe initial values regardless of client input
    NEW.status := 'published';
    NEW.is_pinned := FALSE;
    NEW.is_locked := FALSE;
    NEW.view_count := 0;
    NEW.reply_count := 0;
    NEW.reaction_count := 0;
    NEW.deleted_at := NULL;
    NEW.last_activity_at := timezone('utc', now());
    NEW.updated_at := timezone('utc', now());
    RETURN NEW;
  END IF;

  IF NEW.id <> OLD.id OR NEW.author_id <> OLD.author_id OR NEW.slug <> OLD.slug THEN
    RAISE EXCEPTION 'Thread identity fields cannot be modified';
  END IF;

  NEW.created_at := OLD.created_at;
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_forum_threads_guard ON public.forum_threads;
CREATE TRIGGER trg_forum_threads_guard
  BEFORE INSERT OR UPDATE ON public.forum_threads
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_forum_thread_guard();

REVOKE ALL ON FUNCTION public.handle_forum_thread_guard() FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.handle_forum_post_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_thread RECORD;
  v_parent RECORD;
BEGIN
  NEW.content := btrim(NEW.content);

  IF TG_OP = 'INSERT' THEN
    SELECT id, status, deleted_at, is_locked
      INTO v_thread
    FROM public.forum_threads
    WHERE id = NEW.thread_id;

    IF NOT FOUND OR v_thread.deleted_at IS NOT NULL OR v_thread.status <> 'published' THEN
      RAISE EXCEPTION 'Cannot reply to an unavailable thread';
    END IF;

    IF v_thread.is_locked THEN
      RAISE EXCEPTION 'Cannot reply to a locked thread';
    END IF;

    IF NEW.parent_id IS NOT NULL THEN
      SELECT id, thread_id, depth, status, deleted_at
        INTO v_parent
      FROM public.forum_posts
      WHERE id = NEW.parent_id;

      IF NOT FOUND OR v_parent.thread_id <> NEW.thread_id OR v_parent.deleted_at IS NOT NULL OR v_parent.status <> 'published' THEN
        RAISE EXCEPTION 'Invalid parent reply target';
      END IF;

      IF v_parent.depth >= 2 THEN
        RAISE EXCEPTION 'Maximum reply nesting depth (2) exceeded';
      END IF;

      NEW.depth := v_parent.depth + 1;
    ELSE
      NEW.depth := 0;
    END IF;

    NEW.status := 'published';
    NEW.reaction_count := 0;
    NEW.deleted_at := NULL;
    NEW.updated_at := timezone('utc', now());
    RETURN NEW;
  END IF;

  IF NEW.id <> OLD.id OR NEW.thread_id <> OLD.thread_id OR NEW.author_id <> OLD.author_id OR NEW.parent_id IS DISTINCT FROM OLD.parent_id OR NEW.depth <> OLD.depth THEN
    RAISE EXCEPTION 'Reply structural ownership fields cannot be modified';
  END IF;

  NEW.created_at := OLD.created_at;
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_forum_posts_guard ON public.forum_posts;
CREATE TRIGGER trg_forum_posts_guard
  BEFORE INSERT OR UPDATE ON public.forum_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_forum_post_guard();

REVOKE ALL ON FUNCTION public.handle_forum_post_guard() FROM PUBLIC;

-- Atomic reply counter + last_activity_at trigger
CREATE OR REPLACE FUNCTION public.handle_forum_post_counter()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_was_visible BOOLEAN := FALSE;
  v_is_visible BOOLEAN := FALSE;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_is_visible := (NEW.status = 'published' AND NEW.deleted_at IS NULL);
    IF v_is_visible THEN
      UPDATE public.forum_threads
      SET reply_count = reply_count + 1,
          last_activity_at = GREATEST(last_activity_at, NEW.created_at)
      WHERE id = NEW.thread_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    v_was_visible := (OLD.status = 'published' AND OLD.deleted_at IS NULL);
    v_is_visible := (NEW.status = 'published' AND NEW.deleted_at IS NULL);
    IF NOT v_was_visible AND v_is_visible THEN
      UPDATE public.forum_threads
      SET reply_count = reply_count + 1
      WHERE id = NEW.thread_id;
    ELSIF v_was_visible AND NOT v_is_visible THEN
      UPDATE public.forum_threads
      SET reply_count = GREATEST(0, reply_count - 1)
      WHERE id = NEW.thread_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    v_was_visible := (OLD.status = 'published' AND OLD.deleted_at IS NULL);
    IF v_was_visible THEN
      UPDATE public.forum_threads
      SET reply_count = GREATEST(0, reply_count - 1)
      WHERE id = OLD.thread_id;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_forum_posts_counter ON public.forum_posts;
CREATE TRIGGER trg_forum_posts_counter
  AFTER INSERT OR UPDATE OF status, deleted_at OR DELETE ON public.forum_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_forum_post_counter();

REVOKE ALL ON FUNCTION public.handle_forum_post_counter() FROM PUBLIC;

-- Atomic thread reaction counter trigger
CREATE OR REPLACE FUNCTION public.handle_forum_thread_like_counter()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.forum_threads
    SET reaction_count = reaction_count + 1
    WHERE id = NEW.thread_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.forum_threads
    SET reaction_count = GREATEST(0, reaction_count - 1)
    WHERE id = OLD.thread_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_forum_thread_likes_counter ON public.forum_thread_likes;
CREATE TRIGGER trg_forum_thread_likes_counter
  AFTER INSERT OR DELETE ON public.forum_thread_likes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_forum_thread_like_counter();

REVOKE ALL ON FUNCTION public.handle_forum_thread_like_counter() FROM PUBLIC;

-- Atomic post reaction counter trigger
CREATE OR REPLACE FUNCTION public.handle_forum_post_like_counter()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.forum_posts
    SET reaction_count = reaction_count + 1
    WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.forum_posts
    SET reaction_count = GREATEST(0, reaction_count - 1)
    WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_forum_post_likes_counter ON public.forum_post_likes;
CREATE TRIGGER trg_forum_post_likes_counter
  AFTER INSERT OR DELETE ON public.forum_post_likes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_forum_post_like_counter();

REVOKE ALL ON FUNCTION public.handle_forum_post_like_counter() FROM PUBLIC;

-- 8. Controlled SECURITY DEFINER RPC Functions (View Cooldown, Soft-Delete & Staff Moderation)
CREATE OR REPLACE FUNCTION public.record_forum_thread_view(p_thread_id UUID)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_viewer_id UUID := auth.uid();
  v_view_count BIGINT;
  v_last_viewed TIMESTAMPTZ;
  v_now TIMESTAMPTZ := timezone('utc', now());
BEGIN
  SELECT view_count
    INTO v_view_count
  FROM public.forum_threads
  WHERE id = p_thread_id
    AND status = 'published'
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Only authenticated viewers increment the deduplicated view counter (15-min cooldown per thread)
  IF v_viewer_id IS NULL THEN
    RETURN v_view_count;
  END IF;

  SELECT last_viewed_at
    INTO v_last_viewed
  FROM public.forum_thread_views
  WHERE thread_id = p_thread_id AND viewer_id = v_viewer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.forum_thread_views (thread_id, viewer_id, last_viewed_at)
    VALUES (p_thread_id, v_viewer_id, v_now)
    ON CONFLICT (thread_id, viewer_id) DO NOTHING;

    UPDATE public.forum_threads
    SET view_count = view_count + 1
    WHERE id = p_thread_id
    RETURNING view_count INTO v_view_count;
  ELSIF v_last_viewed < (v_now - INTERVAL '15 minutes') THEN
    UPDATE public.forum_thread_views
    SET last_viewed_at = v_now
    WHERE thread_id = p_thread_id AND viewer_id = v_viewer_id;

    UPDATE public.forum_threads
    SET view_count = view_count + 1
    WHERE id = p_thread_id
    RETURNING view_count INTO v_view_count;
  END IF;

  RETURN v_view_count;
END;
$$;

REVOKE ALL ON FUNCTION public.record_forum_thread_view(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_forum_thread_view(UUID) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.soft_delete_forum_thread(p_thread_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_author_id UUID;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT author_id
    INTO v_author_id
  FROM public.forum_threads
  WHERE id = p_thread_id AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Thread not found';
  END IF;

  IF v_author_id <> v_actor THEN
    RAISE EXCEPTION 'Forbidden: only the thread author can delete this thread';
  END IF;

  UPDATE public.forum_threads
  SET deleted_at = timezone('utc', now()),
      status = 'removed'
  WHERE id = p_thread_id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.soft_delete_forum_thread(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.soft_delete_forum_thread(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.soft_delete_forum_post(p_post_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_author_id UUID;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT author_id
    INTO v_author_id
  FROM public.forum_posts
  WHERE id = p_post_id AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reply not found';
  END IF;

  IF v_author_id <> v_actor THEN
    RAISE EXCEPTION 'Forbidden: only the reply author can delete this reply';
  END IF;

  UPDATE public.forum_posts
  SET deleted_at = timezone('utc', now()),
      status = 'removed'
  WHERE id = p_post_id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.soft_delete_forum_post(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.soft_delete_forum_post(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.moderate_forum_thread(
  p_thread_id UUID,
  p_action TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.forum_threads
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_updated public.forum_threads;
BEGIN
  IF v_actor IS NULL OR NOT public.has_min_role(v_actor, 'moderator'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden: moderator privileges required';
  END IF;

  IF p_action = 'hide' THEN
    UPDATE public.forum_threads SET status = 'hidden' WHERE id = p_thread_id RETURNING * INTO v_updated;
  ELSIF p_action = 'restore' THEN
    UPDATE public.forum_threads SET status = 'published', deleted_at = NULL WHERE id = p_thread_id RETURNING * INTO v_updated;
  ELSIF p_action = 'remove' THEN
    UPDATE public.forum_threads SET status = 'removed', deleted_at = COALESCE(deleted_at, timezone('utc', now())) WHERE id = p_thread_id RETURNING * INTO v_updated;
  ELSIF p_action = 'lock' THEN
    UPDATE public.forum_threads SET is_locked = TRUE WHERE id = p_thread_id RETURNING * INTO v_updated;
  ELSIF p_action = 'unlock' THEN
    UPDATE public.forum_threads SET is_locked = FALSE WHERE id = p_thread_id RETURNING * INTO v_updated;
  ELSIF p_action = 'pin' THEN
    UPDATE public.forum_threads SET is_pinned = TRUE WHERE id = p_thread_id RETURNING * INTO v_updated;
  ELSIF p_action = 'unpin' THEN
    UPDATE public.forum_threads SET is_pinned = FALSE WHERE id = p_thread_id RETURNING * INTO v_updated;
  ELSE
    RAISE EXCEPTION 'Unsupported thread moderation action';
  END IF;

  IF v_updated.id IS NULL THEN
    RAISE EXCEPTION 'Thread not found';
  END IF;

  INSERT INTO public.forum_moderation_logs (moderator_id, action, target_type, target_id, reason)
  VALUES (v_actor, 'thread_' || p_action, 'thread', p_thread_id, NULLIF(btrim(COALESCE(p_reason, '')), ''));

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.moderate_forum_thread(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.moderate_forum_thread(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.moderate_forum_post(
  p_post_id UUID,
  p_action TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.forum_posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_updated public.forum_posts;
BEGIN
  IF v_actor IS NULL OR NOT public.has_min_role(v_actor, 'moderator'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden: moderator privileges required';
  END IF;

  IF p_action = 'hide' THEN
    UPDATE public.forum_posts SET status = 'hidden' WHERE id = p_post_id RETURNING * INTO v_updated;
  ELSIF p_action = 'restore' THEN
    UPDATE public.forum_posts SET status = 'published', deleted_at = NULL WHERE id = p_post_id RETURNING * INTO v_updated;
  ELSIF p_action = 'remove' THEN
    UPDATE public.forum_posts SET status = 'removed', deleted_at = COALESCE(deleted_at, timezone('utc', now())) WHERE id = p_post_id RETURNING * INTO v_updated;
  ELSE
    RAISE EXCEPTION 'Unsupported post moderation action';
  END IF;

  IF v_updated.id IS NULL THEN
    RAISE EXCEPTION 'Reply not found';
  END IF;

  INSERT INTO public.forum_moderation_logs (moderator_id, action, target_type, target_id, reason)
  VALUES (v_actor, 'post_' || p_action, 'post', p_post_id, NULLIF(btrim(COALESCE(p_reason, '')), ''));

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.moderate_forum_post(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.moderate_forum_post(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_forum_report(
  p_report_id UUID,
  p_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.forum_reports
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_updated public.forum_reports;
BEGIN
  IF v_actor IS NULL OR NOT public.has_min_role(v_actor, 'moderator'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden: moderator privileges required';
  END IF;

  IF p_status NOT IN ('reviewed', 'dismissed', 'action_taken') THEN
    RAISE EXCEPTION 'Invalid report review status';
  END IF;

  UPDATE public.forum_reports
  SET status = p_status,
      reviewed_by = v_actor,
      reviewed_at = timezone('utc', now())
  WHERE id = p_report_id
  RETURNING * INTO v_updated;

  IF v_updated.id IS NULL THEN
    RAISE EXCEPTION 'Report not found';
  END IF;

  INSERT INTO public.forum_moderation_logs (moderator_id, action, target_type, target_id, reason)
  VALUES (v_actor, 'report_' || p_status, 'report', p_report_id, NULLIF(btrim(COALESCE(p_reason, '')), ''));

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.review_forum_report(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_forum_report(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.manage_forum_category(
  p_category_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_is_active BOOLEAN DEFAULT TRUE
)
RETURNS public.forum_categories
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_updated public.forum_categories;
BEGIN
  IF v_actor IS NULL OR NOT public.has_min_role(v_actor, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required to manage categories';
  END IF;

  UPDATE public.forum_categories
  SET name = btrim(p_name),
      description = NULLIF(btrim(COALESCE(p_description, '')), ''),
      is_active = COALESCE(p_is_active, TRUE)
  WHERE id = p_category_id
  RETURNING * INTO v_updated;

  IF v_updated.id IS NULL THEN
    RAISE EXCEPTION 'Category not found';
  END IF;

  INSERT INTO public.forum_moderation_logs (moderator_id, action, target_type, target_id, reason)
  VALUES (v_actor, 'category_updated', 'category', p_category_id, v_updated.name);

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.manage_forum_category(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_forum_category(UUID, TEXT, TEXT, BOOLEAN) TO authenticated;

-- 9. Row Level Security & Column-Scoped Privileges
ALTER TABLE public.forum_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_thread_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_thread_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_moderation_logs ENABLE ROW LEVEL SECURITY;

-- forum_categories
REVOKE ALL ON TABLE public.forum_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.forum_categories TO anon, authenticated;

DROP POLICY IF EXISTS forum_categories_select_active ON public.forum_categories;
CREATE POLICY forum_categories_select_active
  ON public.forum_categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE OR public.is_my_min_role('moderator'::public.app_role));

-- forum_threads (members cannot update moderation flags or counters directly)
REVOKE ALL ON TABLE public.forum_threads FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.forum_threads TO anon, authenticated;
GRANT INSERT (category_id, author_id, title, slug, content) ON TABLE public.forum_threads TO authenticated;
GRANT UPDATE (category_id, title, content) ON TABLE public.forum_threads TO authenticated;

DROP POLICY IF EXISTS forum_threads_select_visible ON public.forum_threads;
CREATE POLICY forum_threads_select_visible
  ON public.forum_threads
  FOR SELECT
  TO anon, authenticated
  USING (
    (status = 'published' AND deleted_at IS NULL)
    OR public.is_my_min_role('moderator'::public.app_role)
  );

DROP POLICY IF EXISTS forum_threads_insert_own ON public.forum_threads;
CREATE POLICY forum_threads_insert_own
  ON public.forum_threads
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND EXISTS (
      SELECT 1 FROM public.forum_categories c
      WHERE c.id = category_id AND c.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS forum_threads_update_own ON public.forum_threads;
CREATE POLICY forum_threads_update_own
  ON public.forum_threads
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = author_id
    AND status = 'published'
    AND deleted_at IS NULL
    AND is_locked = FALSE
  )
  WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND status = 'published'
    AND deleted_at IS NULL
    AND is_locked = FALSE
    AND EXISTS (
      SELECT 1 FROM public.forum_categories c
      WHERE c.id = category_id AND c.is_active = TRUE
    )
  );

-- forum_posts
REVOKE ALL ON TABLE public.forum_posts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.forum_posts TO anon, authenticated;
GRANT INSERT (thread_id, author_id, parent_id, content) ON TABLE public.forum_posts TO authenticated;
GRANT UPDATE (content) ON TABLE public.forum_posts TO authenticated;

DROP POLICY IF EXISTS forum_posts_select_visible ON public.forum_posts;
CREATE POLICY forum_posts_select_visible
  ON public.forum_posts
  FOR SELECT
  TO anon, authenticated
  USING (
    (
      status = 'published'
      AND deleted_at IS NULL
      AND EXISTS (
        SELECT 1 FROM public.forum_threads t
        WHERE t.id = thread_id AND t.status = 'published' AND t.deleted_at IS NULL
      )
    )
    OR public.is_my_min_role('moderator'::public.app_role)
  );

DROP POLICY IF EXISTS forum_posts_insert_own ON public.forum_posts;
CREATE POLICY forum_posts_insert_own
  ON public.forum_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND EXISTS (
      SELECT 1 FROM public.forum_threads t
      WHERE t.id = thread_id
        AND t.status = 'published'
        AND t.deleted_at IS NULL
        AND t.is_locked = FALSE
    )
  );

DROP POLICY IF EXISTS forum_posts_update_own ON public.forum_posts;
CREATE POLICY forum_posts_update_own
  ON public.forum_posts
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = author_id
    AND status = 'published'
    AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.forum_threads t
      WHERE t.id = thread_id AND t.status = 'published' AND t.deleted_at IS NULL AND t.is_locked = FALSE
    )
  )
  WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND status = 'published'
    AND deleted_at IS NULL
  );

-- forum_thread_likes
REVOKE ALL ON TABLE public.forum_thread_likes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (thread_id, user_id), DELETE ON TABLE public.forum_thread_likes TO authenticated;

DROP POLICY IF EXISTS forum_thread_likes_own ON public.forum_thread_likes;
CREATE POLICY forum_thread_likes_own
  ON public.forum_thread_likes
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.forum_threads t
      WHERE t.id = thread_id AND t.status = 'published' AND t.deleted_at IS NULL
    )
  );

-- forum_post_likes
REVOKE ALL ON TABLE public.forum_post_likes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (post_id, user_id), DELETE ON TABLE public.forum_post_likes TO authenticated;

DROP POLICY IF EXISTS forum_post_likes_own ON public.forum_post_likes;
CREATE POLICY forum_post_likes_own
  ON public.forum_post_likes
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.forum_posts p
      WHERE p.id = post_id AND p.status = 'published' AND p.deleted_at IS NULL
    )
  );

-- forum_bookmarks
REVOKE ALL ON TABLE public.forum_bookmarks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (thread_id, user_id), DELETE ON TABLE public.forum_bookmarks TO authenticated;

DROP POLICY IF EXISTS forum_bookmarks_own ON public.forum_bookmarks;
CREATE POLICY forum_bookmarks_own
  ON public.forum_bookmarks
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.forum_threads t
      WHERE t.id = thread_id AND t.status = 'published' AND t.deleted_at IS NULL
    )
  );

-- forum_thread_views (managed solely via record_forum_thread_view SECURITY DEFINER)
REVOKE ALL ON TABLE public.forum_thread_views FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS forum_thread_views_deny_all ON public.forum_thread_views;
CREATE POLICY forum_thread_views_deny_all
  ON public.forum_thread_views
  FOR ALL
  TO anon, authenticated
  USING (FALSE)
  WITH CHECK (FALSE);

-- forum_reports (members can submit & read their own; staff read queue; review via review_forum_report RPC only)
REVOKE ALL ON TABLE public.forum_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (reporter_id, thread_id, post_id, reason, description) ON TABLE public.forum_reports TO authenticated;

DROP POLICY IF EXISTS forum_reports_select_own_or_staff ON public.forum_reports;
CREATE POLICY forum_reports_select_own_or_staff
  ON public.forum_reports
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = reporter_id
    OR public.is_my_min_role('moderator'::public.app_role)
  );

DROP POLICY IF EXISTS forum_reports_insert_own ON public.forum_reports;
CREATE POLICY forum_reports_insert_own
  ON public.forum_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = reporter_id
    AND (
      (thread_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.forum_threads t
        WHERE t.id = thread_id AND t.status = 'published' AND t.deleted_at IS NULL
      ))
      OR
      (post_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.forum_posts p
        WHERE p.id = post_id AND p.status = 'published' AND p.deleted_at IS NULL
      ))
    )
  );

-- forum_moderation_logs (append-only via SECURITY DEFINER moderation functions; staff read-only)
REVOKE ALL ON TABLE public.forum_moderation_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.forum_moderation_logs TO authenticated;

DROP POLICY IF EXISTS forum_moderation_logs_select_staff ON public.forum_moderation_logs;
CREATE POLICY forum_moderation_logs_select_staff
  ON public.forum_moderation_logs
  FOR SELECT
  TO authenticated
  USING (public.is_my_min_role('moderator'::public.app_role));
