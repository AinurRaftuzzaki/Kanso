"use server";

import { revalidatePath } from "next/cache";
import {
  fetchBoardActivityLogs,
  fetchBoardDetail,
  fetchCardExtras,
  type ActivityLogWithActor,
  type BoardDetailData,
  type CardExtrasData,
} from "@/lib/queries/board";
import { createClient } from "@/lib/supabase/server";
import {
  archiveCardSchema,
  archiveListSchema,
  createCardSchema,
  createChecklistItemSchema,
  createChecklistSchema,
  createCommentSchema,
  createLabelSchema,
  createListSchema,
  deleteChecklistItemSchema,
  deleteChecklistSchema,
  deleteCommentSchema,
  moveCardSchema,
  moveListSchema,
  toggleCardAssigneeSchema,
  toggleCardLabelSchema,
  toggleChecklistItemSchema,
  updateCardDetailsSchema,
  updateCardQuickSchema,
  updateListTitleSchema,
  type ArchiveCardInput,
  type ArchiveListInput,
  type CreateCardInput,
  type CreateChecklistInput,
  type CreateChecklistItemInput,
  type CreateCommentInput,
  type CreateLabelInput,
  type CreateListInput,
  type DeleteChecklistInput,
  type DeleteChecklistItemInput,
  type DeleteCommentInput,
  type MoveCardInput,
  type MoveListInput,
  type ToggleCardAssigneeInput,
  type ToggleCardLabelInput,
  type ToggleChecklistItemInput,
  type UpdateCardDetailsInput,
  type UpdateCardQuickInput,
  type UpdateListTitleInput,
} from "@/lib/validations/board";
import type { Label } from "@/types/database";

export interface BoardActionResult<T = undefined> {
  ok: boolean;
  message: string;
  conflict?: boolean;
  data?: T;
}

export async function getBoardDetailAction(
  boardId: string
): Promise<BoardDetailData | null> {
  return fetchBoardDetail(boardId);
}

export async function createListAction(
  input: CreateListInput
): Promise<BoardActionResult<{ id: string }>> {
  const parsed = createListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data list tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { data, error } = await supabase
    .from("lists")
    .insert({
      board_id: parsed.data.boardId,
      title: parsed.data.title,
      position: parsed.data.position,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal membuat list" };
  }

  await supabase.from("activity_logs").insert({
    board_id: parsed.data.boardId,
    actor_id: user.id,
    action: "list.created",
    metadata: { title: parsed.data.title },
  });

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "List dibuat.", data: { id: data.id } };
}

export async function updateListTitleAction(
  input: UpdateListTitleInput
): Promise<BoardActionResult> {
  const parsed = updateListTitleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Judul list tidak valid",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("lists")
    .update({ title: parsed.data.title })
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Judul list diperbarui." };
}

export async function archiveListAction(
  input: ArchiveListInput
): Promise<BoardActionResult> {
  const parsed = archiveListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data list tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("lists")
    .update({ is_archived: parsed.data.isArchived })
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId);

  if (error) {
    return { ok: false, message: error.message };
  }

  if (user) {
    await supabase.from("activity_logs").insert({
      board_id: parsed.data.boardId,
      actor_id: user.id,
      action: parsed.data.isArchived ? "list.archived" : "list.restored",
      metadata: { listId: parsed.data.id },
    });
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "List diarsipkan." };
}

export async function createCardAction(
  input: CreateCardInput
): Promise<BoardActionResult<{ id: string }>> {
  const parsed = createCardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data kartu tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { data, error } = await supabase
    .from("cards")
    .insert({
      board_id: parsed.data.boardId,
      list_id: parsed.data.listId,
      title: parsed.data.title,
      position: parsed.data.position,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal membuat kartu" };
  }

  await supabase.from("activity_logs").insert({
    board_id: parsed.data.boardId,
    card_id: data.id,
    actor_id: user.id,
    action: "card.created",
    metadata: { title: parsed.data.title },
  });

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Kartu dibuat.", data: { id: data.id } };
}

export async function updateCardQuickAction(
  input: UpdateCardQuickInput
): Promise<BoardActionResult> {
  const parsed = updateCardQuickSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data kartu tidak valid",
    };
  }

  const updatePayload: { title?: string; is_completed?: boolean } = {};
  if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
  if (parsed.data.isCompleted !== undefined) {
    updatePayload.is_completed = parsed.data.isCompleted;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("cards")
    .update(updatePayload)
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Kartu diperbarui." };
}

