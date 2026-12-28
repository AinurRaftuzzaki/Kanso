"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  createInvitationSchema,
  removeMemberSchema,
  revokeInvitationSchema,
  updateMemberRoleSchema,
  type CreateInvitationInput,
  type RemoveMemberInput,
  type RevokeInvitationInput,
  type UpdateMemberRoleInput,
} from "@/lib/validations/members";
import type { BoardInvitation } from "@/types/database";

export interface MemberActionResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
}

export async function getBoardInvitationsAction(
  boardId: string
): Promise<BoardInvitation[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("board_invitations")
    .select("*")
    .eq("board_id", boardId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false });

  return (data ?? []) as BoardInvitation[];
}

export async function createInvitationAction(
  input: CreateInvitationInput
): Promise<MemberActionResult<BoardInvitation>> {
  const parsed = createInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data undangan tidak valid",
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
    .from("board_invitations")
    .insert({
      board_id: parsed.data.boardId,
      invited_by: user.id,
      email: parsed.data.email || null,
      role: parsed.data.role,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal membuat undangan" };
  }

  await supabase.from("activity_logs").insert({
    board_id: parsed.data.boardId,
    actor_id: user.id,
    action: "member.invited",
    metadata: {
      email: parsed.data.email || "link",
      role: parsed.data.role,
    },
  });

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return {
    ok: true,
    message: parsed.data.email
      ? `Undangan untuk ${parsed.data.email} dibuat.`
      : "Link undangan berhasil dibuat.",
    data: data as BoardInvitation,
  };
}

export async function revokeInvitationAction(
  input: RevokeInvitationInput
): Promise<MemberActionResult> {
  const parsed = revokeInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "ID undangan tidak valid" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("board_invitations")
    .delete()
    .eq("id", parsed.data.id)
    .eq("board_id", parsed.data.boardId);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Undangan dicabut." };
}

export async function updateMemberRoleAction(
  input: UpdateMemberRoleInput
): Promise<MemberActionResult> {
  const parsed = updateMemberRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Data peran anggota tidak valid" };
  }

  const supabase = await createClient();

  if (parsed.data.role !== "owner") {
    const { count } = await supabase
      .from("board_members")
      .select("user_id", { count: "exact", head: true })
      .eq("board_id", parsed.data.boardId)
      .eq("role", "owner");

    const { data: target } = await supabase
      .from("board_members")
      .select("role")
      .eq("board_id", parsed.data.boardId)
      .eq("user_id", parsed.data.userId)
      .maybeSingle();

    if (target?.role === "owner" && (count ?? 0) <= 1) {
      return {
        ok: false,
        message: "Board harus memiliki minimal satu Owner.",
      };
    }
  }

  const { error } = await supabase
    .from("board_members")
    .update({ role: parsed.data.role })
    .eq("board_id", parsed.data.boardId)
    .eq("user_id", parsed.data.userId);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Peran anggota diperbarui." };
}

export async function removeMemberAction(
  input: RemoveMemberInput
): Promise<MemberActionResult> {
  const parsed = removeMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Data anggota tidak valid" };
  }

  const supabase = await createClient();

  const { data: target } = await supabase
    .from("board_members")
    .select("role")
    .eq("board_id", parsed.data.boardId)
    .eq("user_id", parsed.data.userId)
    .maybeSingle();

  if (target?.role === "owner") {
    const { count } = await supabase
      .from("board_members")
      .select("user_id", { count: "exact", head: true })
      .eq("board_id", parsed.data.boardId)
      .eq("role", "owner");

    if ((count ?? 0) <= 1) {
      return {
        ok: false,
        message: "Tidak dapat menghapus satu-satunya Owner board.",
      };
    }
  }

  const { error } = await supabase
    .from("board_members")
    .delete()
    .eq("board_id", parsed.data.boardId)
    .eq("user_id", parsed.data.userId);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/boards/${parsed.data.boardId}`);
  return { ok: true, message: "Anggota dihapus dari board." };
}
