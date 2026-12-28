-- Kanso Row Level Security (RLS) Policies & Realtime Publication

-- ============================================================================
-- 1. SECURITY DEFINER HELPERS (avoids RLS recursion)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_workspace_member(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_owner(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_board_member(p_board_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.board_members bm
    WHERE bm.board_id = p_board_id
      AND bm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_board_role(
  p_board_id UUID,
  p_roles public.board_role[]
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.board_members bm
    WHERE bm.board_id = p_board_id
      AND bm.user_id = auth.uid()
      AND bm.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.get_card_board_id(p_card_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.board_id
  FROM public.cards c
  WHERE c.id = p_card_id;
$$;

CREATE OR REPLACE FUNCTION public.get_checklist_board_id(p_checklist_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.board_id
  FROM public.checklists ch
  JOIN public.cards c ON c.id = ch.card_id
  WHERE ch.id = p_checklist_id;
$$;

-- ============================================================================
-- 2. ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.labels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_labels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. POLICIES: PROFILES
-- ============================================================================
CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================================================
-- 4. POLICIES: WORKSPACES & WORKSPACE MEMBERS
-- ============================================================================
CREATE POLICY "Workspace members can view workspaces"
  ON public.workspaces FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(id));

CREATE POLICY "Authenticated users can create workspaces"
  ON public.workspaces FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Workspace owners can update workspaces"
  ON public.workspaces FOR UPDATE
  TO authenticated
  USING (public.is_workspace_owner(id))
  WITH CHECK (public.is_workspace_owner(id));

CREATE POLICY "Workspace owners can delete workspaces"
  ON public.workspaces FOR DELETE
  TO authenticated
  USING (public.is_workspace_owner(id));

CREATE POLICY "Workspace members can view membership"
  ON public.workspace_members FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace owners can manage members"
  ON public.workspace_members FOR INSERT
  TO authenticated
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY "Workspace owners can update members"
  ON public.workspace_members FOR UPDATE
  TO authenticated
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY "Workspace owners or self can remove member"
  ON public.workspace_members FOR DELETE
  TO authenticated
  USING (
    public.is_workspace_owner(workspace_id)
    OR user_id = auth.uid()
  );

-- ============================================================================
-- 5. POLICIES: BOARDS, BOARD MEMBERS & INVITATIONS
-- ============================================================================
CREATE POLICY "Board members can view boards"
  ON public.boards FOR SELECT
  TO authenticated
  USING (public.is_board_member(id));

CREATE POLICY "Workspace members can create boards"
  ON public.boards FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND public.is_workspace_member(workspace_id)
  );

CREATE POLICY "Board owners and editors can update boards"
  ON public.boards FOR UPDATE
  TO authenticated
  USING (public.has_board_role(id, ARRAY['owner', 'editor']::public.board_role[]))
  WITH CHECK (public.has_board_role(id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners can delete boards"
  ON public.boards FOR DELETE
  TO authenticated
  USING (public.has_board_role(id, ARRAY['owner']::public.board_role[]));

CREATE POLICY "Board members can view board membership"
  ON public.board_members FOR SELECT
  TO authenticated
  USING (public.is_board_member(board_id));

CREATE POLICY "Board owners can add board members"
  ON public.board_members FOR INSERT
  TO authenticated
  WITH CHECK (public.has_board_role(board_id, ARRAY['owner']::public.board_role[]));

CREATE POLICY "Board owners can update board member roles"
  ON public.board_members FOR UPDATE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner']::public.board_role[]))
  WITH CHECK (public.has_board_role(board_id, ARRAY['owner']::public.board_role[]));

CREATE POLICY "Board owners or self can remove board member"
  ON public.board_members FOR DELETE
  TO authenticated
  USING (
    public.has_board_role(board_id, ARRAY['owner']::public.board_role[])
    OR user_id = auth.uid()
  );

CREATE POLICY "Board owners or invitee can view invitations"
  ON public.board_invitations FOR SELECT
  TO authenticated
  USING (
    public.has_board_role(board_id, ARRAY['owner']::public.board_role[])
    OR (
      email IS NOT NULL
      AND LOWER(email) = LOWER((SELECT email FROM public.profiles WHERE id = auth.uid()))
    )
  );

CREATE POLICY "Board owners can create invitations"
  ON public.board_invitations FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = invited_by
    AND public.has_board_role(board_id, ARRAY['owner']::public.board_role[])
  );

CREATE POLICY "Board owners can delete invitations"
  ON public.board_invitations FOR DELETE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner']::public.board_role[]));

-- ============================================================================
-- 6. POLICIES: LISTS & CARDS
-- ============================================================================
CREATE POLICY "Board members can view lists"
  ON public.lists FOR SELECT
  TO authenticated
  USING (public.is_board_member(board_id));

CREATE POLICY "Board owners and editors can insert lists"
  ON public.lists FOR INSERT
  TO authenticated
  WITH CHECK (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can update lists"
  ON public.lists FOR UPDATE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]))
  WITH CHECK (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can delete lists"
  ON public.lists FOR DELETE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board members can view cards"
  ON public.cards FOR SELECT
  TO authenticated
  USING (public.is_board_member(board_id));

CREATE POLICY "Board owners and editors can insert cards"
  ON public.cards FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[])
  );

CREATE POLICY "Board owners and editors can update cards"
  ON public.cards FOR UPDATE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]))
  WITH CHECK (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can delete cards"
  ON public.cards FOR DELETE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

-- ============================================================================
-- 7. POLICIES: LABELS, CARD LABELS & CARD ASSIGNEES
-- ============================================================================
CREATE POLICY "Board members can view labels"
  ON public.labels FOR SELECT
  TO authenticated
  USING (public.is_board_member(board_id));

CREATE POLICY "Board owners and editors can manage labels"
  ON public.labels FOR INSERT
  TO authenticated
  WITH CHECK (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can update labels"
  ON public.labels FOR UPDATE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]))
  WITH CHECK (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can delete labels"
  ON public.labels FOR DELETE
  TO authenticated
  USING (public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board members can view card labels"
  ON public.card_labels FOR SELECT
  TO authenticated
  USING (public.is_board_member(public.get_card_board_id(card_id)));

CREATE POLICY "Board owners and editors can attach card labels"
  ON public.card_labels FOR INSERT
  TO authenticated
  WITH CHECK (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can detach card labels"
  ON public.card_labels FOR DELETE
  TO authenticated
  USING (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board members can view card assignees"
  ON public.card_assignees FOR SELECT
  TO authenticated
  USING (public.is_board_member(public.get_card_board_id(card_id)));

CREATE POLICY "Board owners and editors can assign cards"
  ON public.card_assignees FOR INSERT
  TO authenticated
  WITH CHECK (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can unassign cards"
  ON public.card_assignees FOR DELETE
  TO authenticated
  USING (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]));

-- ============================================================================
-- 8. POLICIES: CHECKLISTS, CHECKLIST ITEMS & COMMENTS
-- ============================================================================
CREATE POLICY "Board members can view checklists"
  ON public.checklists FOR SELECT
  TO authenticated
  USING (public.is_board_member(public.get_card_board_id(card_id)));

CREATE POLICY "Board owners and editors can insert checklists"
  ON public.checklists FOR INSERT
  TO authenticated
  WITH CHECK (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can update checklists"
  ON public.checklists FOR UPDATE
  TO authenticated
  USING (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]))
  WITH CHECK (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can delete checklists"
  ON public.checklists FOR DELETE
  TO authenticated
  USING (public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board members can view checklist items"
  ON public.checklist_items FOR SELECT
  TO authenticated
  USING (public.is_board_member(public.get_checklist_board_id(checklist_id)));

CREATE POLICY "Board owners and editors can insert checklist items"
  ON public.checklist_items FOR INSERT
  TO authenticated
  WITH CHECK (public.has_board_role(public.get_checklist_board_id(checklist_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can update checklist items"
  ON public.checklist_items FOR UPDATE
  TO authenticated
  USING (public.has_board_role(public.get_checklist_board_id(checklist_id), ARRAY['owner', 'editor']::public.board_role[]))
  WITH CHECK (public.has_board_role(public.get_checklist_board_id(checklist_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board owners and editors can delete checklist items"
  ON public.checklist_items FOR DELETE
  TO authenticated
  USING (public.has_board_role(public.get_checklist_board_id(checklist_id), ARRAY['owner', 'editor']::public.board_role[]));

CREATE POLICY "Board members can view comments"
  ON public.comments FOR SELECT
  TO authenticated
  USING (public.is_board_member(public.get_card_board_id(card_id)));

CREATE POLICY "Board owners and editors can post comments"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[])
  );

CREATE POLICY "Comment authors can update their comments"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[])
  )
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner', 'editor']::public.board_role[])
  );

CREATE POLICY "Comment authors or board owners can delete comments"
  ON public.comments FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.has_board_role(public.get_card_board_id(card_id), ARRAY['owner']::public.board_role[])
  );

-- ============================================================================
-- 9. POLICIES: ACTIVITY LOGS (append-only)
-- ============================================================================
CREATE POLICY "Board members can view activity logs"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (public.is_board_member(board_id));

CREATE POLICY "Board owners and editors can append activity logs"
  ON public.activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = actor_id
    AND public.has_board_role(board_id, ARRAY['owner', 'editor']::public.board_role[])
  );

-- ============================================================================
-- 10. REALTIME PUBLICATION
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.boards,
  public.board_members,
  public.lists,
  public.cards,
  public.labels,
  public.card_labels,
  public.card_assignees,
  public.checklists,
  public.checklist_items,
  public.comments,
  public.activity_logs;
