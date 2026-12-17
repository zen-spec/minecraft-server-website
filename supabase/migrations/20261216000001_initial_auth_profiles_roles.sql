-- ============================================================================
-- Lunex Community — Backend Migration 001
-- Initial Schema: profiles, user_roles, signup trigger, role helpers & RLS
-- ============================================================================

-- 1. Protected Role Enum
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'app_role' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.app_role AS ENUM ('owner', 'admin', 'moderator', 'member');
  END IF;
END
$$;

-- 2. Member Profiles Table (never stores email or privileged roles)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  username_normalized TEXT NOT NULL,
  display_name TEXT NOT NULL,
  minecraft_ign TEXT NULL,
  bio TEXT NULL,
  avatar_path TEXT NULL,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT profiles_username_length_chk
    CHECK (char_length(username) BETWEEN 3 AND 20),
  CONSTRAINT profiles_username_format_chk
    CHECK (username ~ '^[a-zA-Z0-9_]+$'),
  CONSTRAINT profiles_username_normalized_chk
    CHECK (username_normalized = lower(btrim(username))),
  CONSTRAINT profiles_username_reserved_chk
    CHECK (
      username_normalized NOT IN (
        'admin', 'administrator', 'moderator', 'mod', 'owner', 'staff',
        'system', 'support', 'lunex', 'lunexsmp', 'api', 'auth', 'login',
        'register', 'dashboard', 'settings', 'profile', 'profiles',
        'null', 'undefined'
      )
    ),
  CONSTRAINT profiles_display_name_length_chk
    CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 40),
  CONSTRAINT profiles_minecraft_ign_chk
    CHECK (minecraft_ign IS NULL OR minecraft_ign ~ '^[a-zA-Z0-9_]{3,16}$'),
  CONSTRAINT profiles_bio_length_chk
    CHECK (bio IS NULL OR char_length(bio) <= 400),
  CONSTRAINT profiles_avatar_path_chk
    CHECK (
      avatar_path IS NULL
      OR (
        char_length(avatar_path) BETWEEN 5 AND 255
        AND position('..' in avatar_path) = 0
        AND avatar_path ~ '^[0-9a-fA-F-]{36}/[a-zA-Z0-9._-]+$'
      )
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_normalized_uidx
  ON public.profiles (username_normalized);

CREATE INDEX IF NOT EXISTS profiles_is_public_created_at_idx
  ON public.profiles (is_public, created_at DESC);

-- Normalize username & enforce updated_at timestamp on insert/update
CREATE OR REPLACE FUNCTION public.handle_profile_normalization()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.username := btrim(NEW.username);
  NEW.username_normalized := lower(NEW.username);
  NEW.display_name := btrim(NEW.display_name);

  IF NEW.minecraft_ign IS NOT NULL THEN
    NEW.minecraft_ign := NULLIF(btrim(NEW.minecraft_ign), '');
  END IF;

  IF NEW.bio IS NOT NULL THEN
    NEW.bio := NULLIF(btrim(NEW.bio), '');
  END IF;

  IF NEW.avatar_path IS NOT NULL THEN
    NEW.avatar_path := NULLIF(btrim(NEW.avatar_path), '');
    IF NEW.avatar_path IS NOT NULL AND split_part(NEW.avatar_path, '/', 1) <> NEW.id::text THEN
      RAISE EXCEPTION 'avatar_path must belong to the owning user folder';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.id <> OLD.id THEN
      RAISE EXCEPTION 'Profile id cannot be changed';
    END IF;
    NEW.created_at := OLD.created_at;
  END IF;

  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_normalize ON public.profiles;
CREATE TRIGGER trg_profiles_normalize
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_profile_normalization();

-- 3. Protected Role Assignments Table (isolated from user-editable profiles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'member',
  granted_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS user_roles_role_idx
  ON public.user_roles (role);

CREATE OR REPLACE FUNCTION public.touch_user_roles_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_roles_updated_at ON public.user_roles;
CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_user_roles_updated_at();

-- 4. Trusted Server-Side Role Lookup Functions (safe search_path + minimal grants)
CREATE OR REPLACE FUNCTION public.role_rank(p_role public.app_role)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE p_role
    WHEN 'owner' THEN 4
    WHEN 'admin' THEN 3
    WHEN 'moderator' THEN 2
    WHEN 'member' THEN 1
    ELSE 0
  END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (SELECT ur.role FROM public.user_roles ur WHERE ur.user_id = auth.uid()),
    'member'::public.app_role
  );
$$;

CREATE OR REPLACE FUNCTION public.has_min_role(
  p_user_id UUID,
  p_required_role public.app_role
)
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
      WHERE ur.user_id = p_user_id
    ),
    FALSE
  );
