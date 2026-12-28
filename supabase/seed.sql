-- Kanso Demo Seed Data
-- Run with `supabase db reset` on local Supabase development environment.
-- Creates 2 demo users (owner & editor), 1 workspace, 1 board, 4 lists,
-- labels, cards with markdown descriptions, checklists, assignees, comments, and activity logs.

DO $$
DECLARE
  v_owner_id UUID := '11111111-1111-4111-8111-111111111111';
  v_editor_id UUID := '22222222-2222-4222-8222-222222222222';
  v_workspace_id UUID := '33333333-3333-4333-8333-333333333333';
  v_board_id UUID := '44444444-4444-4444-8444-444444444444';

  v_list_backlog UUID := '55555555-5555-4555-8555-555555555501';
  v_list_progress UUID := '55555555-5555-4555-8555-555555555502';
  v_list_review UUID := '55555555-5555-4555-8555-555555555503';
  v_list_done UUID := '55555555-5555-4555-8555-555555555504';

  v_label_feat UUID := '66666666-6666-4666-8666-666666666601';
  v_label_bug UUID := '66666666-6666-4666-8666-666666666602';
  v_label_ux UUID := '66666666-6666-4666-8666-666666666603';
  v_label_perf UUID := '66666666-6666-4666-8666-666666666604';

  v_card_1 UUID := '77777777-7777-4777-8777-777777777701';
  v_card_2 UUID := '77777777-7777-4777-8777-777777777702';
  v_card_3 UUID := '77777777-7777-4777-8777-777777777703';
  v_card_4 UUID := '77777777-7777-4777-8777-777777777704';
  v_card_5 UUID := '77777777-7777-4777-8777-777777777705';

  v_checklist_1 UUID := '88888888-8888-4888-8888-888888888801';
