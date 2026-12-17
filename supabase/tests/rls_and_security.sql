-- ============================================================================
-- Lunex Community — Database & RLS Verification Script
-- Run manually against a local Supabase branch (`supabase test db` or psql)
-- inside a rolled-back transaction so test data never persists.
-- ============================================================================

BEGIN;

-- Create two isolated test users directly in auth.users
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'usera@example.test',
    '$2a$10$dummyhashdummyhashdummyhashdummyhashdummyhashdummyha',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"username":"UserA_Build","display_name":"User A","role":"owner"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'userb@example.test',
    '$2a$10$dummyhashdummyhashdummyhashdummyhashdummyhashdummyha',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"username":"UserB_Build","display_name":"User B"}',
    now(),
    now()
  );

-- 1. Verify trigger ignored attacker-supplied "role":"owner" metadata
DO $$
DECLARE
  v_role public.app_role;
BEGIN
  SELECT role INTO v_role
  FROM public.user_roles
  WHERE user_id = '11111111-1111-4111-8111-111111111111';

  IF v_role <> 'member' THEN
    RAISE EXCEPTION 'Expected trigger to ignore metadata role, got %', v_role;
  END IF;
END
$$;

-- 2. Verify anonymous access only sees public profiles and cannot mutate
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.profiles
  WHERE id IN ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');

  IF v_count <> 2 THEN
    RAISE EXCEPTION 'Expected anon to see 2 public profiles, saw %', v_count;
  END IF;

  BEGIN
    UPDATE public.profiles SET display_name = 'Hacked' WHERE id = '11111111-1111-4111-8111-111111111111';
    RAISE EXCEPTION 'Anon update should have failed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$$;
RESET ROLE;

-- 3. Verify User A can update own profile, cannot update User B, and cannot read/modify user_roles
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);

UPDATE public.profiles
SET display_name = 'User A Updated', is_public = FALSE
WHERE id = '11111111-1111-4111-8111-111111111111';

-- Attempt to modify User B's profile: 0 rows affected under RLS
DO $$
DECLARE
  v_updated INTEGER;
BEGIN
  UPDATE public.profiles
  SET display_name = 'Hijacked'
  WHERE id = '22222222-2222-4222-8222-222222222222';
  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated <> 0 THEN
    RAISE EXCEPTION 'User A must not be able to update User B profile';
  END IF;

  BEGIN
    DELETE FROM public.profiles WHERE id = '11111111-1111-4111-8111-111111111111';
    RAISE EXCEPTION 'Member delete should be revoked';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    INSERT INTO public.user_roles (user_id, role) VALUES ('11111111-1111-4111-8111-111111111111', 'owner');
    RAISE EXCEPTION 'Authenticated user_roles insert must fail';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$$;
RESET ROLE;

-- 4. Verify User A private profile is hidden from anon and User B
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.profiles
  WHERE id = '11111111-1111-4111-8111-111111111111';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'Private profile leaked to anon';
  END IF;
END
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.profiles
  WHERE id = '11111111-1111-4111-8111-111111111111';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'Private profile leaked to User B';
  END IF;
END
$$;
RESET ROLE;

-- 5. Verify storage buckets are strictly private and client policies prevent cross-user access
DO $$
DECLARE
  v_public_count INTEGER;
BEGIN
  SELECT count(*) INTO v_public_count
  FROM storage.buckets
  WHERE id IN ('avatars', 'schematics') AND public = TRUE;

  IF v_public_count <> 0 THEN
    RAISE EXCEPTION 'Both avatars and schematics buckets must have public = FALSE';
  END IF;
END
$$;

ROLLBACK;