export async function archiveCardAction(
  input: ArchiveCardInput
): Promise<BoardActionResult> {
  const parsed = archiveCardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data kartu tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("cards")
    .update({ is_archived: parsed.data.isArchived })
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId);

  if (error) {
    return { ok: false, message: error.message };
  }

  if (user) {
    await supabase.from("activity_logs").insert({
      board_id: parsed.data.boardId,
      card_id: parsed.data.id,
      actor_id: user.id,
      action: parsed.data.isArchived ? "card.archived" : "card.restored",
      metadata: {},
    });
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Kartu diarsipkan." };
}

export async function moveListAction(
  input: MoveListInput
): Promise<BoardActionResult<{ version: number }>> {
  const parsed = moveListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Data posisi list tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { data, error } = await supabase
    .from("lists")
    .update({
      position: parsed.data.position,
      version: parsed.data.expectedVersion + 1,
    })
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId)
    .eq("version", parsed.data.expectedVersion)
    .select("id, version")
    .maybeSingle();

  if (error) {
    return { ok: false, message: error.message };
  }

  if (!data) {
    return {
      ok: false,
      conflict: true,
      message:
        "Konflik terdeteksi: list ini baru saja dipindahkan oleh rekan tim. Board disinkronkan ulang.",
    };
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return {
    ok: true,
    message: "Posisi list diperbarui.",
    data: { version: data.version },
  };
}

export async function moveCardAction(
  input: MoveCardInput
): Promise<BoardActionResult<{ version: number }>> {
  const parsed = moveCardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Data posisi kartu tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { data, error } = await supabase
    .from("cards")
    .update({
      list_id: parsed.data.listId,
      position: parsed.data.position,
      version: parsed.data.expectedVersion + 1,
    })
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId)
    .eq("version", parsed.data.expectedVersion)
    .select("id, version")
    .maybeSingle();

  if (error) {
    return { ok: false, message: error.message };
  }

  if (!data) {
    return {
      ok: false,
      conflict: true,
      message:
        "Konflik terdeteksi: kartu ini baru saja dipindahkan oleh rekan tim. Board disinkronkan ulang.",
    };
  }

  await supabase.from("activity_logs").insert({
    board_id: parsed.data.boardId,
    card_id: parsed.data.id,
    actor_id: user.id,
    action: "card.moved",
    metadata: { listId: parsed.data.listId },
  });

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return {
    ok: true,
    message: "Posisi kartu diperbarui.",
    data: { version: data.version },
  };
}

export async function updateCardDetailsAction(
  input: UpdateCardDetailsInput
): Promise<BoardActionResult> {
  const parsed = updateCardDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Data detail kartu tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { error } = await supabase
    .from("cards")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      due_date: parsed.data.dueDate,
      is_completed: parsed.data.isCompleted,
    })
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await supabase.from("activity_logs").insert({
    board_id: parsed.data.boardId,
    card_id: parsed.data.id,
    actor_id: user.id,
    action: "card.updated",
    metadata: { title: parsed.data.title },
  });

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Detail kartu diperbarui." };
}