BEGIN
  -- Demo Auth Users (password: KansoDemo123!)
  INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  VALUES
    (
      v_owner_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'demo.owner@kanso.app',
      crypt('KansoDemo123!', gen_salt('bf')),
      NOW(),
      '',
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Raka Pratama"}'::jsonb,
      NOW(),
      NOW()
    ),
    (
      v_editor_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'demo.editor@kanso.app',
      crypt('KansoDemo123!', gen_salt('bf')),
      NOW(),
      '',
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Nadia Kusuma"}'::jsonb,
      NOW(),
      NOW()
    )
  ON CONFLICT (id) DO UPDATE SET
    confirmation_token = COALESCE(auth.users.confirmation_token, ''),
    recovery_token = COALESCE(auth.users.recovery_token, ''),
    email_change_token_new = COALESCE(auth.users.email_change_token_new, ''),
    email_change = COALESCE(auth.users.email_change, '');

  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  )
  VALUES
    (
      v_owner_id,
      v_owner_id,
      v_owner_id::text,
      jsonb_build_object('sub', v_owner_id::text, 'email', 'demo.owner@kanso.app'),
      'email',
      NOW(),
      NOW(),
      NOW()
    ),
    (
      v_editor_id,
      v_editor_id,
      v_editor_id::text,
      jsonb_build_object('sub', v_editor_id::text, 'email', 'demo.editor@kanso.app'),
      'email',
      NOW(),
      NOW(),
      NOW()
    )
  ON CONFLICT DO NOTHING;

  -- Workspace (trigger automatically inserts owner into workspace_members)
  INSERT INTO public.workspaces (id, name, slug, owner_id)
  VALUES (v_workspace_id, 'Kanso Product Team', 'kanso-product-team', v_owner_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (v_workspace_id, v_editor_id, 'member')
  ON CONFLICT (workspace_id, user_id) DO NOTHING;

  -- Board (trigger automatically inserts owner into board_members)
  INSERT INTO public.boards (
    id, workspace_id, title, description, background_type, background_value, created_by
  )
  VALUES (
    v_board_id,
    v_workspace_id,
    'Kanso v1.0 Launch',
    'Roadmap pengembangan aplikasi kanban real-time Kanso.',
    'color',
    '#0f172a',
    v_owner_id
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.board_members (board_id, user_id, role)
  VALUES (v_board_id, v_editor_id, 'editor')
  ON CONFLICT (board_id, user_id) DO NOTHING;

  -- Lists (Fractional Indexing positions: a0, a1, a2, a3)
  INSERT INTO public.lists (id, board_id, title, position)
  VALUES
    (v_list_backlog, v_board_id, 'Backlog', 'a0'),
    (v_list_progress, v_board_id, 'In Progress', 'a1'),
    (v_list_review, v_board_id, 'In Review', 'a2'),
    (v_list_done, v_board_id, 'Done', 'a3')
  ON CONFLICT (id) DO NOTHING;

  -- Labels
  INSERT INTO public.labels (id, board_id, name, color)
  VALUES
    (v_label_feat, v_board_id, 'Feature', '#3b82f6'),
    (v_label_bug, v_board_id, 'Bug', '#ef4444'),
    (v_label_ux, v_board_id, 'UI/UX', '#a855f7'),
    (v_label_perf, v_board_id, 'Performance', '#10b981')
  ON CONFLICT (id) DO NOTHING;

  -- Cards
  INSERT INTO public.cards (
    id, list_id, board_id, title, description, position, due_date, is_completed, created_by
  )
  VALUES
    (
      v_card_1,
      v_list_backlog,
      v_board_id,
      'Implementasi fractional indexing untuk drag and drop',
      E'Gunakan algoritma **fractional indexing** agar pemindahan kartu hanya memperbarui 1 baris di PostgreSQL.\n\n- Hindari re-indexing massal\n- Tangani konflik versi dengan optimistic locking',
      'a0',
      NOW() + INTERVAL '5 days',
      FALSE,
      v_owner_id
    ),
    (
      v_card_2,
      v_list_backlog,
      v_board_id,
      'Desain modal detail kartu dengan editor Markdown',
      'Dukung checklist, label warna, penugasan anggota, dan komentar.',
      'a1',
      NOW() + INTERVAL '7 days',
      FALSE,
      v_editor_id
    ),
    (
      v_card_3,
      v_list_progress,
      v_board_id,
      'Sinkronisasi real-time & indikator pengguna online',
      'Subscribe ke Supabase Realtime Postgres Changes dan Presence API per board.',
      'a0',
      NOW() + INTERVAL '2 days',
      FALSE,
      v_owner_id
    ),
    (
      v_card_4,
      v_list_review,
      v_board_id,
      'Audit kebijakan RLS untuk role owner, editor, viewer',
      'Pastikan viewer hanya dapat membaca dan tidak dapat memindahkan atau mengubah kartu.',
      'a0',
      NOW() + INTERVAL '1 day',
      FALSE,
      v_owner_id
    ),
    (
      v_card_5,
      v_list_done,
      v_board_id,
      'Setup Next.js, TypeScript strict, ESLint, Prettier, Vitest',
      'Fondasi proyek dan standar kualitas kode selesai.',
      'a0',
      NOW() - INTERVAL '1 day',
      TRUE,
      v_owner_id
    )
  ON CONFLICT (id) DO NOTHING;

  -- Card Labels
  INSERT INTO public.card_labels (card_id, label_id)
  VALUES
    (v_card_1, v_label_feat),
    (v_card_1, v_label_perf),
    (v_card_2, v_label_ux),
    (v_card_3, v_label_feat),
    (v_card_4, v_label_bug)
  ON CONFLICT (card_id, label_id) DO NOTHING;

  -- Card Assignees
  INSERT INTO public.card_assignees (card_id, user_id)
  VALUES
    (v_card_1, v_owner_id),
    (v_card_2, v_editor_id),
    (v_card_3, v_owner_id),
    (v_card_3, v_editor_id)
  ON CONFLICT (card_id, user_id) DO NOTHING;

  -- Checklist & Items
  INSERT INTO public.checklists (id, card_id, title, position)
  VALUES (v_checklist_1, v_card_1, 'Kriteria Penerimaan', 'a0')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.checklist_items (id, checklist_id, title, is_completed, position)
  VALUES
    ('99999999-9999-4999-8999-999999999901', v_checklist_1, 'Generate key di antara dua posisi', TRUE, 'a0'),
    ('99999999-9999-4999-8999-999999999902', v_checklist_1, 'Unit test edge case posisi berdekatan', FALSE, 'a1'),
    ('99999999-9999-4999-8999-999999999903', v_checklist_1, 'Rollback optimistic update jika versi konflik', FALSE, 'a2')
  ON CONFLICT (id) DO NOTHING;

  -- Comments
  INSERT INTO public.comments (id, card_id, user_id, content)
  VALUES
    (
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      v_card_3,
      v_editor_id,
      'Kita bisa tampilkan avatar pengguna yang sedang online di header board.'
    )
  ON CONFLICT (id) DO NOTHING;

  -- Activity Logs
  INSERT INTO public.activity_logs (id, board_id, card_id, actor_id, action, metadata)
  VALUES
    (
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
      v_board_id,
      NULL,
      v_owner_id,
      'board.created',
      '{"title":"Kanso v1.0 Launch"}'::jsonb
    ),
    (
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2',
      v_board_id,
      v_card_5,
      v_owner_id,
      'card.completed',
      '{"title":"Setup Next.js, TypeScript strict, ESLint, Prettier, Vitest"}'::jsonb
    )
  ON CONFLICT (id) DO NOTHING;
END $$;
