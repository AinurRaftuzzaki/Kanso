"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AlignLeft,
  Archive,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Circle,
  MessageSquare,
  Pencil,
  X,
} from "lucide-react";
import type { CardWithRelations } from "@/lib/queries/board";

interface BoardCardProps {
  card: CardWithRelations;
  canEdit: boolean;
  isOverlay?: boolean;
  onSelectCard?: (cardId: string) => void;
  onToggleComplete: (cardId: string, isCompleted: boolean) => void;
  onUpdateTitle: (cardId: string, title: string) => void;
  onArchive: (cardId: string) => void;
}

function formatDueDate(isoDate: string): {
  text: string;
  isOverdue: boolean;
} {
  const date = new Date(isoDate);
  const now = new Date();
  const isOverdue = date.getTime() < now.getTime();
  const text = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(date);

  return { text, isOverdue };
}

export function BoardCard({
  card,
  canEdit,
  isOverlay = false,
  onSelectCard,
  onToggleComplete,
  onUpdateTitle,
  onArchive,
}: BoardCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(card.title);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: "card", card },
    disabled: !canEdit || editing || isOverlay,
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const due = card.due_date ? formatDueDate(card.due_date) : null;
  const hasMeta =
    Boolean(due) ||
    Boolean(card.description) ||
    card.checklistSummary.total > 0 ||
    card.commentCount > 0 ||
    card.assignees.length > 0;

  function handleSaveTitle() {
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === card.title) {
      setDraftTitle(card.title);
      setEditing(false);
      return;
    }
    onUpdateTitle(card.id, trimmed);
    setEditing(false);
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...(canEdit && !editing && !isOverlay ? attributes : {})}
      {...(canEdit && !editing && !isOverlay ? listeners : {})}
      className={`group relative rounded-xl border border-zinc-200/90 bg-white p-3 shadow-xs transition hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 ${
        canEdit && !editing
          ? "cursor-grab touch-manipulation active:cursor-grabbing"
          : ""
      } ${isDragging ? "opacity-40" : ""} ${
        isOverlay ? "rotate-1 shadow-xl ring-2 ring-zinc-900/15" : ""
      }`}
    >
      {card.labels.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {card.labels.map((label) => (
            <span
              key={label.id}
              className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium text-white"
              style={{ backgroundColor: label.color }}
            >
              {label.name}
            </span>
          ))}
        </div>
      )}

      {editing ? (
        <div className="space-y-2">
          <textarea
            rows={2}
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSaveTitle();
              }
              if (e.key === "Escape") {
                setDraftTitle(card.title);
                setEditing(false);
              }
            }}
            autoFocus
            className="w-full resize-none rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveTitle}
              className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
            >
              <Check className="h-3 w-3" />
              Simpan
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftTitle(card.title);
                setEditing(false);
              }}
              className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Batal ubah kartu"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            {canEdit ? (
              <button
                type="button"
                onClick={() => onToggleComplete(card.id, !card.is_completed)}
                className="mt-0.5 shrink-0 text-zinc-400 transition hover:text-emerald-600 dark:hover:text-emerald-400"
                title={
                  card.is_completed ? "Tandai belum selesai" : "Tandai selesai"
                }
                aria-label={
                  card.is_completed ? "Tandai belum selesai" : "Tandai selesai"
                }
              >
                {card.is_completed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Circle className="h-4 w-4 opacity-0 transition group-hover:opacity-100" />
                )}
              </button>
            ) : (
              card.is_completed && (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-label="Selesai"
                />
              )
            )}

            <button
              type="button"
              onClick={() => onSelectCard?.(card.id)}
              className={`min-w-0 flex-1 cursor-pointer text-left text-sm leading-snug font-medium hover:underline ${
                card.is_completed
                  ? "text-zinc-500 line-through dark:text-zinc-400"
                  : "text-zinc-900 dark:text-zinc-100"
              }`}
            >
              {card.title}
            </button>
          </div>

          {canEdit && !isOverlay && (
            <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(card.title);
                  setEditing(true);
                }}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                title="Ubah judul kartu"
                aria-label={`Ubah kartu ${card.title}`}
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onArchive(card.id)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800 dark:hover:text-red-400"
                title="Arsipkan kartu"
                aria-label={`Arsipkan kartu ${card.title}`}
              >
                <Archive className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}

      {hasMeta && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-2.5">
            {due && (
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium ${
                  card.is_completed
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : due.isOverdue
                      ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                      : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                <Calendar className="h-3 w-3" />
                {due.text}
              </span>
            )}

            {card.description && (
              <span title="Memiliki deskripsi" aria-label="Memiliki deskripsi">
                <AlignLeft className="h-3.5 w-3.5" />
              </span>
            )}

            {card.checklistSummary.total > 0 && (
              <span
                className={`inline-flex items-center gap-1 ${
                  card.checklistSummary.completed ===
                  card.checklistSummary.total
                    ? "text-emerald-600 dark:text-emerald-400"
                    : ""
                }`}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                <span>
                  {card.checklistSummary.completed}/
                  {card.checklistSummary.total}
                </span>
              </span>
            )}

            {card.commentCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{card.commentCount}</span>
              </span>
            )}
          </div>

          {card.assignees.length > 0 && (
            <div className="ml-auto flex -space-x-1.5">
              {card.assignees.slice(0, 3).map((assignee) => {
                const name = assignee.full_name || assignee.email;
                const initials = name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return assignee.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={assignee.id}
                    src={assignee.avatar_url}
                    alt={name}
                    title={name}
                    className="h-5 w-5 rounded-full border border-white object-cover dark:border-zinc-900"
                  />
                ) : (
                  <span
                    key={assignee.id}
                    title={name}
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-white bg-zinc-800 text-[9px] font-semibold text-white dark:border-zinc-900"
                  >
                    {initials}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
