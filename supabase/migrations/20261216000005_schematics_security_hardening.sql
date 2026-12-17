-- ============================================================================
-- Lunex Community — Phase 3 Additive Corrective Migration 005
-- Hardens guard triggers, column grants, version promotion, bucket MIME rules,
-- draft uploads, and preview deletion/swap protection without modifying 004.
-- ============================================================================

-- 1. Harden trigger guard:
--    - Enforce file_size = 0 on direct client INSERT (prevents phantom drafts bypassing upload)
--    - Validate category is_active on UPDATE
--    - Lock preview_path on UPDATE after leaving draft/pending_upload/rejected
--    - Apply protected-column freeze uniformly to direct authenticated/anon updates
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

    IF current_user IN ('authenticated', 'anon') THEN
      NEW.author_id := auth.uid();
      IF NEW.status NOT IN ('draft', 'pending_upload') THEN
        NEW.status := 'pending_upload';
      END IF;
      NEW.is_featured := FALSE;
      NEW.file_size := 0;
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

    IF NEW.category_id IS DISTINCT FROM OLD.category_id THEN
      SELECT is_active INTO v_category_active
      FROM public.schematic_categories
      WHERE id = NEW.category_id;

      IF v_category_active IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Selected schematic category does not exist or is inactive.';
      END IF;
    END IF;

    IF current_user IN ('authenticated', 'anon') THEN
      NEW.author_id := OLD.author_id;
      NEW.slug := OLD.slug;
      NEW.file_path := OLD.file_path;
      NEW.file_format := OLD.file_format;
      NEW.file_size := OLD.file_size;
      IF OLD.status NOT IN ('draft', 'pending_upload', 'rejected') THEN
        NEW.preview_path := OLD.preview_path;
      END IF;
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

-- 2. Remove direct client UPDATE grant on preview_path
REVOKE UPDATE (preview_path) ON TABLE public.schematics FROM authenticated;

-- 3. Ensure version promotion fails safely if parent schematic was deleted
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
    WHERE id = v_ver.schematic_id
      AND deleted_at IS NULL;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Parent schematic is deleted or missing.';
    END IF;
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

-- 4. Remove application/zip from private `schematics` bucket MIME allowlist
UPDATE storage.buckets
SET
  public = FALSE,
  allowed_mime_types = ARRAY['application/octet-stream', 'application/gzip', 'application/x-gzip']
WHERE id = 'schematics';

-- 5. Fix draft upload support + lock file_size = 0 + prevent unmoderated preview swaps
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
        WHERE s.id::text = (storage.foldername(name))[2]
          AND s.author_id = (SELECT auth.uid())
          AND s.file_path = name
          AND s.status IN ('draft', 'pending_upload')
          AND s.file_size = 0
          AND s.deleted_at IS NULL
      )
      OR EXISTS (
        SELECT 1 FROM public.schematic_versions sv
        WHERE sv.schematic_id::text = (storage.foldername(name))[2]
          AND sv.uploaded_by = (SELECT auth.uid())
          AND sv.file_path = name
          AND sv.status = 'pending_upload'
          AND sv.file_size = 0
      )
    )
  );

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
      WHERE s.id::text = (storage.foldername(name))[2]
        AND s.author_id = (SELECT auth.uid())
        AND s.preview_path = name
        AND s.status IN ('draft', 'pending_upload', 'rejected')
        AND s.deleted_at IS NULL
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
      EXISTS (
        SELECT 1 FROM public.schematics s
        WHERE s.preview_path = name
          AND s.author_id = (SELECT auth.uid())
          AND s.status IN ('draft', 'pending_upload', 'rejected')
      )
      OR public.is_my_min_role('moderator')
    )
  );
