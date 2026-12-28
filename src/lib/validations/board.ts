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

export const updateCardDetailsSchema = z.object({
  id: z.string().uuid("ID kartu tidak valid"),
  boardId: z.string().uuid("ID board tidak valid"),
  title: z
    .string()
    .trim()
    .min(1, "Judul kartu wajib diisi")
    .max(240, "Judul kartu maksimal 240 karakter"),
  description: z
    .string()
    .max(10000, "Deskripsi maksimal 10.000 karakter")
    .nullable(),
  dueDate: z.string().nullable(),
  isCompleted: z.boolean(),
});

export type UpdateCardDetailsInput = z.infer<typeof updateCardDetailsSchema>;

export const createLabelSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  name: z
    .string()
    .trim()
    .min(1, "Nama label wajib diisi")
    .max(40, "Nama label maksimal 40 karakter"),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Warna label harus berformat hex #RRGGBB"),
});

export type CreateLabelInput = z.infer<typeof createLabelSchema>;

export const toggleCardLabelSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  cardId: z.string().uuid("ID kartu tidak valid"),
  labelId: z.string().uuid("ID label tidak valid"),
  attached: z.boolean(),
});

export type ToggleCardLabelInput = z.infer<typeof toggleCardLabelSchema>;

export const toggleCardAssigneeSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  cardId: z.string().uuid("ID kartu tidak valid"),
  userId: z.string().uuid("ID pengguna tidak valid"),
  assigned: z.boolean(),
});

export type ToggleCardAssigneeInput = z.infer<typeof toggleCardAssigneeSchema>;

export const createChecklistSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  cardId: z.string().uuid("ID kartu tidak valid"),
  title: z
    .string()
    .trim()
    .min(1, "Judul checklist wajib diisi")
    .max(120, "Judul checklist maksimal 120 karakter"),
  position: z.string().min(1),
});

export type CreateChecklistInput = z.infer<typeof createChecklistSchema>;

export const deleteChecklistSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  id: z.string().uuid("ID checklist tidak valid"),
});

export type DeleteChecklistInput = z.infer<typeof deleteChecklistSchema>;

export const createChecklistItemSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  checklistId: z.string().uuid("ID checklist tidak valid"),
  title: z
    .string()
    .trim()
    .min(1, "Judul item wajib diisi")
    .max(240, "Judul item maksimal 240 karakter"),
  position: z.string().min(1),
});

export type CreateChecklistItemInput = z.infer<
  typeof createChecklistItemSchema
>;

export const toggleChecklistItemSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  id: z.string().uuid("ID item tidak valid"),
  isCompleted: z.boolean(),
});

export type ToggleChecklistItemInput = z.infer<
  typeof toggleChecklistItemSchema
>;

export const deleteChecklistItemSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  id: z.string().uuid("ID item tidak valid"),
});

export type DeleteChecklistItemInput = z.infer<
  typeof deleteChecklistItemSchema
>;

export const createCommentSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  cardId: z.string().uuid("ID kartu tidak valid"),
  content: z
    .string()
    .trim()
    .min(1, "Komentar tidak boleh kosong")
    .max(4000, "Komentar maksimal 4000 karakter"),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const deleteCommentSchema = z.object({
  boardId: z.string().uuid("ID board tidak valid"),
  id: z.string().uuid("ID komentar tidak valid"),
});

export type DeleteCommentInput = z.infer<typeof deleteCommentSchema>;
