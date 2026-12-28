"use client";

import {
  AlignLeft,
  Calendar,
  CheckCircle2,
  CheckSquare,
  MessageSquare,
} from "lucide-react";
import type { CardWithRelations } from "@/lib/queries/board";

interface BoardCardProps {
  card: CardWithRelations;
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

export function BoardCard({ card }: BoardCardProps) {
  const due = card.due_date ? formatDueDate(card.due_date) : null;
  const hasMeta =
    Boolean(due) ||
    Boolean(card.description) ||
    card.checklistSummary.total > 0 ||
    card.commentCount > 0 ||
    card.assignees.length > 0;

  return (
    <article className="group rounded-xl border border-zinc-200/90 bg-white p-3 shadow-xs transition hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700">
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

      <div className="flex items-start gap-2">
        {card.is_completed && (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-label="Selesai"
          />
        )}
        <h3
          className={`text-sm leading-snug font-medium ${
            card.is_completed
              ? "text-zinc-500 line-through dark:text-zinc-400"
              : "text-zinc-900 dark:text-zinc-100"
          }`}
        >
          {card.title}
        </h3>
      </div>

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
