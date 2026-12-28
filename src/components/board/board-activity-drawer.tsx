"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Loader2, X } from "lucide-react";
import { getBoardActivityAction } from "@/app/(app)/boards/[boardId]/actions";
import { formatActivityMessage } from "@/lib/utils/activity-format";

interface BoardActivityDrawerProps {
  boardId: string;
  onClose: () => void;
}

export function BoardActivityDrawer({
  boardId,
  onClose,
}: BoardActivityDrawerProps) {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["board-activity", boardId],
    queryFn: () => getBoardActivityAction(boardId),
  });

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <header className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
            <h2
              id="activity-drawer-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-50"
            >
              Log Aktivitas Board
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Tutup log aktivitas"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-zinc-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : activities.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Belum ada aktivitas tercatat di board ini.
            </p>
          ) : (
            <ul className="space-y-4">
              {activities.map((item) => {
                const actorName =
                  item.actor?.full_name || item.actor?.email || "Pengguna";
                const initials = actorName
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <li key={item.id} className="flex items-start gap-3 text-xs">
                    {item.actor?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.actor.avatar_url}
                        alt={actorName}
                        className="h-7 w-7 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                        {initials}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-zinc-700 dark:text-zinc-300">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {actorName}
                        </span>{" "}
                        {formatActivityMessage(item.action, item.metadata)}
                      </p>
                      <span className="mt-0.5 block text-[11px] text-zinc-400">
                        {new Intl.DateTimeFormat("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(item.created_at))}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