$$;

REVOKE ALL ON FUNCTION public.handle_profile_normalization() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.touch_user_roles_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.role_rank(public.app_role) FROM PUBLIC;

REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

REVOKE ALL ON FUNCTION public.has_min_role(UUID, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_min_role(UUID, public.app_role) TO service_role;

CREATE OR REPLACE FUNCTION public.is_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    btrim(COALESCE(p_username, '')) ~ '^[a-zA-Z0-9_]{3,20}$'
    AND lower(btrim(p_username)) NOT IN (
      'admin', 'administrator', 'moderator', 'mod', 'owner', 'staff',
      'system', 'support', 'lunex', 'lunexsmp', 'api', 'auth', 'login',
      'register', 'dashboard', 'settings', 'profile', 'profiles',
      'null', 'undefined'
    )
    AND NOT EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.username_normalized = lower(btrim(p_username))
    );
$$;

REVOKE ALL ON FUNCTION public.is_username_available(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_username_available(TEXT) TO anon, authenticated, service_role;

-- 5. Automatic Profile & Default Role Creation on auth.users Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_raw_username TEXT;
  v_clean_username TEXT;
  v_display_name TEXT;
  v_minecraft_ign TEXT;
BEGIN
  -- Never accept role or privileged metadata from user-controlled raw_user_meta_data.
  v_raw_username := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'username', '')), '');

  IF v_raw_username IS NULL THEN
    -- Fallback username only when an auth user is provisioned without username metadata.
    v_clean_username := 'member_' || substr(replace(NEW.id::text, '-', ''), 1, 10);
  ELSE
    v_clean_username := v_raw_username;
  END IF;

  IF v_clean_username !~ '^[a-zA-Z0-9_]{3,20}$' THEN
    RAISE EXCEPTION 'Invalid username format supplied during registration';
  END IF;

  v_display_name := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), '');
  IF v_display_name IS NULL THEN
    v_display_name := v_clean_username;
  END IF;
  IF char_length(v_display_name) < 2 THEN
    v_display_name := v_clean_username;
  END IF;
  v_display_name := left(v_display_name, 40);

  v_minecraft_ign := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'minecraft_ign', '')), '');
  IF v_minecraft_ign IS NOT NULL AND v_minecraft_ign !~ '^[a-zA-Z0-9_]{3,16}$' THEN
    RAISE EXCEPTION 'Invalid Minecraft IGN format supplied during registration';
  END IF;

  -- Idempotent against duplicate execution for the same auth.users.id,
  -- while enforcing unique username_normalized across distinct users.
  INSERT INTO public.profiles (
    id,
    username,
    username_normalized,
    display_name,
    minecraft_ign,
    is_public
  )
  VALUES (
    NEW.id,
    v_clean_username,
    lower(v_clean_username),
    v_display_name,
    v_minecraft_ign,
    TRUE
  )
  ON CONFLICT (id) DO NOTHING;

  -- Default role is always member. Owner/admin/moderator must be granted manually via SQL/Console.
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'member'::public.app_role)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;

-- 6. Row Level Security Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Restrict base SQL privileges explicitly
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO anon, authenticated;
GRANT UPDATE (username, display_name, minecraft_ign, bio, avatar_path, is_public)
  ON TABLE public.profiles TO authenticated;

REVOKE ALL ON TABLE public.user_roles FROM PUBLIC, anon, authenticated;

-- profiles SELECT: public profiles are visible publicly; private profiles only to their owner
DROP POLICY IF EXISTS profiles_select_public ON public.profiles;
CREATE POLICY profiles_select_public
  ON public.profiles
  FOR SELECT
  TO anon, authenticated
  USING (is_public = TRUE);

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- profiles UPDATE: members can update only their own permitted profile row
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- user_roles: block all direct Data API access by anon/authenticated roles
DROP POLICY IF EXISTS user_roles_deny_all ON public.user_roles;
CREATE POLICY user_roles_deny_all
  ON public.user_roles
  FOR ALL
  TO anon, authenticated
  USING (FALSE)
  WITH CHECK (FALSE);
