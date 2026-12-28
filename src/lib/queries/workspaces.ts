import { createClient } from "@/lib/supabase/server";
import type { Board, Workspace, WorkspaceRole } from "@/types/database";

export interface WorkspaceWithBoards extends Workspace {
  role: WorkspaceRole;
  boards: Board[];
}

export async function fetchWorkspacesWithBoards(): Promise<
  WorkspaceWithBoards[]
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data: memberships, error: membershipError } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspaces(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (membershipError || !memberships) {
    return [];
  }

  const { data: boards } = await supabase
    .from("boards")
    .select("*")
    .order("updated_at", { ascending: false });

  const boardsByWorkspace = new Map<string, Board[]>();
  for (const board of (boards ?? []) as Board[]) {
    const list = boardsByWorkspace.get(board.workspace_id) ?? [];
    list.push(board);
    boardsByWorkspace.set(board.workspace_id, list);
  }

  const result: WorkspaceWithBoards[] = [];
  for (const item of memberships) {
    const workspace = item.workspaces as unknown as Workspace | null;
    if (!workspace) continue;
    result.push({
      ...workspace,
      role: item.role as WorkspaceRole,
      boards: boardsByWorkspace.get(workspace.id) ?? [],
    });
  }

  return result;
}
