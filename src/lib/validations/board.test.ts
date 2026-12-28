import { describe, expect, it } from "vitest";
import {
  createCardSchema,
  createChecklistItemSchema,
  createChecklistSchema,
  createCommentSchema,
  createLabelSchema,
  createListSchema,
  toggleCardAssigneeSchema,
  updateCardDetailsSchema,
  updateCardQuickSchema,
  updateListTitleSchema,
} from "./board";

const VALID_UUID = "44444444-4444-4444-8444-444444444444";

describe("board list and card validation schemas", () => {
  it("validates list creation and title updates", () => {
    expect(
      createListSchema.safeParse({
        boardId: VALID_UUID,
        title: "To Do",
        position: "a0",
      }).success
    ).toBe(true);

    expect(
      updateListTitleSchema.safeParse({
        id: VALID_UUID,
        boardId: VALID_UUID,
        title: "   ",
      }).success
    ).toBe(false);
  });

  it("validates card creation and quick updates", () => {
    expect(
      createCardSchema.safeParse({
        boardId: VALID_UUID,
        listId: VALID_UUID,
        title: "Setup fractional indexing",
        position: "a0",
      }).success
    ).toBe(true);

    expect(
      updateCardQuickSchema.safeParse({
        id: VALID_UUID,
        boardId: VALID_UUID,
        isCompleted: true,
      }).success
    ).toBe(true);
  });

  it("validates card details and label creation", () => {
    expect(
      updateCardDetailsSchema.safeParse({
        id: VALID_UUID,
        boardId: VALID_UUID,
        title: "Detail Kartu",
        description: "## Checklist\n- Item 1",
        dueDate: "2026-12-31T10:00:00.000Z",
        isCompleted: false,
      }).success
    ).toBe(true);

    expect(
      createLabelSchema.safeParse({
        boardId: VALID_UUID,
        name: "Urgent",
        color: "#ef4444",
      }).success
    ).toBe(true);

    expect(
      createLabelSchema.safeParse({
        boardId: VALID_UUID,
        name: "Urgent",
        color: "red",
      }).success
    ).toBe(false);
  });

  it("validates checklists, assignees, and comments", () => {
    expect(
      toggleCardAssigneeSchema.safeParse({
        boardId: VALID_UUID,
        cardId: VALID_UUID,
        userId: VALID_UUID,
        assigned: true,
      }).success
    ).toBe(true);

    expect(
      createChecklistSchema.safeParse({
        boardId: VALID_UUID,
        cardId: VALID_UUID,
        title: "QA Checklist",
        position: "a0",
      }).success
    ).toBe(true);

    expect(
      createChecklistItemSchema.safeParse({
        boardId: VALID_UUID,
        checklistId: VALID_UUID,
        title: "Cek RLS",
        position: "a0",
      }).success
    ).toBe(true);

    expect(
      createCommentSchema.safeParse({
        boardId: VALID_UUID,
        cardId: VALID_UUID,
        content: "Sudah dicek dan aman.",
      }).success
    ).toBe(true);
  });
});
