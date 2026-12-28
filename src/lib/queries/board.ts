import { createClient } from "@/lib/supabase/server";
import { comparePositions } from "@/lib/utils/position";
import type {
  Board,
  BoardList,
  BoardRole,
  Card,
  Label,
  Profile,
} from "@/types/database";

export interface CardWithRelations extends Card {
  labels: Label[];
  assignees: Profile[];
  checklistSummary: {
    total: number;
    completed: number;
  };
  commentCount: number;
}

export interface ListWithCards extends BoardList {
  cards: CardWithRelations[];
}

export interface BoardMemberWithProfile {
  user_id: string;
  role: BoardRole;
  profile: Profile;
}

export interface ChecklistWithItems {
  id: string;
  card_id: string;
  title: string;
  position: string;
  created_at: string;
  items: Array<{
    id: string;
    checklist_id: string;
    title: string;
    is_completed: boolean;
    position: string;
  }>;
}

export interface CommentWithAuthor {
  id: string;
  card_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author: Profile | null;
}

export interface ActivityLogWithActor {
  id: string;
  board_id: string;
  card_id: string | null;
  actor_id: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
  actor: Profile | null;
}

export interface CardExtrasData {
  checklists: ChecklistWithItems[];
  comments: CommentWithAuthor[];
  activities: ActivityLogWithActor[];
}

export interface BoardDetailData {
  board: Board;
  currentUserId: string;
  currentUserRole: BoardRole;
  lists: ListWithCards[];
  labels: Label[];
  members: BoardMemberWithProfile[];
}

export async function fetchBoardDetail(
  boardId: string
): Promise<BoardDetailData | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: board, error: boardError } = await supabase
    .from("boards")
    .select("*")
    .eq("id", boardId)
    .maybeSingle();

  if (boardError || !board) {
    return null;
  }

  const [
    { data: membersRaw },
    { data: listsRaw },
    { data: cardsRaw },
    { data: labelsRaw },
  ] = await Promise.all([
    supabase
      .from("board_members")
      .select("user_id, role, profiles(*)")
      .eq("board_id", boardId),
    supabase
      .from("lists")
      .select("*")
      .eq("board_id", boardId)
      .eq("is_archived", false),
    supabase
      .from("cards")
      .select(
        `
        *,
        card_labels(label_id),
        card_assignees(user_id),
        checklists(id, checklist_items(id, is_completed)),
        comments(id)
      `
      )
      .eq("board_id", boardId)
      .eq("is_archived", false),
    supabase.from("labels").select("*").eq("board_id", boardId).order("name"),
  ]);

  const members: BoardMemberWithProfile[] = [];
  const profileById = new Map<string, Profile>();

  for (const row of membersRaw ?? []) {
    const profile = row.profiles as unknown as Profile | null;
    if (!profile) continue;
    profileById.set(row.user_id, profile);
    members.push({
      user_id: row.user_id,
      role: row.role as BoardRole,
      profile,
    });
  }

  const currentMember = members.find((m) => m.user_id === user.id);
  if (!currentMember) {
    return null;
  }

  const labels = (labelsRaw ?? []) as Label[];
  const labelById = new Map<string, Label>(labels.map((l) => [l.id, l]));

  const cardsByList = new Map<string, CardWithRelations[]>();

  for (const rawCard of cardsRaw ?? []) {
    const cardLabels = (
      (rawCard.card_labels as Array<{ label_id: string }> | null) ?? []
    )
      .map((cl) => labelById.get(cl.label_id))
      .filter((l): l is Label => Boolean(l));

    const assignees = (
      (rawCard.card_assignees as Array<{ user_id: string }> | null) ?? []
    )
      .map((ca) => profileById.get(ca.user_id))
      .filter((p): p is Profile => Boolean(p));

    const checklists =
      (rawCard.checklists as Array<{
        id: string;
        checklist_items: Array<{ id: string; is_completed: boolean }> | null;
      }> | null) ?? [];

    let totalItems = 0;
    let completedItems = 0;
    for (const checklist of checklists) {
      for (const item of checklist.checklist_items ?? []) {
        totalItems += 1;
        if (item.is_completed) completedItems += 1;
      }
    }

    const commentCount =
      (rawCard.comments as Array<{ id: string }> | null)?.length ?? 0;

    const card: CardWithRelations = {
      id: rawCard.id,
      list_id: rawCard.list_id,
      board_id: rawCard.board_id,
      title: rawCard.title,
      description: rawCard.description,
      position: rawCard.position,
      due_date: rawCard.due_date,
      is_completed: rawCard.is_completed,
      is_archived: rawCard.is_archived,
      version: rawCard.version,
      created_by: rawCard.created_by,
      created_at: rawCard.created_at,
      updated_at: rawCard.updated_at,
      labels: cardLabels,
      assignees,
      checklistSummary: { total: totalItems, completed: completedItems },
      commentCount,
    };

    const existing = cardsByList.get(card.list_id) ?? [];
    existing.push(card);
    cardsByList.set(card.list_id, existing);
  }

  const lists: ListWithCards[] = ((listsRaw ?? []) as BoardList[])
    .sort((a, b) => comparePositions(a.position, b.position))
    .map((list) => ({
      ...list,
      cards: (cardsByList.get(list.id) ?? []).sort((a, b) =>
        comparePositions(a.position, b.position)
      ),
    }));

  return {
    board: board as Board,
    currentUserId: user.id,
    currentUserRole: currentMember.role,
    lists,
    labels,
    members,
  };
}

