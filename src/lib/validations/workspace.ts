import { z } from "zod";
import { BOARD_BACKGROUND_TYPES } from "@/types/database";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama workspace minimal 2 karakter")
    .max(80, "Nama workspace maksimal 80 karakter"),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = z.object({
  id: z.string().uuid("ID workspace tidak valid"),
  name: z
    .string()
    .trim()
    .min(2, "Nama workspace minimal 2 karakter")
    .max(80, "Nama workspace maksimal 80 karakter"),
});

export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;

const boardBackgroundFields = {
  backgroundType: z.enum(BOARD_BACKGROUND_TYPES),
  backgroundValue: z.string().trim().min(1, "Latar belakang wajib diisi"),
};

function validateBoardBackground(
  data: { backgroundType: "color" | "image"; backgroundValue: string },
  ctx: z.RefinementCtx
) {
  if (
    data.backgroundType === "color" &&
    !/^#[0-9A-Fa-f]{6}$/.test(data.backgroundValue)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["backgroundValue"],
      message: "Warna latar harus berformat hex (contoh: #0f172a)",
    });
  }

  if (
    data.backgroundType === "image" &&
    !/^https?:\/\/.+/.test(data.backgroundValue)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["backgroundValue"],
      message: "URL gambar latar harus diawali http:// atau https://",
    });
  }
}

export const createBoardSchema = z
  .object({
    workspaceId: z.string().uuid("ID workspace tidak valid"),
    title: z
      .string()
      .trim()
      .min(1, "Judul board wajib diisi")
      .max(120, "Judul board maksimal 120 karakter"),
    description: z.string().trim().max(500, "Deskripsi maksimal 500 karakter"),
    ...boardBackgroundFields,
  })
  .superRefine(validateBoardBackground);

export type CreateBoardInput = z.infer<typeof createBoardSchema>;

export const updateBoardSchema = z
  .object({
    id: z.string().uuid("ID board tidak valid"),
    title: z
      .string()
      .trim()
      .min(1, "Judul board wajib diisi")
      .max(120, "Judul board maksimal 120 karakter"),
    description: z.string().trim().max(500, "Deskripsi maksimal 500 karakter"),
    ...boardBackgroundFields,
  })
  .superRefine(validateBoardBackground);

export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;

export const archiveBoardSchema = z.object({
  id: z.string().uuid("ID board tidak valid"),
  isArchived: z.boolean(),
});

export type ArchiveBoardInput = z.infer<typeof archiveBoardSchema>;
