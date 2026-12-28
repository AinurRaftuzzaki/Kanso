import { z } from "zod";

export const createListSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  title: z
    .string()
    .trim()
    .min(1, "Judul list wajib diisi")
    .max(120, "Judul list maksimal 120 karakter"),
  position: z.string().min(1, "Posisi list wajib diisi"),
});

export type CreateListInput = z.infer<typeof createListSchema>;

export const updateListTitleSchema = z.object({
  id: z.string().uuid("ID list tidak valid"),
  boardId: z.string().uuid("ID board tidak valid"),
  title: z
    .string()
    .trim()
    .min(1, "Judul list wajib diisi")
    .max(120, "Judul list maksimal 120 karakter"),
});

export type UpdateListTitleInput = z.infer<typeof updateListTitleSchema>;

export const archiveListSchema = z.object({
  id: z.string().uuid("ID list tidak valid"),
  boardId: z.string().uuid("ID board tidak valid"),
  isArchived: z.boolean(),
});

export type ArchiveListInput = z.infer<typeof archiveListSchema>;

export const createCardSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  listId: z.string().uuid("ID list tidak valid"),
  title: z
    .string()
    .trim()
    .min(1, "Judul kartu wajib diisi")
    .max(240, "Judul kartu maksimal 240 karakter"),
  position: z.string().min(1, "Posisi kartu wajib diisi"),
});

export type CreateCardInput = z.infer<typeof createCardSchema>;

export const updateCardQuickSchema = z.object({
  id: z.string().uuid("ID kartu tidak valid"),
  boardId: z.string().uuid("ID board tidak valid"),
  title: z
    .string()
    .trim()
    .min(1, "Judul kartu wajib diisi")
    .max(240, "Judul kartu maksimal 240 karakter")
    .optional(),
  isCompleted: z.boolean().optional(),
});

export type UpdateCardQuickInput = z.infer<typeof updateCardQuickSchema>;

export const archiveCardSchema = z.object({
  id: z.string().uuid("ID kartu tidak valid"),
  boardId: z.string().uuid("ID board tidak valid"),
  isArchived: z.boolean(),
});

export type ArchiveCardInput = z.infer<typeof archiveCardSchema>;

export const moveListSchema = z.object({
  id: z.string().uuid("ID list tidak valid"),
  boardId: z.string().uuid("ID board tidak valid"),
  position: z.string().min(1, "Posisi list wajib diisi"),
  expectedVersion: z.number().int().positive(),
});

export type MoveListInput = z.infer<typeof moveListSchema>;

export const moveCardSchema = z.object({
  id: z.string().uuid("ID kartu tidak valid"),
  boardId: z.string().uuid("ID board tidak valid"),
  listId: z.string().uuid("ID list tujuan tidak valid"),
  position: z.string().min(1, "Posisi kartu wajib diisi"),
  expectedVersion: z.number().int().positive(),
});

export type MoveCardInput = z.infer<typeof moveCardSchema>;
