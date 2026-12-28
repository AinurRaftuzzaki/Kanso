import { describe, expect, it } from "vitest";
import {
  createCardSchema,
  createListSchema,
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
});
