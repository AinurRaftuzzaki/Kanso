import { describe, expect, it } from "vitest";
import type { CardWithRelations } from "@/lib/queries/board";
import {
  DEFAULT_CARD_FILTER,
  filterCards,
  hasActiveCardFilter,
} from "./card-filters";

const NOW = new Date("2026-12-28T12:00:00.000Z");

function makeCard(
  overrides: Partial<CardWithRelations> & { id: string; title: string }
): CardWithRelations {
  return {
    list_id: "l1",
    board_id: "b1",
    description: null,
    position: "a0",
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
    ...overrides,
  };
}

describe("card-filters", () => {
  const sampleCards: CardWithRelations[] = [
    makeCard({
      id: "c1",
      title: "Setup Supabase RLS",
      description: "Audit keamanan tabel",
      due_date: "2026-12-27T10:00:00.000Z", // overdue
      labels: [
        {
          id: "lbl1",
          board_id: "b1",
          name: "Bug",
          color: "#ef4444",
          created_at: "",
        },
      ],
      assignees: [
        {
          id: "u1",
          email: "a@kanso.app",
          full_name: "Raka",
          avatar_url: null,
          created_at: "",
          updated_at: "",
        },
      ],
    }),
    makeCard({
      id: "c2",
      title: "Desain Dark Mode",
      due_date: "2026-12-30T10:00:00.000Z", // upcoming
      labels: [
        {
          id: "lbl2",
          board_id: "b1",
          name: "UI",
          color: "#3b82f6",
          created_at: "",
        },
      ],
    }),
  ];

  it("detects active filters", () => {
    expect(hasActiveCardFilter(DEFAULT_CARD_FILTER)).toBe(false);
    expect(hasActiveCardFilter({ ...DEFAULT_CARD_FILTER, query: "rls" })).toBe(
      true
    );
  });

  it("filters by query, label, assignee, and due date", () => {
    expect(
      filterCards(
        sampleCards,
        { ...DEFAULT_CARD_FILTER, query: "keamanan" },
        NOW
      ).map((c) => c.id)
    ).toEqual(["c1"]);

    expect(
      filterCards(
        sampleCards,
        { ...DEFAULT_CARD_FILTER, labelId: "lbl2" },
        NOW
      ).map((c) => c.id)
    ).toEqual(["c2"]);

    expect(
      filterCards(
        sampleCards,
        { ...DEFAULT_CARD_FILTER, assigneeId: "unassigned" },
        NOW
      ).map((c) => c.id)
    ).toEqual(["c2"]);

    expect(
      filterCards(
        sampleCards,
        { ...DEFAULT_CARD_FILTER, dueFilter: "overdue" },
        NOW
      ).map((c) => c.id)
    ).toEqual(["c1"]);
  });
});
