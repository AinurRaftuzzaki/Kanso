import { z } from "zod";
import { BOARD_ROLES } from "@/types/database";

export const createInvitationSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || z.string().email().safeParse(val).success,
      "Format email tidak valid"
    ),
  role: z.enum(["editor", "viewer"]),
});

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;

export const revokeInvitationSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  id: z.string().uuid("ID undangan tidak valid"),
});

export type RevokeInvitationInput = z.infer<typeof revokeInvitationSchema>;

export const updateMemberRoleSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  userId: z.string().uuid("ID pengguna tidak valid"),
  role: z.enum(BOARD_ROLES),
});

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

export const removeMemberSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  userId: z.string().uuid("ID pengguna tidak valid"),
});

export type RemoveMemberInput = z.infer<typeof removeMemberSchema>;
