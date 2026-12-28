import type { CardWithRelations } from "@/lib/queries/board";

export type DueFilter = "all" | "overdue" | "today" | "upcoming" | "no_due";

export interface CardFilterState {
  query: string;
  labelId: string;
  assigneeId: string;
  dueFilter: DueFilter;
}

export const DEFAULT_CARD_FILTER: CardFilterState = {
  query: "",
  labelId: "all",
  assigneeId: "all",
  dueFilter: "all",
};

export function hasActiveCardFilter(filter: CardFilterState): boolean {
  return (
    filter.query.trim().length > 0 ||
    filter.labelId !== "all" ||
    filter.assigneeId !== "all" ||
    filter.dueFilter !== "all"
  );
}

export function filterCards(
  cards: CardWithRelations[],
  filter: CardFilterState,
  now: Date = new Date()
): CardWithRelations[] {
  const q = filter.query.trim().toLowerCase();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000 - 1;

  return cards.filter((card) => {
    if (q) {
      const titleMatch = card.title.toLowerCase().includes(q);
      const descMatch = (card.description ?? "").toLowerCase().includes(q);
      if (!titleMatch && !descMatch) return false;
    }

    if (filter.labelId !== "all") {
      if (!card.labels.some((l) => l.id === filter.labelId)) return false;
    }

    if (filter.assigneeId === "unassigned") {
      if (card.assignees.length > 0) return false;
    } else if (filter.assigneeId !== "all") {
      if (!card.assignees.some((a) => a.id === filter.assigneeId)) return false;
    }

    if (filter.dueFilter !== "all") {
      if (filter.dueFilter === "no_due") {
        if (card.due_date !== null) return false;
      } else {
        if (!card.due_date) return false;
        const dueMs = new Date(card.due_date).getTime();
        if (filter.dueFilter === "overdue" && dueMs >= now.getTime()) {
          return false;
        }
        if (
          filter.dueFilter === "today" &&
          (dueMs < startOfToday || dueMs > endOfToday)
        ) {
          return false;
        }
        if (filter.dueFilter === "upcoming" && dueMs <= endOfToday) {
          return false;
        }
      }
    }

    return true;
  });
}