export async function fetchCardExtras(cardId: string): Promise<CardExtrasData> {
  const supabase = await createClient();

  const [
    { data: checklistsRaw },
    { data: commentsRaw },
    { data: activitiesRaw },
  ] = await Promise.all([
    supabase
      .from("checklists")
      .select("*, checklist_items(*)")
      .eq("card_id", cardId),
    supabase
      .from("comments")
      .select("*, profiles(*)")
      .eq("card_id", cardId)
      .order("created_at", { ascending: true }),
    supabase
      .from("activity_logs")
      .select("*, profiles(*)")
      .eq("card_id", cardId)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const checklists: ChecklistWithItems[] = (checklistsRaw ?? [])
    .map((cl) => ({
      id: cl.id as string,
      card_id: cl.card_id as string,
      title: cl.title as string,
      position: cl.position as string,
      created_at: cl.created_at as string,
      items: (
        (cl.checklist_items as Array<{
          id: string;
          checklist_id: string;
          title: string;
          is_completed: boolean;
          position: string;
        }> | null) ?? []
      ).sort((a, b) => comparePositions(a.position, b.position)),
    }))
    .sort((a, b) => comparePositions(a.position, b.position));

  const comments: CommentWithAuthor[] = (commentsRaw ?? []).map((cm) => ({
    id: cm.id as string,
    card_id: cm.card_id as string,
    user_id: cm.user_id as string,
    content: cm.content as string,
    created_at: cm.created_at as string,
    updated_at: cm.updated_at as string,
    author: (cm.profiles as unknown as Profile | null) ?? null,
  }));

  const activities: ActivityLogWithActor[] = (activitiesRaw ?? []).map(
    (act) => ({
      id: act.id as string,
      board_id: act.board_id as string,
      card_id: (act.card_id as string | null) ?? null,
      actor_id: act.actor_id as string,
      action: act.action as string,
      metadata: (act.metadata as Record<string, unknown>) ?? {},
      created_at: act.created_at as string,
      actor: (act.profiles as unknown as Profile | null) ?? null,
    })
  );

  return { checklists, comments, activities };
}

export async function fetchBoardActivityLogs(
  boardId: string
): Promise<ActivityLogWithActor[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("activity_logs")
    .select("*, profiles(*)")
    .eq("board_id", boardId)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((act) => ({
    id: act.id as string,
    board_id: act.board_id as string,
    card_id: (act.card_id as string | null) ?? null,
    actor_id: act.actor_id as string,
    action: act.action as string,
    metadata: (act.metadata as Record<string, unknown>) ?? {},
    created_at: act.created_at as string,
    actor: (act.profiles as unknown as Profile | null) ?? null,
  }));
}
