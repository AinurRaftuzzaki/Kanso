"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Mail,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  createInvitationAction,
  getBoardInvitationsAction,
  removeMemberAction,
  revokeInvitationAction,
  updateMemberRoleAction,
} from "@/app/(app)/boards/[boardId]/members-actions";
import type { BoardMemberWithProfile } from "@/lib/queries/board";
import { BOARD_ROLES, type BoardRole } from "@/types/database";

interface BoardMembersModalProps {
  boardId: string;
  members: BoardMemberWithProfile[];
  currentUserId: string;
  currentUserRole: BoardRole;
  onClose: () => void;
}

const ROLE_LABELS: Record<BoardRole, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

export function BoardMembersModal({
  boardId,
  members,
  currentUserId,
  currentUserRole,
  onClose,
}: BoardMembersModalProps) {
  const queryClient = useQueryClient();
  const isOwner = currentUserRole === "owner";

  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const { data: invitations = [] } = useQuery({
    queryKey: ["board-invitations", boardId],
    queryFn: () => getBoardInvitationsAction(boardId),
    enabled: isOwner,
  });

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function refreshAll() {
    void queryClient.invalidateQueries({ queryKey: ["board", boardId] });
    void queryClient.invalidateQueries({
      queryKey: ["board-invitations", boardId],
    });
  }

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const res = await createInvitationAction({
      boardId,
      email: email.trim(),
      role: inviteRole,
    });

    setSubmitting(false);
    setFeedback({ ok: res.ok, message: res.message });

    if (res.ok) {
      setEmail("");
      refreshAll();
    }
  }

  async function handleCopyLink(token: string) {
    const url = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 pt-12 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-members-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              id="board-members-title"
              className="text-lg font-semibold text-zinc-900 dark:text-zinc-50"
            >
              Anggota Board & Undangan
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {members.length} anggota terdaftar di board ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Tutup modal anggota"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {feedback && (
          <div
            role={feedback.ok ? "status" : "alert"}
            className={`mb-4 rounded-lg border p-3 text-xs font-medium ${
              feedback.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {isOwner && (
          <form
            onSubmit={handleInviteSubmit}
            className="mb-6 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
              <UserPlus className="h-3.5 w-3.5" />
              Undang via Email atau Link
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
                <input
                  type="email"
                  placeholder="Email rekan (kosongkan untuk link umum)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-3 pl-9 text-xs text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as "editor" | "viewer")
                }
                aria-label="Peran undangan"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                {email.trim() ? "Undang" : "Buat Link"}
              </button>
            </div>
          </form>
        )}

        {/* Current Members */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
            Anggota Saat Ini
          </h3>
          <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {members.map((member) => {
              const name = member.profile.full_name || member.profile.email;
              const initials = name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={member.user_id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {member.profile.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.profile.avatar_url}
                        alt={name}
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                        {initials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {name}
                        {member.user_id === currentUserId && (
                          <span className="ml-1.5 text-xs text-zinc-400">
                            (Anda)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {member.profile.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {isOwner ? (
                      <select
                        value={member.role}
                        aria-label={`Ubah peran ${name}`}
                        onChange={async (e) => {
                          const res = await updateMemberRoleAction({
                            boardId,
                            userId: member.user_id,
                            role: e.target.value as BoardRole,
                          });
                          setFeedback({ ok: res.ok, message: res.message });
                          if (res.ok) refreshAll();
                        }}
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                      >
                        {BOARD_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {ROLE_LABELS[member.role]}
                      </span>
                    )}

                    {isOwner && member.user_id !== currentUserId && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await removeMemberAction({
                            boardId,
                            userId: member.user_id,
                          });
                          setFeedback({ ok: res.ok, message: res.message });
                          if (res.ok) refreshAll();
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800 dark:hover:text-red-400"
                        title="Hapus anggota"
                        aria-label={`Hapus ${name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending Invitations */}
        {isOwner && invitations.length > 0 && (
          <div className="mt-6 space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              Undangan Aktif ({invitations.length})
            </h3>
            <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                      {inv.email ?? "Link undangan umum"}
                    </p>
                    <p className="text-zinc-500 dark:text-zinc-400">
                      Peran: {ROLE_LABELS[inv.role]}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(inv.token)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1 font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      {copiedToken === inv.token ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Salin Link
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await revokeInvitationAction({
                          boardId,
                          id: inv.id,
                        });
                        setFeedback({ ok: res.ok, message: res.message });
                        if (res.ok) refreshAll();
                      }}
                      className="rounded p-1 text-zinc-400 hover:text-red-600 dark:hover:text-red-400"
                      title="Cabut undangan"
                      aria-label="Cabut undangan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
