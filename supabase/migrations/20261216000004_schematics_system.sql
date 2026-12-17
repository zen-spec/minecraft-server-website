-- ============================================================================
-- Lunex Community — Phase 3 Migration 004
-- Complete Schematic Library, Versions, Favorites, Reports, Moderation & Storage
-- Additive migration; never modifies 001/002/003 files.
-- ============================================================================

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- A. Schematic Categories
CREATE TABLE IF NOT EXISTS public.schematic_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 50),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) <= 50),
  description TEXT NULL CHECK (description IS NULL OR char_length(description) <= 300),
  icon TEXT NOT NULL DEFAULT 'box' CHECK (char_length(trim(icon)) BETWEEN 1 AND 40),
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.schematic_categories (name, slug, description, icon, display_order, is_active)
VALUES
  ('Survival Bases', 'survival-bases', 'Complete starter houses, cliffside bunkers, and multi-floor survival hubs.', 'home', 1, TRUE),
  ('Farms', 'farms', 'Iron, gunpowder, raid, villager crop, and auto-harvest resource farms.', 'wheat', 2, TRUE),
  ('Redstone', 'redstone', 'Piston doors, super smelters, potion brewers, and compact logic modules.', 'cpu', 3, TRUE),
  ('Storage Systems', 'storage-systems', 'Multi-item sorters, shulker loaders, and bulk hall templates.', 'archive', 4, TRUE),
  ('Shops', 'shops', 'Compact market stalls and Nether-hub storefronts ready for economy plots.', 'store', 5, TRUE),
  ('Medieval Builds', 'medieval-builds', 'Timber-frame taverns, stone towers, bridges, and harbor warehouses.', 'castle', 6, TRUE),
  ('Modern Builds', 'modern-builds', 'Clean concrete villas, glass observatories, and sleek trading halls.', 'building-2', 7, TRUE),
  ('Spawn Structures', 'spawn-structures', 'Nether hub portals, public enchanting halls, and town center landmarks.', 'compass', 8, TRUE),
  ('Decorations', 'decorations', 'Interior detailing, street lamps, custom trees, and market props.', 'sparkles', 9, TRUE),
  ('Other', 'other', 'Statues, pixel art frames, terraforming stamps, and utility structures.', 'layers', 10, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- B. Schematics
CREATE TABLE IF NOT EXISTS public.schematics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.schematic_categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 5 AND 120),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 3 AND 130),
  description TEXT NOT NULL CHECK (char_length(trim(description)) BETWEEN 20 AND 8000),
  minecraft_version TEXT NOT NULL CHECK (char_length(trim(minecraft_version)) BETWEEN 3 AND 24),
  file_format TEXT NOT NULL CHECK (file_format IN ('.schem', '.schematic', '.litematic')),
  file_path TEXT NOT NULL UNIQUE CHECK (
    position('..' in file_path) = 0
    AND file_path ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(schem|schematic|litematic)$'
  ),
  preview_path TEXT NULL CHECK (
    preview_path IS NULL
    OR (
      position('..' in preview_path) = 0
      AND preview_path ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(png|jpg|jpeg|webp)$'
    )
  ),
  file_size BIGINT NOT NULL CHECK (file_size >= 0 AND file_size <= 10485760),
  width INTEGER NULL CHECK (width IS NULL OR (width >= 1 AND width <= 1024)),
  height INTEGER NULL CHECK (height IS NULL OR (height >= 1 AND height <= 512)),
  length INTEGER NULL CHECK (length IS NULL OR (length >= 1 AND length <= 1024)),
  block_count BIGINT NULL CHECK (block_count IS NULL OR (block_count >= 1 AND block_count <= 100000000)),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'pending_upload', 'pending_review', 'approved', 'rejected', 'hidden', 'deleted')
  ),
  rejection_reason TEXT NULL CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 500),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  download_count BIGINT NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  favorite_count BIGINT NOT NULL DEFAULT 0 CHECK (favorite_count >= 0),
  search_tsv TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(minecraft_version, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ NULL,
  published_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_schematics_author ON public.schematics (author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_schematics_category ON public.schematics (category_id, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_schematics_status_pub ON public.schematics (status, is_featured DESC, published_at DESC, id DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_schematics_mc_version ON public.schematics (minecraft_version) WHERE status = 'approved' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_schematics_downloads ON public.schematics (download_count DESC, id DESC) WHERE status = 'approved' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_schematics_favorites ON public.schematics (favorite_count DESC, id DESC) WHERE status = 'approved' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_schematics_search_tsv ON public.schematics USING GIN (search_tsv);

-- C. Schematic Versions (new file revisions require moderation)
CREATE TABLE IF NOT EXISTS public.schematic_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id UUID NOT NULL REFERENCES public.schematics(id) ON DELETE CASCADE,
  version_label TEXT NOT NULL CHECK (char_length(trim(version_label)) BETWEEN 1 AND 32),
  file_path TEXT NOT NULL UNIQUE CHECK (
    position('..' in file_path) = 0
    AND file_path ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(schem|schematic|litematic)$'
  ),
  file_format TEXT NOT NULL CHECK (file_format IN ('.schem', '.schematic', '.litematic')),
  file_size BIGINT NOT NULL CHECK (file_size >= 0 AND file_size <= 10485760),
  changelog TEXT NULL CHECK (changelog IS NULL OR char_length(changelog) <= 2000),
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending_upload' CHECK (
    status IN ('pending_upload', 'pending_review', 'approved', 'rejected')
  ),
  rejection_reason TEXT NULL CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 500),
  reviewed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schematic_versions_schematic ON public.schematic_versions (schematic_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_schematic_versions_pending ON public.schematic_versions (status, created_at ASC);

-- D. Schematic Favorites
CREATE TABLE IF NOT EXISTS public.schematic_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id UUID NOT NULL REFERENCES public.schematics(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT schematic_favorites_unique UNIQUE (schematic_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_schematic_favorites_user ON public.schematic_favorites (user_id, created_at DESC);

-- E. Schematic Download Audit & Cooldown Window
CREATE TABLE IF NOT EXISTS public.schematic_downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id UUID NOT NULL REFERENCES public.schematics(id) ON DELETE CASCADE,
  version_id UUID NULL REFERENCES public.schematic_versions(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schematic_downloads_cooldown
  ON public.schematic_downloads (schematic_id, user_id, created_at DESC);

-- F. Schematic Reports
CREATE TABLE IF NOT EXISTS public.schematic_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id UUID NOT NULL REFERENCES public.schematics(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 60),
  description TEXT NULL CHECK (description IS NULL OR char_length(description) <= 1000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed', 'action_taken')),
  reviewed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_schematic_reports_unique_pending
  ON public.schematic_reports (schematic_id, reporter_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_schematic_reports_status ON public.schematic_reports (status, created_at DESC);

-- G. Schematic Moderation Logs (Append-only)
CREATE TABLE IF NOT EXISTS public.schematic_moderation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id UUID NOT NULL REFERENCES public.schematics(id) ON DELETE CASCADE,
  moderator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action TEXT NOT NULL CHECK (char_length(trim(action)) BETWEEN 2 AND 50),
  reason TEXT NULL CHECK (reason IS NULL OR char_length(reason) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schematic_moderation_logs_created ON public.schematic_moderation_logs (created_at DESC);

-- ============================================================================
-- 2. TRIGGER GUARDS & ATOMIC COUNTERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_schematic_category_touch()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schematic_categories_touch ON public.schematic_categories;
CREATE TRIGGER trg_schematic_categories_touch
  BEFORE UPDATE ON public.schematic_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_schematic_category_touch();

-- Prevent members from forging moderation fields, counters, author_id, or file_path directly
CREATE OR REPLACE FUNCTION public.handle_schematic_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_category_active BOOLEAN;
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.title := trim(NEW.title);
    NEW.description := trim(NEW.description);
    NEW.minecraft_version := trim(NEW.minecraft_version);

    SELECT is_active INTO v_category_active
    FROM public.schematic_categories
    WHERE id = NEW.category_id;

    IF v_category_active IS DISTINCT FROM TRUE THEN
      RAISE EXCEPTION 'Selected schematic category does not exist or is inactive.';
    END IF;

    -- Members can only create records in draft or pending_upload; zero direct approval
    IF current_user IN ('authenticated', 'anon') THEN
      NEW.author_id := auth.uid();
      IF NEW.status NOT IN ('draft', 'pending_upload') THEN
        NEW.status := 'pending_upload';
      END IF;
      NEW.is_featured := FALSE;
      NEW.download_count := 0;
      NEW.favorite_count := 0;
      NEW.rejection_reason := NULL;
      NEW.submitted_at := NULL;
      NEW.published_at := NULL;
      NEW.deleted_at := NULL;
    END IF;

    NEW.created_at := NOW();
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.title := trim(NEW.title);
    NEW.description := trim(NEW.description);
    NEW.minecraft_version := trim(NEW.minecraft_version);
    NEW.updated_at := NOW();

    IF current_user IN ('authenticated', 'anon') AND NOT public.is_my_min_role('moderator') THEN
      NEW.author_id := OLD.author_id;
      NEW.slug := OLD.slug;
      NEW.file_path := OLD.file_path;
      NEW.file_format := OLD.file_format;
      NEW.file_size := OLD.file_size;
      NEW.status := OLD.status;
      NEW.rejection_reason := OLD.rejection_reason;
      NEW.is_featured := OLD.is_featured;
      NEW.download_count := OLD.download_count;
      NEW.favorite_count := OLD.favorite_count;
      NEW.submitted_at := OLD.submitted_at;
      NEW.published_at := OLD.published_at;
      NEW.deleted_at := OLD.deleted_at;
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schematics_guard ON public.schematics;
CREATE TRIGGER trg_schematics_guard
  BEFORE INSERT OR UPDATE ON public.schematics
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_schematic_guard();

-- Atomic favorite counter trigger
CREATE OR REPLACE FUNCTION public.handle_schematic_favorite_counter()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.schematics
    SET favorite_count = favorite_count + 1
    WHERE id = NEW.schematic_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.schematics
    SET favorite_count = GREATEST(favorite_count - 1, 0)
    WHERE id = OLD.schematic_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_schematic_favorite_counter ON public.schematic_favorites;
CREATE TRIGGER trg_schematic_favorite_counter
  AFTER INSERT OR DELETE ON public.schematic_favorites
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_schematic_favorite_counter();

-- ============================================================================
-- 3. SECURITY DEFINER WORKFLOW & MODERATION RPCs
-- ============================================================================

-- Finalize Stage 2 schematic upload into pending_review
CREATE OR REPLACE FUNCTION public.finalize_schematic_upload(
  p_schematic_id UUID,
  p_verified_size BIGINT
)
RETURNS public.schematics
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_row public.schematics%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF p_verified_size IS NULL OR p_verified_size <= 0 OR p_verified_size > 10485760 THEN
    RAISE EXCEPTION 'Invalid schematic file size.';
  END IF;

  SELECT * INTO v_row
  FROM public.schematics
  WHERE id = p_schematic_id
    AND author_id = v_uid
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Schematic submission not found or not owned by caller.';
  END IF;

  IF v_row.status NOT IN ('draft', 'pending_upload') THEN
    RAISE EXCEPTION 'Only draft or pending_upload submissions can be finalized for review.';
  END IF;

  UPDATE public.schematics
  SET
    file_size = p_verified_size,
    status = 'pending_review',
    submitted_at = COALESCE(submitted_at, NOW()),
    rejection_reason = NULL,
    updated_at = NOW()
  WHERE id = p_schematic_id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_schematic_upload(UUID, BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finalize_schematic_upload(UUID, BIGINT) TO authenticated;

-- Save / revert upload reservation into draft or attach verified preview path for owner
CREATE OR REPLACE FUNCTION public.update_own_schematic_submission(
  p_schematic_id UUID,
  p_category_id UUID,
  p_title TEXT,
  p_description TEXT,
  p_minecraft_version TEXT,
  p_width INTEGER,
  p_height INTEGER,
  p_length INTEGER,
  p_block_count BIGINT,
  p_preview_path TEXT,
  p_target_status TEXT DEFAULT NULL
)
RETURNS public.schematics
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_row public.schematics%ROWTYPE;
  v_cat_active BOOLEAN;
  v_next_status TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_row
  FROM public.schematics
  WHERE id = p_schematic_id
    AND author_id = v_uid
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Schematic submission not found or not owned by caller.';
  END IF;

  SELECT is_active INTO v_cat_active
  FROM public.schematic_categories
  WHERE id = p_category_id;

  IF v_cat_active IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'Selected category is inactive or missing.';
  END IF;

  v_next_status := v_row.status;
  IF p_target_status IS NOT NULL THEN
    IF p_target_status = 'draft' AND v_row.status IN ('draft', 'pending_upload', 'rejected') THEN
      v_next_status := 'draft';
    ELSIF p_target_status = 'pending_review' AND v_row.status IN ('draft', 'rejected') AND v_row.file_size > 0 THEN
      v_next_status := 'pending_review';
    ELSE
      RAISE EXCEPTION 'Invalid status transition requested.';
    END IF;
  END IF;

  UPDATE public.schematics
  SET
    category_id = p_category_id,
    title = trim(p_title),
    description = trim(p_description),
    minecraft_version = trim(p_minecraft_version),
    width = p_width,
    height = p_height,
    length = p_length,
    block_count = p_block_count,
    preview_path = COALESCE(p_preview_path, preview_path),
    status = v_next_status,
    submitted_at = CASE WHEN v_next_status = 'pending_review' THEN NOW() ELSE submitted_at END,
    updated_at = NOW()
  WHERE id = p_schematic_id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.update_own_schematic_submission(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, BIGINT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_own_schematic_submission(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, BIGINT, TEXT, TEXT) TO authenticated;

-- Finalize new schematic version upload into pending_review
CREATE OR REPLACE FUNCTION public.finalize_schematic_version(
  p_version_id UUID,
  p_verified_size BIGINT
)
RETURNS public.schematic_versions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ver public.schematic_versions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF p_verified_size IS NULL OR p_verified_size <= 0 OR p_verified_size > 10485760 THEN
    RAISE EXCEPTION 'Invalid version file size.';
  END IF;

  SELECT * INTO v_ver
  FROM public.schematic_versions
  WHERE id = p_version_id
    AND uploaded_by = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Schematic version not found or unauthorized.';
  END IF;

  IF v_ver.status <> 'pending_upload' THEN
    RAISE EXCEPTION 'Version upload has already been finalized.';
  END IF;

  UPDATE public.schematic_versions
  SET
    file_size = p_verified_size,
    status = 'pending_review'
  WHERE id = p_version_id
  RETURNING * INTO v_ver;

  RETURN v_ver;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_schematic_version(UUID, BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finalize_schematic_version(UUID, BIGINT) TO authenticated;

-- Soft delete own schematic
CREATE OR REPLACE FUNCTION public.soft_delete_schematic(p_schematic_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.schematics
  SET
    status = 'deleted',
    deleted_at = NOW(),
    updated_at = NOW()
  WHERE id = p_schematic_id
    AND author_id = v_uid
    AND deleted_at IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.soft_delete_schematic(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.soft_delete_schematic(UUID) TO authenticated;

-- Record authorized download atomically (10-minute cooldown prevents counter inflation)
CREATE OR REPLACE FUNCTION public.record_schematic_download(
  p_schematic_id UUID,
  p_version_id UUID DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_status TEXT;
  v_deleted TIMESTAMPTZ;
  v_ver_ok BOOLEAN;
  v_recent BOOLEAN;
  v_downloads BIGINT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT status, deleted_at, download_count
  INTO v_status, v_deleted, v_downloads
  FROM public.schematics
  WHERE id = p_schematic_id;

  IF NOT FOUND OR v_deleted IS NOT NULL OR v_status <> 'approved' THEN
    RAISE EXCEPTION 'Schematic is not approved for download.';
  END IF;

  IF p_version_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.schematic_versions
      WHERE id = p_version_id AND schematic_id = p_schematic_id AND status = 'approved'
    ) INTO v_ver_ok;
    IF NOT v_ver_ok THEN
      RAISE EXCEPTION 'Requested schematic version is not approved.';
    END IF;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.schematic_downloads
    WHERE schematic_id = p_schematic_id
      AND user_id = v_uid
      AND created_at > NOW() - INTERVAL '10 minutes'
  ) INTO v_recent;

  IF NOT v_recent THEN
    INSERT INTO public.schematic_downloads (schematic_id, version_id, user_id)
    VALUES (p_schematic_id, p_version_id, v_uid);

    UPDATE public.schematics
    SET download_count = download_count + 1
    WHERE id = p_schematic_id
    RETURNING download_count INTO v_downloads;
  END IF;

  RETURN v_downloads;
END;
$$;

REVOKE ALL ON FUNCTION public.record_schematic_download(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_schematic_download(UUID, UUID) TO authenticated;

-- Staff Moderation: approve, reject, hide, restore, feature, unfeature
CREATE OR REPLACE FUNCTION public.moderate_schematic(
  p_schematic_id UUID,
  p_action TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.schematics
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_row public.schematics%ROWTYPE;
  v_reason TEXT := NULLIF(trim(COALESCE(p_reason, '')), '');
BEGIN
  IF v_uid IS NULL OR NOT public.is_my_min_role('moderator') THEN
    RAISE EXCEPTION 'Forbidden: staff privileges required.';
  END IF;

  IF p_action NOT IN ('approve', 'reject', 'hide', 'restore', 'feature', 'unfeature') THEN
    RAISE EXCEPTION 'Unsupported schematic moderation action.';
  END IF;

  SELECT * INTO v_row
  FROM public.schematics
  WHERE id = p_schematic_id
    AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Schematic not found.';
  END IF;

  -- Prevent members/moderators from approving their own submission (owner retains final authority)
  IF p_action = 'approve' AND v_row.author_id = v_uid AND NOT public.is_my_min_role('owner') THEN
    RAISE EXCEPTION 'Forbidden: you cannot approve your own submission.';
  END IF;

  IF p_action = 'reject' AND v_reason IS NULL THEN
    RAISE EXCEPTION 'Rejection requires a clear moderation reason.';
  END IF;

  IF p_action = 'approve' THEN
    UPDATE public.schematics
    SET
      status = 'approved',
      rejection_reason = NULL,
      published_at = COALESCE(published_at, NOW()),
      updated_at = NOW()
    WHERE id = p_schematic_id
    RETURNING * INTO v_row;
  ELSIF p_action = 'reject' THEN
    UPDATE public.schematics
    SET
      status = 'rejected',
      rejection_reason = v_reason,
      is_featured = FALSE,
      updated_at = NOW()
    WHERE id = p_schematic_id
    RETURNING * INTO v_row;
  ELSIF p_action = 'hide' THEN
    UPDATE public.schematics
    SET
      status = 'hidden',
      rejection_reason = COALESCE(v_reason, rejection_reason),
      is_featured = FALSE,
      updated_at = NOW()
    WHERE id = p_schematic_id
    RETURNING * INTO v_row;
  ELSIF p_action = 'restore' THEN
    UPDATE public.schematics
    SET
      status = 'approved',
      rejection_reason = NULL,
      published_at = COALESCE(published_at, NOW()),
      updated_at = NOW()
    WHERE id = p_schematic_id
    RETURNING * INTO v_row;
  ELSIF p_action = 'feature' THEN
    IF v_row.status <> 'approved' THEN
      RAISE EXCEPTION 'Only approved schematics can be featured.';
    END IF;
    UPDATE public.schematics
    SET is_featured = TRUE, updated_at = NOW()
    WHERE id = p_schematic_id
    RETURNING * INTO v_row;
  ELSIF p_action = 'unfeature' THEN
    UPDATE public.schematics
    SET is_featured = FALSE, updated_at = NOW()
    WHERE id = p_schematic_id
    RETURNING * INTO v_row;
  END IF;

  INSERT INTO public.schematic_moderation_logs (schematic_id, moderator_id, action, reason)
  VALUES (p_schematic_id, v_uid, p_action, v_reason);

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.moderate_schematic(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.moderate_schematic(UUID, TEXT, TEXT) TO authenticated;

-- Staff Moderation for new versions (promotes approved version onto parent schematic)
CREATE OR REPLACE FUNCTION public.moderate_schematic_version(
  p_version_id UUID,
  p_action TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.schematic_versions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ver public.schematic_versions%ROWTYPE;
  v_reason TEXT := NULLIF(trim(COALESCE(p_reason, '')), '');
BEGIN
  IF v_uid IS NULL OR NOT public.is_my_min_role('moderator') THEN
    RAISE EXCEPTION 'Forbidden: staff privileges required.';
  END IF;

  IF p_action NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Unsupported version moderation action.';
  END IF;

  SELECT * INTO v_ver
  FROM public.schematic_versions
  WHERE id = p_version_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Schematic version not found.';
  END IF;

  IF v_ver.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Only pending_review versions can be moderated.';
  END IF;

  IF p_action = 'approve' AND v_ver.uploaded_by = v_uid AND NOT public.is_my_min_role('owner') THEN
    RAISE EXCEPTION 'Forbidden: you cannot approve your own schematic version.';
  END IF;

  IF p_action = 'reject' AND v_reason IS NULL THEN
    RAISE EXCEPTION 'Rejection requires a clear reason.';
  END IF;

  IF p_action = 'approve' THEN
    UPDATE public.schematic_versions
    SET
      status = 'approved',
      rejection_reason = NULL,
      reviewed_by = v_uid,
      reviewed_at = NOW()
    WHERE id = p_version_id
    RETURNING * INTO v_ver;

    UPDATE public.schematics
    SET
      file_path = v_ver.file_path,
      file_format = v_ver.file_format,
      file_size = v_ver.file_size,
      updated_at = NOW()
    WHERE id = v_ver.schematic_id;
  ELSE
    UPDATE public.schematic_versions
    SET
      status = 'rejected',
      rejection_reason = v_reason,
      reviewed_by = v_uid,
      reviewed_at = NOW()
    WHERE id = p_version_id
    RETURNING * INTO v_ver;
  END IF;

  INSERT INTO public.schematic_moderation_logs (schematic_id, moderator_id, action, reason)
  VALUES (v_ver.schematic_id, v_uid, 'version_' || p_action, v_reason);

  RETURN v_ver;
END;
$$;

REVOKE ALL ON FUNCTION public.moderate_schematic_version(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.moderate_schematic_version(UUID, TEXT, TEXT) TO authenticated;

-- Staff Report Review
CREATE OR REPLACE FUNCTION public.review_schematic_report(
  p_report_id UUID,
  p_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.schematic_reports
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_rep public.schematic_reports%ROWTYPE;
  v_reason TEXT := NULLIF(trim(COALESCE(p_reason, '')), '');
BEGIN
  IF v_uid IS NULL OR NOT public.is_my_min_role('moderator') THEN
    RAISE EXCEPTION 'Forbidden: staff privileges required.';
  END IF;

  IF p_status NOT IN ('reviewed', 'dismissed', 'action_taken') THEN
    RAISE EXCEPTION 'Invalid report resolution status.';
  END IF;

  UPDATE public.schematic_reports
  SET
    status = p_status,
    reviewed_by = v_uid,
    reviewed_at = NOW()
  WHERE id = p_report_id
  RETURNING * INTO v_rep;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Report not found.';
  END IF;

  INSERT INTO public.schematic_moderation_logs (schematic_id, moderator_id, action, reason)
  VALUES (v_rep.schematic_id, v_uid, 'report_' || p_status, v_reason);

  RETURN v_rep;
END;
$$;

REVOKE ALL ON FUNCTION public.review_schematic_report(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_schematic_report(UUID, TEXT, TEXT) TO authenticated;

-- Admin/Owner Category Management
CREATE OR REPLACE FUNCTION public.manage_schematic_category(
  p_category_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_is_active BOOLEAN
)
RETURNS public.schematic_categories
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_cat public.schematic_categories%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_my_min_role('admin') THEN
    RAISE EXCEPTION 'Forbidden: admin or owner privileges required.';
  END IF;

  UPDATE public.schematic_categories
  SET
    name = trim(p_name),
    description = NULLIF(trim(COALESCE(p_description, '')), ''),
    is_active = p_is_active,
    updated_at = NOW()
  WHERE id = p_category_id
  RETURNING * INTO v_cat;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Category not found.';
  END IF;

  RETURN v_cat;
END;
$$;

REVOKE ALL ON FUNCTION public.manage_schematic_category(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_schematic_category(UUID, TEXT, TEXT, BOOLEAN) TO authenticated;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) & COLUMN-SCOPED GRANTS
-- ============================================================================

ALTER TABLE public.schematic_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schematics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schematic_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schematic_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schematic_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schematic_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schematic_moderation_logs ENABLE ROW LEVEL SECURITY;

-- schematic_categories
REVOKE ALL ON TABLE public.schematic_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.schematic_categories TO anon, authenticated;

DROP POLICY IF EXISTS schematic_categories_select_active ON public.schematic_categories;
CREATE POLICY schematic_categories_select_active
  ON public.schematic_categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE OR public.is_my_min_role('moderator'));

-- schematics
REVOKE ALL ON TABLE public.schematics FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.schematics TO anon, authenticated;
GRANT INSERT (
  author_id,
  category_id,
  title,
  slug,
  description,
  minecraft_version,
  file_format,
  file_path,
  preview_path,
  file_size,
  width,
  height,
  length,
  block_count,
  status
) ON TABLE public.schematics TO authenticated;
GRANT UPDATE (
  category_id,
  title,
  description,
  minecraft_version,
  preview_path,
  width,
  height,
  length,
  block_count
) ON TABLE public.schematics TO authenticated;

DROP POLICY IF EXISTS schematics_select_visible ON public.schematics;
CREATE POLICY schematics_select_visible
  ON public.schematics
  FOR SELECT
  TO anon, authenticated
  USING (
    deleted_at IS NULL
    AND (
      status = 'approved'
      OR (SELECT auth.uid()) = author_id
      OR public.is_my_min_role('moderator')
    )
  );

DROP POLICY IF EXISTS schematics_insert_own ON public.schematics;
CREATE POLICY schematics_insert_own
  ON public.schematics
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND status IN ('draft', 'pending_upload')
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS schematics_update_own ON public.schematics;
CREATE POLICY schematics_update_own
  ON public.schematics
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = author_id
    AND deleted_at IS NULL
    AND status IN ('draft', 'pending_upload', 'rejected', 'approved')
  )
  WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND deleted_at IS NULL
  );

-- schematic_versions
REVOKE ALL ON TABLE public.schematic_versions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.schematic_versions TO anon, authenticated;
GRANT INSERT (
  schematic_id,
  version_label,
  file_path,
  file_format,
  file_size,
  changelog,
  uploaded_by,
  status
) ON TABLE public.schematic_versions TO authenticated;

DROP POLICY IF EXISTS schematic_versions_select_visible ON public.schematic_versions;
CREATE POLICY schematic_versions_select_visible
  ON public.schematic_versions
  FOR SELECT
  TO anon, authenticated
  USING (
    (
      status = 'approved'
      AND EXISTS (
        SELECT 1 FROM public.schematics s
        WHERE s.id = schematic_id AND s.status = 'approved' AND s.deleted_at IS NULL
      )
    )
    OR (SELECT auth.uid()) = uploaded_by
    OR public.is_my_min_role('moderator')
  );

DROP POLICY IF EXISTS schematic_versions_insert_own ON public.schematic_versions;
CREATE POLICY schematic_versions_insert_own
  ON public.schematic_versions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = uploaded_by
    AND status = 'pending_upload'
    AND EXISTS (
      SELECT 1 FROM public.schematics s
      WHERE s.id = schematic_id AND s.author_id = (SELECT auth.uid()) AND s.deleted_at IS NULL
    )
  );

-- schematic_favorites
REVOKE ALL ON TABLE public.schematic_favorites FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (schematic_id, user_id), DELETE ON TABLE public.schematic_favorites TO authenticated;

DROP POLICY IF EXISTS schematic_favorites_own ON public.schematic_favorites;
CREATE POLICY schematic_favorites_own
  ON public.schematic_favorites
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.schematics s
      WHERE s.id = schematic_id AND s.status = 'approved' AND s.deleted_at IS NULL
    )
  );

-- schematic_downloads (private audit log; accessed strictly via record_schematic_download RPC)
REVOKE ALL ON TABLE public.schematic_downloads FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS schematic_downloads_deny_all ON public.schematic_downloads;
CREATE POLICY schematic_downloads_deny_all
  ON public.schematic_downloads
  AS RESTRICTIVE
  FOR ALL
  TO anon, authenticated
  USING (FALSE)
  WITH CHECK (FALSE);

-- schematic_reports
REVOKE ALL ON TABLE public.schematic_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (schematic_id, reporter_id, reason, description) ON TABLE public.schematic_reports TO authenticated;

DROP POLICY IF EXISTS schematic_reports_select_own_or_staff ON public.schematic_reports;
CREATE POLICY schematic_reports_select_own_or_staff
  ON public.schematic_reports
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = reporter_id OR public.is_my_min_role('moderator'));

DROP POLICY IF EXISTS schematic_reports_insert_own ON public.schematic_reports;
CREATE POLICY schematic_reports_insert_own
  ON public.schematic_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = reporter_id
    AND EXISTS (
      SELECT 1 FROM public.schematics s
      WHERE s.id = schematic_id AND s.deleted_at IS NULL AND s.status = 'approved'
    )
  );

-- schematic_moderation_logs (append-only; read-only for staff)
REVOKE ALL ON TABLE public.schematic_moderation_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.schematic_moderation_logs TO authenticated;

DROP POLICY IF EXISTS schematic_moderation_logs_select_staff ON public.schematic_moderation_logs;
CREATE POLICY schematic_moderation_logs_select_staff
  ON public.schematic_moderation_logs
  FOR SELECT
  TO authenticated
  USING (public.is_my_min_role('moderator'));

-- ============================================================================
-- 5. SUPABASE STORAGE BUCKETS & POLICIES (PHASE 3)
-- ============================================================================

-- Keep existing private `schematics` bucket private (10 MB, schematic MIME types)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'schematics',
  'schematics',
  FALSE,
  10485760,
  ARRAY['application/octet-stream', 'application/gzip', 'application/x-gzip', 'application/zip']
)
ON CONFLICT (id) DO UPDATE
SET
  public = FALSE,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Private bucket for schematic preview images (5 MB, PNG/JPEG/WebP only — no SVG)
-- Previews are delivered to approved/authorized viewers via server-signed URLs.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'schematic_previews',
  'schematic_previews',
  FALSE,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = FALSE,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Replace Phase 1 blanket deny on `schematics` with database-enforced reservation policies
DROP POLICY IF EXISTS schematics_restrict_client_access ON storage.objects;

DROP POLICY IF EXISTS schematics_insert_reserved_own ON storage.objects;
CREATE POLICY schematics_insert_reserved_own
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'schematics'
    AND position('..' in name) = 0
    AND name ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(schem|schematic|litematic)$'
    AND array_length(storage.foldername(name), 1) = 2
    AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    AND (
      EXISTS (
        SELECT 1 FROM public.schematics s
        WHERE s.id = ((storage.foldername(name))[2])::uuid
          AND s.author_id = (SELECT auth.uid())
          AND s.file_path = name
          AND s.status = 'pending_upload'
          AND s.deleted_at IS NULL
      )
      OR EXISTS (
        SELECT 1 FROM public.schematic_versions sv
        WHERE sv.schematic_id = ((storage.foldername(name))[2])::uuid
          AND sv.uploaded_by = (SELECT auth.uid())
          AND sv.file_path = name
          AND sv.status = 'pending_upload'
      )
    )
  );

DROP POLICY IF EXISTS schematics_select_owner_or_staff ON storage.objects;
CREATE POLICY schematics_select_owner_or_staff
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'schematics'
    AND position('..' in name) = 0
    AND (
      (SELECT auth.uid())::text = (storage.foldername(name))[1]
      OR public.is_my_min_role('moderator')
    )
  );

DROP POLICY IF EXISTS schematics_delete_draft_own_or_staff ON storage.objects;
CREATE POLICY schematics_delete_draft_own_or_staff
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'schematics'
    AND position('..' in name) = 0
    AND (
      EXISTS (
        SELECT 1 FROM public.schematics s
        WHERE s.file_path = name
          AND s.author_id = (SELECT auth.uid())
          AND s.status IN ('draft', 'pending_upload', 'rejected')
      )
      OR public.is_my_min_role('moderator')
    )
  );

-- Note: NO UPDATE policy on `schematics` or `schematic_previews` so uploaded files are immutable.

DROP POLICY IF EXISTS schematic_previews_insert_own ON storage.objects;
CREATE POLICY schematic_previews_insert_own
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'schematic_previews'
    AND position('..' in name) = 0
    AND name ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(png|jpg|jpeg|webp)$'
    AND array_length(storage.foldername(name), 1) = 2
    AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    AND EXISTS (
      SELECT 1 FROM public.schematics s
      WHERE s.id = ((storage.foldername(name))[2])::uuid
        AND s.author_id = (SELECT auth.uid())
        AND s.preview_path = name
        AND s.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS schematic_previews_select_owner_or_staff ON storage.objects;
CREATE POLICY schematic_previews_select_owner_or_staff
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'schematic_previews'
    AND position('..' in name) = 0
    AND (
      (SELECT auth.uid())::text = (storage.foldername(name))[1]
      OR public.is_my_min_role('moderator')
    )
  );

DROP POLICY IF EXISTS schematic_previews_delete_own_or_staff ON storage.objects;
CREATE POLICY schematic_previews_delete_own_or_staff
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'schematic_previews'
    AND position('..' in name) = 0
    AND (
      (SELECT auth.uid())::text = (storage.foldername(name))[1]
      OR public.is_my_min_role('moderator')
    )
  );
