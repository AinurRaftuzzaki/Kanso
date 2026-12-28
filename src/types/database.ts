export const WORKSPACE_ROLES = ["owner", "member"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const BOARD_ROLES = ["owner", "editor", "viewer"] as const;
export type BoardRole = (typeof BOARD_ROLES)[number];

export const BOARD_BACKGROUND_TYPES = ["color", "image"] as const;
export type BoardBackgroundType = (typeof BOARD_BACKGROUND_TYPES)[number];

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  created_at: string;
}

export interface Board {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  background_type: BoardBackgroundType;
  background_value: string;
  is_archived: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface BoardMember {
  board_id: string;
  user_id: string;
  role: BoardRole;
  created_at: string;
}

export interface BoardInvitation {
  id: string;
  board_id: string;
  invited_by: string;
  email: string | null;
  token: string;
  role: Extract<BoardRole, "editor" | "viewer">;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}

export interface BoardList {
  id: string;
  board_id: string;
  title: string;
  position: string;
  is_archived: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface Card {
  id: string;
  list_id: string;
  board_id: string;
  title: string;
  description: string | null;
  position: string;
  due_date: string | null;
  is_completed: boolean;
  is_archived: boolean;
  version: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Label {
  id: string;
  board_id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface CardLabel {
  card_id: string;
  label_id: string;
}

export interface CardAssignee {
  card_id: string;
  user_id: string;
  assigned_at: string;
}

export interface Checklist {
  id: string;
  card_id: string;
  title: string;
  position: string;
  created_at: string;
}

export interface ChecklistItem {
  id: string;
  checklist_id: string;
  title: string;
  is_completed: boolean;
  position: string;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  card_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  board_id: string;
  card_id: string | null;
  actor_id: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
