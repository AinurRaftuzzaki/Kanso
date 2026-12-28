-- RPC function to securely accept a board invitation via token
CREATE OR REPLACE FUNCTION public.accept_board_invitation(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_user_email TEXT;
  v_invite public.board_invitations%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT email INTO v_user_email
  FROM public.profiles
  WHERE id = v_user_id;

  SELECT * INTO v_invite
  FROM public.board_invitations
  WHERE token = p_token
    AND accepted_at IS NULL
    AND expires_at > NOW()
  LIMIT 1;

  IF v_invite.id IS NULL THEN
    RAISE EXCEPTION 'Undangan tidak valid atau sudah kedaluwarsa';
  END IF;

  IF v_invite.email IS NOT NULL AND LOWER(v_invite.email) <> LOWER(COALESCE(v_user_email, '')) THEN
    RAISE EXCEPTION 'Undangan ini ditujukan untuk alamat email lain';
  END IF;

  INSERT INTO public.board_members (board_id, user_id, role)
  VALUES (v_invite.board_id, v_user_id, v_invite.role)
  ON CONFLICT (board_id, user_id) DO NOTHING;

  -- Mark single-use email invitations as accepted
  IF v_invite.email IS NOT NULL THEN
    UPDATE public.board_invitations
    SET accepted_at = NOW()
    WHERE id = v_invite.id;
  END IF;

  INSERT INTO public.activity_logs (board_id, actor_id, action, metadata)
  VALUES (
    v_invite.board_id,
    v_user_id,
    'member.joined',
    jsonb_build_object('role', v_invite.role)
  );

  RETURN v_invite.board_id;
END;
$$;
