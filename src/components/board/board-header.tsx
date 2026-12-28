"use client";

import Link from "next/link";
import { Activity, ArrowLeft, Keyboard, Shield, Users } from "lucide-react";
import type { RealtimeStatus } from "@/hooks/use-board-realtime";
import type { BoardMemberWithProfile } from "@/lib/queries/board";
import type { Board, BoardRole } from "@/types/database";

interface BoardHeaderProps {
  board: Board;
  currentUserRole: BoardRole;
  members: BoardMemberWithProfile[];
  onlineUserIds?: Set<string>;
  realtimeStatus?: RealtimeStatus;
  onOpenMembers?: () => void;
  onOpenActivity?: () => void;
  onOpenShortcuts?: () => void;
}

const ROLE_LABELS: Record<BoardRole, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

export function BoardHeader({
  board,
  currentUserRole,
  members,
  onlineUserIds,
  realtimeStatus = "connecting",
  onOpenMembers,
  onOpenActivity,
  onOpenShortcuts,
}: BoardHeaderProps) {
  const visibleMembers = members.slice(0, 5);
  const extraCount = Math.max(0, members.length - visibleMembers.length);
  const onlineCount = onlineUserIds?.size ?? 0;

  return (
    <div className="border-b border-white/15 bg-black/25 px-4 py-3 text-white backdrop-blur-md sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white transition hover:bg-white/25"
            title="Kembali ke Dashboard"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight">
                {board.title}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">
                <Shield className="h-3 w-3" />
                {ROLE_LABELS[currentUserRole]}
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/90"
                title={
                  realtimeStatus === "connected"
                    ? "Sinkronisasi real-time aktif"
                    : "Menghubungkan sinkronisasi real-time"
                }
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    realtimeStatus === "connected"
                      ? "bg-emerald-400"
                      : realtimeStatus === "connecting"
                        ? "animate-pulse bg-amber-400"
                        : "bg-zinc-400"
                  }`}
                />
                <span>
                  {realtimeStatus === "connected"
                    ? onlineCount > 0
                      ? `${onlineCount} online`
                      : "Live"
                    : realtimeStatus === "connecting"
                      ? "Menghubungkan"
                      : "Offline"}
                </span>
              </span>
            </div>
            {board.description && (
              <p className="truncate text-xs text-white/75">
                {board.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex -space-x-2">
            {visibleMembers.map((member) => {
              const displayName =
                member.profile.full_name || member.profile.email;
              const initials = displayName
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              const isOnline = onlineUserIds?.has(member.user_id) ?? false;

              return (
                <div
                  key={member.user_id}
                  className="relative"
                  title={`${displayName} (${ROLE_LABELS[member.role]})${
                    isOnline ? " • Online" : ""
                  }`}
                >
                  {member.profile.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.profile.avatar_url}
                      alt={displayName}
                      className={`h-7 w-7 rounded-full border-2 object-cover ${
                        isOnline ? "border-emerald-400" : "border-white/80"
                      }`}
                    />
                  ) : (
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 bg-zinc-800 text-[11px] font-semibold text-white ${
                        isOnline ? "border-emerald-400" : "border-white/80"
                      }`}
                    >
                      {initials}
                    </span>
                  )}
                  {isOnline && (
                    <span
                      className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-zinc-900 bg-emerald-400"
                      aria-label="Online"
                    />
                  )}
                </div>
              );
            })}
            {extraCount > 0 && (
              <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white/80 bg-black/50 text-[11px] font-medium text-white">
                +{extraCount}
              </span>
            )}
          </div>

          {onOpenShortcuts && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
              title="Pintasan keyboard (?)"
              aria-label="Pintasan keyboard"
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>
          )}

          {onOpenActivity && (
            <button
              type="button"
              onClick={onOpenActivity}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>Aktivitas</span>
            </button>
          )}

          {onOpenMembers && (
            <button
              type="button"
              onClick={onOpenMembers}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Anggota</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
