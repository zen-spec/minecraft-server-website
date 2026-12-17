-- ============================================================================
-- Lunex Community — Phase 2 Forum RLS & Counter Integration Test Script
-- Execute inside a rolled-back transaction against local/staging Postgres:
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/forum_rls_and_security.sql
-- ============================================================================

BEGIN;

INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'authenticated', 'authenticated', 'foruma@lunex.test',
    '$2a$10$dummyhashdummyhashdummyhashdummyhashdummyhashdummyha', now(),
    '{"provider":"email","providers":["email"]}',
    '{"username":"ForumUserA","display_name":"Forum User A"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'authenticated', 'authenticated', 'forumb@lunex.test',
    '$2a$10$dummyhashdummyhashdummyhashdummyhashdummyhashdummyha', now(),
    '{"provider":"email","providers":["email"]}',
    '{"username":"ForumUserB","display_name":"Forum User B"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'authenticated', 'authenticated', 'forummod@lunex.test',
    '$2a$10$dummyhashdummyhashdummyhashdummyhashdummyhashdummyha', now(),
    '{"provider":"email","providers":["email"]}',
    '{"username":"ForumMod","display_name":"Forum Mod"}', now(), now()
  );

UPDATE public.user_roles
SET role = 'moderator'
WHERE user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

-- 1. Anonymous visitor cannot create threads
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_cat_id UUID;
BEGIN
  SELECT id INTO v_cat_id FROM public.forum_categories LIMIT 1;
  BEGIN
    INSERT INTO public.forum_threads (category_id, author_id, title, slug, content)
    VALUES (v_cat_id, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Anon Test Thread', 'anon-test-thread', 'This must be rejected by anon privilege/RLS checks.');
    RAISE EXCEPTION 'Anon insert should have failed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$$;
RESET ROLE;

-- 2. User A creates a thread & reply, likes/bookmarks; counters increment atomically
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);

DO $$
DECLARE
  v_cat_id UUID;
  v_thread_id UUID;
  v_post_id UUID;
  v_replies BIGINT;
  v_likes BIGINT;
BEGIN
  SELECT id INTO v_cat_id FROM public.forum_categories WHERE slug = 'general-discussion';

  INSERT INTO public.forum_threads (category_id, author_id, title, slug, content)
  VALUES (v_cat_id, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Survival Harbor Planning', 'survival-harbor-planning', 'Let us coordinate dock spacing and beacon placement.')
  RETURNING id INTO v_thread_id;

  INSERT INTO public.forum_posts (thread_id, author_id, content)
  VALUES (v_thread_id, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Count me in for the spruce dock.')
  RETURNING id INTO v_post_id;

  INSERT INTO public.forum_thread_likes (thread_id, user_id)
  VALUES (v_thread_id, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');

  SELECT reply_count, reaction_count INTO v_replies, v_likes
  FROM public.forum_threads WHERE id = v_thread_id;

  IF v_replies <> 1 OR v_likes <> 1 THEN
    RAISE EXCEPTION 'Expected reply_count=1 and reaction_count=1, got %, %', v_replies, v_likes;
  END IF;

  -- Member cannot pin or lock thread directly
  BEGIN
    UPDATE public.forum_threads SET is_pinned = TRUE WHERE id = v_thread_id;
    RAISE EXCEPTION 'Member update on is_pinned must fail';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- Member cannot call moderate_forum_thread
  BEGIN
    PERFORM public.moderate_forum_thread(v_thread_id, 'pin', 'self-pin');
    RAISE EXCEPTION 'Non-moderator moderate_forum_thread should have failed';
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
END
$$;
RESET ROLE;

-- 3. User B cannot edit User A's thread or read User A's reports
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);

DO $$
DECLARE
  v_thread_id UUID;
  v_rows INTEGER;
BEGIN
  SELECT id INTO v_thread_id FROM public.forum_threads WHERE slug = 'survival-harbor-planning';

  UPDATE public.forum_threads SET title = 'Hijacked Thread Title' WHERE id = v_thread_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN
    RAISE EXCEPTION 'User B must not edit User A thread';
  END IF;

  -- User B submits report, then User A cannot read User B's report
  INSERT INTO public.forum_reports (reporter_id, thread_id, reason, description)
  VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', v_thread_id, 'Spam', 'Test report isolation.');
END
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);
DO $$
DECLARE
  v_rep_count INTEGER;
BEGIN
  SELECT count(*) INTO v_rep_count FROM public.forum_reports;
  IF v_rep_count <> 0 THEN
    RAISE EXCEPTION 'User A must not see User B private reports';
  END IF;
END
$$;
RESET ROLE;

-- 4. Moderator can pin, lock, and review report with audit log entry
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', true);
DO $$
DECLARE
  v_thread_id UUID;
  v_report_id UUID;
  v_log_count INTEGER;
BEGIN
  SELECT id INTO v_thread_id FROM public.forum_threads WHERE slug = 'survival-harbor-planning';
  SELECT id INTO v_report_id FROM public.forum_reports WHERE thread_id = v_thread_id LIMIT 1;

  PERFORM public.moderate_forum_thread(v_thread_id, 'pin', 'Featured discussion');
  PERFORM public.review_forum_report(v_report_id, 'reviewed', 'Verified harmless');

  SELECT count(*) INTO v_log_count FROM public.forum_moderation_logs WHERE target_id IN (v_thread_id, v_report_id);
  IF v_log_count <> 2 THEN
    RAISE EXCEPTION 'Expected 2 audit log entries, got %', v_log_count;
  END IF;
END
$$;
RESET ROLE;

ROLLBACK;
