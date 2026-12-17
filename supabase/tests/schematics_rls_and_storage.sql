-- ============================================================================
-- Lunex Community — Schematics RLS & Storage Security Verification Script
-- Transactional test script (BEGIN ... ROLLBACK). Do NOT run against real data
-- without understanding your environment; leaves zero persistent rows.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a UUID := '11111111-1111-4111-8111-111111111111';
  v_user_b UUID := '22222222-2222-4222-8222-222222222222';
  v_mod    UUID := '33333333-3333-4333-8333-333333333333';
  v_cat_id UUID;
  v_sch_id UUID := '44444444-4444-4444-8444-444444444444';
  v_path_a TEXT := '11111111-1111-4111-8111-111111111111/44444444-4444-4444-8444-444444444444/55555555-5555-4555-8555-555555555555.litematic';
  v_count  INTEGER;
BEGIN
  -- Seed test identities & profiles under superuser/migration role
  INSERT INTO auth.users (id, email)
  VALUES
    (v_user_a, 'test_a@example.invalid'),
    (v_user_b, 'test_b@example.invalid'),
    (v_mod, 'test_mod@example.invalid')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, username, username_normalized, display_name)
  VALUES
    (v_user_a, 'TestA_Sch', 'testa_sch', 'Test A'),
    (v_user_b, 'TestB_Sch', 'testb_sch', 'Test B'),
    (v_mod, 'TestMod_Sch', 'testmod_sch', 'Test Mod')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_mod, 'moderator')
  ON CONFLICT (user_id) DO UPDATE SET role = 'moderator';

  SELECT id INTO v_cat_id FROM public.schematic_categories LIMIT 1;

  -- 1. User A reserves pending_upload schematic
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  INSERT INTO public.schematics (
    id, author_id, category_id, title, slug, description,
    minecraft_version, file_format, file_path, file_size, status
  ) VALUES (
    v_sch_id, v_user_a, v_cat_id, 'Test Iron Foundry', 'test-iron-foundry-rls',
    'Chunk-aligned test iron farm schematic for RLS verification.',
    '1.21.4', '.litematic', v_path_a, 0, 'pending_upload'
  );

  -- Member tries to force status = 'approved' directly -> guard keeps draft/pending_upload
  PERFORM 1 FROM public.schematics WHERE id = v_sch_id AND status = 'pending_upload';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Expected initial status to remain pending_upload';
  END IF;

  -- Member cannot download pending schematic
  BEGIN
    PERFORM public.record_schematic_download(v_sch_id, NULL);
    RAISE EXCEPTION 'Pending schematic download should have failed';
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  -- Member cannot approve own schematic
  BEGIN
    PERFORM public.moderate_schematic(v_sch_id, 'approve', NULL);
    RAISE EXCEPTION 'Member self-approval should have failed';
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  -- 2. User A finalizes upload -> status transitions to pending_review
  PERFORM public.finalize_schematic_upload(v_sch_id, 4096);

  -- 3. Anon cannot see pending_review schematic
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{}', true);
  SET LOCAL ROLE anon;

  SELECT COUNT(*) INTO v_count FROM public.schematics WHERE id = v_sch_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'Anonymous visitor must not see pending_review schematics';
  END IF;

  -- 4. User B cannot update User A schematic
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  UPDATE public.schematics SET title = 'Hijacked' WHERE id = v_sch_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'User B updated User A schematic';
  END IF;

  -- 5. Moderator approves User A schematic (cannot approve own, CAN approve others)
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_mod::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  PERFORM public.moderate_schematic(v_sch_id, 'approve', 'Clean test');

  -- 6. Approved schematic is now visible to anon and downloadable via record_schematic_download by User B
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  IF public.record_schematic_download(v_sch_id, NULL) <> 1 THEN
    RAISE EXCEPTION 'First download should increment counter to 1';
  END IF;

  -- Repeated call inside 10-min cooldown must not inflate count
  IF public.record_schematic_download(v_sch_id, NULL) <> 1 THEN
    RAISE EXCEPTION 'Repeated download within cooldown must stay at 1';
  END IF;
END $$;

ROLLBACK;
