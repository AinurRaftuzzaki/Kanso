"use client";

import { useState } from "react";
import { CheckSquare, Plus, Trash2, X } from "lucide-react";
import type { ChecklistWithItems } from "@/lib/queries/board";
import { generateKeyBetween } from "@/lib/utils/fractional-index";

interface CardChecklistSectionProps {
  checklists: ChecklistWithItems[];
  canEdit: boolean;
  onCreateChecklist: (title: string, position: string) => void;
  onDeleteChecklist: (checklistId: string) => void;
  onCreateItem: (checklistId: string, title: string, position: string) => void;
  onToggleItem: (itemId: string, isCompleted: boolean) => void;
  onDeleteItem: (itemId: string) => void;
}

export function CardChecklistSection({
  checklists,
  canEdit,
  onCreateChecklist,
  onDeleteChecklist,
  onCreateItem,
  onToggleItem,
  onDeleteItem,
}: CardChecklistSectionProps) {
  const [addingChecklist, setAddingChecklist] = useState(false);
  const [newChecklistTitle, setNewChecklistTitle] = useState("");
  const [addingItemFor, setAddingItemFor] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState("");

  function handleAddChecklist(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newChecklistTitle.trim();
    if (!trimmed) return;
    const last = checklists[checklists.length - 1];
    onCreateChecklist(
      trimmed,
      generateKeyBetween(last?.position ?? null, null)
    );
    setNewChecklistTitle("");
    setAddingChecklist(false);
  }

  function handleAddItem(e: React.FormEvent, checklist: ChecklistWithItems) {
    e.preventDefault();
    const trimmed = newItemTitle.trim();
    if (!trimmed) return;
    const last = checklist.items[checklist.items.length - 1];
    onCreateItem(
      checklist.id,
      trimmed,
      generateKeyBetween(last?.position ?? null, null)
    );
    setNewItemTitle("");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
          <CheckSquare className="h-3.5 w-3.5" />
          Checklist
        </span>
        {canEdit && !addingChecklist && (
          <button
            type="button"
            onClick={() => setAddingChecklist(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Checklist
          </button>
        )}
      </div>

      {addingChecklist && canEdit && (
        <form
          onSubmit={handleAddChecklist}
          className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <input
            type="text"
            placeholder="Judul checklist..."
            value={newChecklistTitle}
            onChange={(e) => setNewChecklistTitle(e.target.value)}
            autoFocus
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Buat
          </button>
          <button
            type="button"
            onClick={() => setAddingChecklist(false)}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
            aria-label="Batal tambah checklist"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      )}

      {checklists.map((checklist) => {
        const total = checklist.items.length;
        const completed = checklist.items.filter((i) => i.is_completed).length;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

        return (
          <div
            key={checklist.id}
            className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {checklist.title}
              </h4>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {pct}%
                </span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeleteChecklist(checklist.id)}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-red-600 dark:hover:bg-zinc-800 dark:hover:text-red-400"
                    title="Hapus checklist"
                    aria-label={`Hapus checklist ${checklist.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className={`h-full transition-all ${
                  pct === 100
                    ? "bg-emerald-500"
                    : "bg-zinc-900 dark:bg-zinc-100"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="space-y-1.5">
              {checklist.items.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-center justify-between gap-2 rounded-lg px-1.5 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={item.is_completed}
                      onChange={() => onToggleItem(item.id, !item.is_completed)}
                      className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 dark:border-zinc-700"
                    />
                    <span
                      className={`truncate text-xs ${
                        item.is_completed
                          ? "text-zinc-400 line-through"
                          : "text-zinc-800 dark:text-zinc-200"
                      }`}
                    >
                      {item.title}
                    </span>
                  </label>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="rounded p-1 text-zinc-400 opacity-0 transition group-hover:opacity-100 hover:text-red-600 dark:hover:text-red-400"
                      aria-label={`Hapus item ${item.title}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canEdit &&
              (addingItemFor === checklist.id ? (
                <form
                  onSubmit={(e) => handleAddItem(e, checklist)}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    placeholder="Tambah item..."
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    autoFocus
                    className="flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    Tambah
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingItemFor(null);
                      setNewItemTitle("");
                    }}
                    className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                    aria-label="Batal tambah item"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAddingItemFor(checklist.id);
                    setNewItemTitle("");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah item
                </button>
              ))}
          </div>
        );
      })}
    </div>
  );
}