export async function createLabelAction(
  input: CreateLabelInput
): Promise<BoardActionResult<Label>> {
  const parsed = createLabelSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data label tidak valid",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("labels")
    .insert({
      board_id: parsed.data.boardId,
      name: parsed.data.name,
      color: parsed.data.color,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal membuat label" };
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Label dibuat.", data: data as Label };
}

export async function toggleCardLabelAction(
  input: ToggleCardLabelInput
): Promise<BoardActionResult> {
  const parsed = toggleCardLabelSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Data label kartu tidak valid",
    };
  }

  const supabase = await createClient();
  if (parsed.data.attached) {
    const { error } = await supabase
      .from("card_labels")
      .insert({ card_id: parsed.data.cardId, label_id: parsed.data.labelId });
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase
      .from("card_labels")
      .delete()
      .eq("card_id", parsed.data.cardId)
      .eq("label_id", parsed.data.labelId);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Label kartu diperbarui." };
}

export async function getCardExtrasAction(
  cardId: string
): Promise<CardExtrasData> {
  return fetchCardExtras(cardId);
}

export async function getBoardActivityAction(
  boardId: string
): Promise<ActivityLogWithActor[]> {
  return fetchBoardActivityLogs(boardId);
}

export async function toggleCardAssigneeAction(
  input: ToggleCardAssigneeInput
): Promise<BoardActionResult> {
  const parsed = toggleCardAssigneeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data assignee tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (parsed.data.assigned) {
    const { error } = await supabase.from("card_assignees").insert({
      card_id: parsed.data.cardId,
      user_id: parsed.data.userId,
    });
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase
      .from("card_assignees")
      .delete()
      .eq("card_id", parsed.data.cardId)
      .eq("user_id", parsed.data.userId);
    if (error) return { ok: false, message: error.message };
  }

  if (user) {
    await supabase.from("activity_logs").insert({
      board_id: parsed.data.boardId,
      card_id: parsed.data.cardId,
      actor_id: user.id,
      action: parsed.data.assigned ? "card.assigned" : "card.unassigned",
      metadata: { targetUserId: parsed.data.userId },
    });
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Penugasan diperbarui." };
}

export async function createChecklistAction(
  input: CreateChecklistInput
): Promise<BoardActionResult<{ id: string }>> {
  const parsed = createChecklistSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data checklist tidak valid",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("checklists")
    .insert({
      card_id: parsed.data.cardId,
      title: parsed.data.title,
      position: parsed.data.position,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal membuat checklist" };
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Checklist dibuat.", data: { id: data.id } };
}

export async function deleteChecklistAction(
  input: DeleteChecklistInput
): Promise<BoardActionResult> {
  const parsed = deleteChecklistSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "ID checklist tidak valid" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("checklists")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Checklist dihapus." };
}

export async function createChecklistItemAction(
  input: CreateChecklistItemInput
): Promise<BoardActionResult<{ id: string }>> {
  const parsed = createChecklistItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data item tidak valid",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("checklist_items")
    .insert({
      checklist_id: parsed.data.checklistId,
      title: parsed.data.title,
      position: parsed.data.position,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal membuat item" };
  }

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Item dibuat.", data: { id: data.id } };
}

export async function toggleChecklistItemAction(
  input: ToggleChecklistItemInput
): Promise<BoardActionResult> {
  const parsed = toggleChecklistItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "ID item tidak valid" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("checklist_items")
    .update({ is_completed: parsed.data.isCompleted })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Status item diperbarui." };
}

export async function deleteChecklistItemAction(
  input: DeleteChecklistItemInput
): Promise<BoardActionResult> {
  const parsed = deleteChecklistItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "ID item tidak valid" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("checklist_items")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Item dihapus." };
}

export async function createCommentAction(
  input: CreateCommentInput
): Promise<BoardActionResult<{ id: string }>> {
  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Komentar tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      card_id: parsed.data.cardId,
      user_id: user.id,
      content: parsed.data.content,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal mengirim komentar" };
  }

  await supabase.from("activity_logs").insert({
    board_id: parsed.data.boardId,
    card_id: parsed.data.cardId,
    actor_id: user.id,
    action: "comment.created",
    metadata: {},
  });

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Komentar terkirim.", data: { id: data.id } };
}

export async function deleteCommentAction(
  input: DeleteCommentInput
): Promise<BoardActionResult> {
  const parsed = deleteCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "ID komentar tidak valid" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Komentar dihapus." };
}
