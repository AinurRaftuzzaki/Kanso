"use client";

import { useState } from "react";
import { MessageSquare, Send, Trash2 } from "lucide-react";
import type { CommentWithAuthor } from "@/lib/queries/board";
import type { BoardRole } from "@/types/database";

interface CardCommentsSectionProps {
  comments: CommentWithAuthor[];
  currentUserId: string;
  currentUserRole: BoardRole;
  canEdit: boolean;
  onCreateComment: (content: string) => Promise<void>;
  onDeleteComment: (commentId: string) => void;
}

export function CardCommentsSection({
  comments,
  currentUserId,
  currentUserRole,
  canEdit,
  onCreateComment,
  onDeleteComment,
}: CardCommentsSectionProps) {
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    setSubmitting(true);
    await onCreateComment(trimmed);
    setContent("");
    setSubmitting(false);
  }

  return (
    <div className="space-y-3">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
        <MessageSquare className="h-3.5 w-3.5" />
        Komentar ({comments.length})
      </span>

      {canEdit && (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            placeholder="Tulis komentar..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Send className="h-3.5 w-3.5" />
            Kirim
          </button>
        </form>
      )}

      {comments.length === 0 ? (
        <p className="text-xs text-zinc-400">Belum ada komentar.</p>
      ) : (
        <div className="space-y-2.5">
          {comments.map((comment) => {
            const authorName =
              comment.author?.full_name || comment.author?.email || "Pengguna";
            const initials = authorName
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            const canDelete =
              comment.user_id === currentUserId || currentUserRole === "owner";

            return (
              <div
                key={comment.id}
                className="flex items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                {comment.author?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={comment.author.avatar_url}
                    alt={authorName}
                    className="h-7 w-7 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                    {initials}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {authorName}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-zinc-400">
                        {new Intl.DateTimeFormat("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(comment.created_at))}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(comment.id)}
                          className="rounded p-1 text-zinc-400 hover:text-red-600 dark:hover:text-red-400"
                          aria-label="Hapus komentar"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                    {comment.content}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
