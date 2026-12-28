"use server";

import { revalidatePath } from "next/cache";
import {
  fetchWorkspacesWithBoards,
  type WorkspaceWithBoards,
} from "@/lib/queries/workspaces";
import { createClient } from "@/lib/supabase/server";
import { createUniqueWorkspaceSlug } from "@/lib/utils/slug";
import {
  archiveBoardSchema,
  createBoardSchema,
  createWorkspaceSchema,
  updateBoardSchema,
  updateWorkspaceSchema,
  type ArchiveBoardInput,
  type CreateBoardInput,
  type CreateWorkspaceInput,
  type UpdateBoardInput,
  type UpdateWorkspaceInput,
} from "@/lib/validations/workspace";

export interface ActionResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
}

export async function getWorkspacesWithBoardsAction(): Promise<
  WorkspaceWithBoards[]
> {
  return fetchWorkspacesWithBoards();
}

export async function createWorkspaceAction(
  input: CreateWorkspaceInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = createWorkspaceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data workspace tidak valid",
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
    .from("workspaces")
    .insert({
      name: parsed.data.name,
      slug: createUniqueWorkspaceSlug(parsed.data.name),
      owner_id: user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: error?.message ?? "Gagal membuat workspace",
    };
  }

  revalidatePath("/dashboard");
  return {
    ok: true,
    message: "Workspace berhasil dibuat.",
    data: { id: data.id },
  };
}

export async function updateWorkspaceAction(
  input: UpdateWorkspaceInput
): Promise<ActionResult> {
  const parsed = updateWorkspaceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data workspace tidak valid",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("workspaces")
    .update({ name: parsed.data.name })
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard");
  return { ok: true, message: "Workspace berhasil diperbarui." };
}

export async function createBoardAction(
  input: CreateBoardInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = createBoardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data board tidak valid",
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
    .from("boards")
    .insert({
      workspace_id: parsed.data.workspaceId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      background_type: parsed.data.backgroundType,
      background_value: parsed.data.backgroundValue,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Gagal membuat board" };
  }

  revalidatePath("/dashboard");
  return {
    ok: true,
    message: "Board berhasil dibuat.",
    data: { id: data.id },
  };
}

export async function updateBoardAction(
  input: UpdateBoardInput
): Promise<ActionResult> {
  const parsed = updateBoardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data board tidak valid",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("boards")
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      background_type: parsed.data.backgroundType,
      background_value: parsed.data.backgroundValue,
    })
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard");
  return { ok: true, message: "Board berhasil diperbarui." };
}

export async function toggleArchiveBoardAction(
  input: ArchiveBoardInput
): Promise<ActionResult> {
  const parsed = archiveBoardSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data board tidak valid",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("boards")
    .update({ is_archived: parsed.data.isArchived })
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard");
  return {
    ok: true,
    message: parsed.data.isArchived
      ? "Board diarsipkan."
      : "Board dipulihkan dari arsip.",
  };
}
