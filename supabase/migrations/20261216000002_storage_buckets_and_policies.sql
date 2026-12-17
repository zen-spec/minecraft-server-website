-- ============================================================================
-- Lunex Community — Backend Migration 002
-- Private Storage Buckets (avatars, schematics) & Strict Storage RLS Policies
-- ============================================================================

-- 1. Buckets
-- avatars: Private bucket; server issues short-lived signed URLs after
-- verifying profile visibility (is_public = TRUE) or owner identity.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  FALSE,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- schematics: Strictly private bucket; moderation and approved downloads happen server-side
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
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Policies on storage.objects
-- Clean up any prior permissive policy names safely before creating strict rules
DROP POLICY IF EXISTS avatars_select_public_or_owner ON storage.objects;
DROP POLICY IF EXISTS schematics_deny_direct_client_access ON storage.objects;

-- avatars SELECT: authenticated owners only (public views receive server-signed URLs)
DROP POLICY IF EXISTS avatars_select_own_folder ON storage.objects;
CREATE POLICY avatars_select_own_folder
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND array_length(storage.foldername(name), 1) = 1
    AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    AND position('..' in name) = 0
  );

-- avatars INSERT: authenticated members can only upload into their own avatars/{user_id}/{filename} folder
DROP POLICY IF EXISTS avatars_insert_own_folder ON storage.objects;
CREATE POLICY avatars_insert_own_folder
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND array_length(storage.foldername(name), 1) = 1
    AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    AND position('..' in name) = 0
    AND (storage.filename(name) ~ '^[a-zA-Z0-9._-]+$')
  );

-- avatars UPDATE: owner only
DROP POLICY IF EXISTS avatars_update_own_folder ON storage.objects;
CREATE POLICY avatars_update_own_folder
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND array_length(storage.foldername(name), 1) = 1
    AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    AND position('..' in name) = 0
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND array_length(storage.foldername(name), 1) = 1
    AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    AND position('..' in name) = 0
    AND (storage.filename(name) ~ '^[a-zA-Z0-9._-]+$')
  );

-- avatars DELETE: owner only
DROP POLICY IF EXISTS avatars_delete_own_folder ON storage.objects;
CREATE POLICY avatars_delete_own_folder
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND array_length(storage.foldername(name), 1) = 1
    AND (SELECT auth.uid())::text = (storage.foldername(name))[1]
    AND position('..' in name) = 0
  );

-- schematics: RESTRICTIVE policy guaranteeing anon/authenticated never access schematics directly
DROP POLICY IF EXISTS schematics_restrict_client_access ON storage.objects;
CREATE POLICY schematics_restrict_client_access
  ON storage.objects
  AS RESTRICTIVE
  FOR ALL
  TO anon, authenticated
  USING (bucket_id <> 'schematics')
  WITH CHECK (bucket_id <> 'schematics');
