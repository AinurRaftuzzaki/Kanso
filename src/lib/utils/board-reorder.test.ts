import { describe, expect, it } from "vitest";
import type { CardWithRelations, ListWithCards } from "@/lib/queries/board";
import { computeMovedCard, computeMovedList } from "./board-reorder";
import { comparePositions } from "./position";

function makeCard(
  id: string,
  listId: string,
  position: string
): CardWithRelations {
  return {
    id,
    list_id: listId,
    board_id: "b1",
    title: id,
    description: null,
    position,
    due_date: null,
    is_completed: false,
    is_archived: false,
    version: 1,
    created_by: "u1",
    created_at: "",
    updated_at: "",
    labels: [],
    assignees: [],
    checklistSummary: { total: 0, completed: 0 },
    commentCount: 0,
  };
}

function makeLists(): ListWithCards[] {
  return [
    {
      id: "l1",
      board_id: "b1",
      title: "Backlog",
      position: "a0",
      is_archived: false,
      version: 1,
      created_at: "",
      updated_at: "",
      cards: [makeCard("c1", "l1", "a0"), makeCard("c2", "l1", "a1")],
    },
    {
      id: "l2",
      board_id: "b1",
      title: "In Progress",
      position: "a1",
      is_archived: false,
      version: 1,
      created_at: "",
      updated_at: "",
      cards: [makeCard("c3", "l2", "a0")],
    },
    {
      id: "l3",
      board_id: "b1",
      title: "Done",
      position: "a2",
      is_archived: false,
      version: 1,
      created_at: "",
      updated_at: "",
      cards: [],
    },
  ];
}

describe("board-reorder", () => {
  it("reorders lists and computes valid fractional position", () => {
    const lists = makeLists();
    const result = computeMovedList(lists, "l3", "l2");
    expect(result).not.toBeNull();
    expect(result!.nextLists.map((l) => l.id)).toEqual(["l1", "l3", "l2"]);
    expect(comparePositions("a0", result!.position)).toBeLessThan(0);
    expect(comparePositions(result!.position, "a1")).toBeLessThan(0);
    expect(result!.nextLists[1]!.version).toBe(2);
  });

  it("moves a card across lists and updates list_id, position, and version", () => {
    const lists = makeLists();
    const result = computeMovedCard(lists, "c1", "l2", 1);
    expect(result).not.toBeNull();

    const sourceList = result!.nextLists.find((l) => l.id === "l1")!;
    const targetList = result!.nextLists.find((l) => l.id === "l2")!;
    expect(sourceList.cards.map((c) => c.id)).toEqual(["c2"]);
    expect(targetList.cards.map((c) => c.id)).toEqual(["c3", "c1"]);
    expect(targetList.cards[1]!.list_id).toBe("l2");
    expect(targetList.cards[1]!.version).toBe(2);
    expect(comparePositions("a0", result!.position)).toBeLessThan(0);
  });
});
