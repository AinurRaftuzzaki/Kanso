"use client";

import Link from "next/link";
import { Archive, ArchiveRestore, Pencil } from "lucide-react";
import type { Board } from "@/types/database";

interface BoardCardProps {
  board: Board;
  onEdit: (board: Board) => void;
  onToggleArchive: (board: Board) => void;
}

export function BoardCard({ board, onEdit, onToggleArchive }: BoardCardProps) {
  const backgroundStyle =
    board.background_type === "color"
      ? { backgroundColor: board.background_value }
      : {
          backgroundImage: `url(${board.background_value})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        };

  return (
    <div className="group relative flex h-36 flex-col justify-between overflow-hidden rounded-xl border border-zinc-200/80 shadow-xs transition hover:shadow-md dark:border-zinc-800">
      <Link
        href={`/boards/${board.id}`}
        className="absolute inset-0 z-0"
        style={backgroundStyle}
        aria-label={`Buka board ${board.title}`}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/15 transition group-hover:from-black/75" />
      </Link>

      <div className="relative z-10 flex items-start justify-end gap-1 p-2.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
        <button
          type="button"
          onClick={() => onEdit(board)}
          className="rounded-lg bg-black/45 p-1.5 text-white backdrop-blur-xs transition hover:bg-black/65"
          title="Ubah board"
          aria-label={`Ubah board ${board.title}`}
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onToggleArchive(board)}
          className="rounded-lg bg-black/45 p-1.5 text-white backdrop-blur-xs transition hover:bg-black/65"
          title={board.is_archived ? "Pulihkan board" : "Arsipkan board"}
          aria-label={
            board.is_archived
              ? `Pulihkan board ${board.title}`
              : `Arsipkan board ${board.title}`
          }
        >
          {board.is_archived ? (
            <ArchiveRestore className="h-3.5 w-3.5" />
          ) : (
            <Archive className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      <Link
        href={`/boards/${board.id}`}
        className="relative z-10 px-4 pb-3.5 text-white"
      >
        <h3 className="truncate text-base font-semibold drop-shadow-xs">
          {board.title}
        </h3>
        {board.description && (
          <p className="mt-0.5 truncate text-xs text-white/80">
            {board.description}
          </p>
        )}
      </Link>
    </div>
  );
}
