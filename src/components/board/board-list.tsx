"use client";

import { BoardCard } from "@/components/board/board-card";
import type { ListWithCards } from "@/lib/queries/board";

interface BoardListProps {
  list: ListWithCards;
}

export function BoardList({ list }: BoardListProps) {
  return (
    <section
      aria-label={list.title}
      className="flex max-h-full w-72 shrink-0 flex-col rounded-2xl border border-black/10 bg-zinc-100/95 shadow-sm backdrop-blur-xs dark:border-white/10 dark:bg-zinc-900/95"
    >
      <header className="flex items-center justify-between px-3.5 py-3">
        <h2 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {list.title}
        </h2>
        <span className="ml-2 rounded-full bg-zinc-200/80 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
          {list.cards.length}
        </span>
      </header>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-2.5 pb-3">
        {list.cards.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300/80 px-3 py-6 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            Belum ada kartu
          </p>
        ) : (
          list.cards.map((card) => <BoardCard key={card.id} card={card} />)
        )}
      </div>
    </section>
  );
}
