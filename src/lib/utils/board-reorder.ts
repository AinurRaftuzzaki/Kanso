import type { ListWithCards } from "@/lib/queries/board";
import { generateKeyBetween } from "./fractional-index";

export function computeMovedList(
  lists: ListWithCards[],
  activeListId: string,
  overListId: string
): {
  nextLists: ListWithCards[];
  position: string;
  expectedVersion: number;
} | null {
  const oldIndex = lists.findIndex((l) => l.id === activeListId);
  const newIndex = lists.findIndex((l) => l.id === overListId);

  if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
    return null;
  }

  const moving = lists[oldIndex]!;
  const remaining = lists.filter((l) => l.id !== activeListId);
  const prev = remaining[newIndex - 1]?.position ?? null;
  const next = remaining[newIndex]?.position ?? null;
  const position = generateKeyBetween(prev, next);

  const updatedList: ListWithCards = {
    ...moving,
    position,
    version: moving.version + 1,
  };

  const nextLists = [
    ...remaining.slice(0, newIndex),
    updatedList,
    ...remaining.slice(newIndex),
  ];

  return {
    nextLists,
    position,
    expectedVersion: moving.version,
  };
}

export function computeMovedCard(
  lists: ListWithCards[],
  activeCardId: string,
  targetListId: string,
  targetIndex: number
): {
  nextLists: ListWithCards[];
  position: string;
  expectedVersion: number;
} | null {
  let sourceListIndex = -1;
  let sourceCardIndex = -1;

  for (let li = 0; li < lists.length; li += 1) {
    const ci = lists[li]!.cards.findIndex((c) => c.id === activeCardId);
    if (ci !== -1) {
      sourceListIndex = li;
      sourceCardIndex = ci;
      break;
    }
  }

  const targetListIndex = lists.findIndex((l) => l.id === targetListId);
  if (sourceListIndex === -1 || targetListIndex === -1) {
    return null;
  }

  const movingCard = lists[sourceListIndex]!.cards[sourceCardIndex]!;

  // Remove card from source list
  const targetCardsWithoutMoving = lists[targetListIndex]!.cards.filter(
    (c) => c.id !== activeCardId
  );

  const clampedIndex = Math.max(
    0,
    Math.min(targetIndex, targetCardsWithoutMoving.length)
  );

  const prev = targetCardsWithoutMoving[clampedIndex - 1]?.position ?? null;
  const next = targetCardsWithoutMoving[clampedIndex]?.position ?? null;
  const position = generateKeyBetween(prev, next);

  const updatedCard = {
    ...movingCard,
    list_id: targetListId,
    position,
    version: movingCard.version + 1,
  };

  const nextLists = lists.map((list, idx) => {
    if (idx === targetListIndex) {
      const nextCards = [
        ...targetCardsWithoutMoving.slice(0, clampedIndex),
        updatedCard,
        ...targetCardsWithoutMoving.slice(clampedIndex),
      ];
      return { ...list, cards: nextCards };
    }
    if (idx === sourceListIndex) {
      return {
        ...list,
        cards: list.cards.filter((c) => c.id !== activeCardId),
      };
    }
    return list;
  });

  return {
    nextLists,
    position,
    expectedVersion: movingCard.version,
  };
}
