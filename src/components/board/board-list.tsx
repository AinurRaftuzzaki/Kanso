"use client";

import { useState } from "react";
import { Archive, Plus, X } from "lucide-react";
import { BoardCard } from "@/components/board/board-card";
import type { ListWithCards } from "@/lib/queries/board";

interface BoardListProps {
  list: ListWithCards;
  canEdit: boolean;
  onUpdateListTitle: (listId: string, title: string) => void;
  onArchiveList: (listId: string) => void;
  onCreateCard: (listId: string, title: string) => void;
  onToggleCardComplete: (cardId: string, isCompleted: boolean) => void;
  onUpdateCardTitle: (cardId: string, title: string) => void;
  onArchiveCard: (cardId: string) => void;
}

export function BoardList({
  list,
  canEdit,
  onUpdateListTitle,
  onArchiveList,
  onCreateCard,
  onToggleCardComplete,
  onUpdateCardTitle,
  onArchiveCard,
}: BoardListProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftListTitle, setDraftListTitle] = useState(list.title);

  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");

  function handleSaveListTitle() {
    const trimmed = draftListTitle.trim();
    if (!trimmed || trimmed === list.title) {
      setDraftListTitle(list.title);
      setEditingTitle(false);
      return;
    }
    onUpdateListTitle(list.id, trimmed);
    setEditingTitle(false);
  }

  function handleAddCardSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newCardTitle.trim();
    if (!trimmed) return;
    onCreateCard(list.id, trimmed);
    setNewCardTitle("");
  }

  return (
    <section
      aria-label={list.title}
      className="flex max-h-full w-72 shrink-0 flex-col rounded-2xl border border-black/10 bg-zinc-100/95 shadow-sm backdrop-blur-xs dark:border-white/10 dark:bg-zinc-900/95"
    >
      <header className="flex items-center justify-between gap-2 px-3.5 py-3">
        {editingTitle && canEdit ? (
          <input
            type="text"
            value={draftListTitle}
            onChange={(e) => setDraftListTitle(e.target.value)}
            onBlur={handleSaveListTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSaveListTitle();
              if (e.key === "Escape") {
                setDraftListTitle(list.title);
                setEditingTitle(false);
              }
            }}
            autoFocus
            className="w-full rounded-md border border-zinc-300 bg-white px-2 py-0.5 text-sm font-semibold text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        ) : (
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => {
              if (!canEdit) return;
              setDraftListTitle(list.title);
              setEditingTitle(true);
            }}
            className={`min-w-0 flex-1 truncate text-left text-sm font-semibold text-zinc-900 dark:text-zinc-100 ${
              canEdit ? "cursor-pointer hover:opacity-80" : "cursor-default"
            }`}
          >
            {list.title}
          </button>
        )}

        <div className="flex shrink-0 items-center gap-1">
          <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            {list.cards.length}
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={() => onArchiveList(list.id)}
              className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-200/70 hover:text-red-600 dark:hover:bg-zinc-800 dark:hover:text-red-400"
              title="Arsipkan list"
              aria-label={`Arsipkan list ${list.title}`}
            >
              <Archive className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-2.5 pb-2">
        {list.cards.length === 0 && !addingCard ? (
          <p className="rounded-xl border border-dashed border-zinc-300/80 px-3 py-6 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            Belum ada kartu
          </p>
        ) : (
          list.cards.map((card) => (
            <BoardCard
              key={card.id}
              card={card}
              canEdit={canEdit}
              onToggleComplete={onToggleCardComplete}
              onUpdateTitle={onUpdateCardTitle}
              onArchive={onArchiveCard}
            />
          ))
        )}
      </div>

      {canEdit && (
        <div className="px-2.5 pt-1 pb-2.5">
          {addingCard ? (
            <form onSubmit={handleAddCardSubmit} className="space-y-2">
              <textarea
                rows={2}
                placeholder="Masukkan judul kartu..."
                value={newCardTitle}
                onChange={(e) => setNewCardTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAddCardSubmit(e);
                  }
                  if (e.key === "Escape") {
                    setNewCardTitle("");
                    setAddingCard(false);
                  }
                }}
                autoFocus
                className="w-full resize-none rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Tambah Kartu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewCardTitle("");
                    setAddingCard(false);
                  }}
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                  aria-label="Batal tambah kartu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingCard(true)}
              className="flex w-full items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <Plus className="h-4 w-4" />
              Tambah kartu
            </button>
          )}
        </div>
      )}

      {canEdit && (
        <div className="px-2.5 pt-1 pb-2.5">
          {addingCard ? (
            <form onSubmit={handleAddCardSubmit} className="space-y-2">
              <textarea
                rows={2}
                placeholder="Masukkan judul kartu..."
                value={newCardTitle}
                onChange={(e) => setNewCardTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAddCardSubmit(e);
                  }
                  if (e.key === "Escape") {
                    setNewCardTitle("");
                    setAddingCard(false);
                  }
                }}
                autoFocus
                className="w-full resize-none rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Tambah Kartu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewCardTitle("");
                    setAddingCard(false);
                  }}
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                  aria-label="Batal tambah kartu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingCard(true)}
              className="flex w-full items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <Plus className="h-4 w-4" />
              Tambah kartu
            </button>
          )}
        </div>
      )}
    </section>
  );
}
