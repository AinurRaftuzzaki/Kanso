"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, FolderKanban, Pencil, Plus } from "lucide-react";
import {
  createBoardAction,
  createWorkspaceAction,
  getWorkspacesWithBoardsAction,
  toggleArchiveBoardAction,
  updateBoardAction,
  updateWorkspaceAction,
} from "@/app/(app)/dashboard/actions";
import { BoardCard } from "@/components/dashboard/board-card";
import { BoardModal } from "@/components/dashboard/board-modal";
import { WorkspaceModal } from "@/components/dashboard/workspace-modal";
import type { WorkspaceWithBoards } from "@/lib/queries/workspaces";
import type { CreateBoardInput } from "@/lib/validations/workspace";
import type { Board } from "@/types/database";

interface DashboardViewProps {
  initialWorkspaces: WorkspaceWithBoards[];
}

export function DashboardView({ initialWorkspaces }: DashboardViewProps) {
  const queryClient = useQueryClient();
  const [showArchived, setShowArchived] = useState(false);

  const [workspaceModal, setWorkspaceModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    workspaceId?: string;
    initialName?: string;
  }>({ open: false, mode: "create" });

  const [boardModal, setBoardModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    workspaceId: string;
    board?: Board;
  }>({ open: false, mode: "create", workspaceId: "" });

  const { data: workspaces = [] } = useQuery({
    queryKey: ["workspaces-with-boards"],
    queryFn: () => getWorkspacesWithBoardsAction(),
    initialData: initialWorkspaces,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["workspaces-with-boards"] });

  const createWorkspaceMutation = useMutation({
    mutationFn: createWorkspaceAction,
    onSuccess: (res) => {
      if (res.ok) invalidate();
    },
  });

  const updateWorkspaceMutation = useMutation({
    mutationFn: updateWorkspaceAction,
    onSuccess: (res) => {
      if (res.ok) invalidate();
    },
  });

  const createBoardMutation = useMutation({
    mutationFn: createBoardAction,
    onSuccess: (res) => {
      if (res.ok) invalidate();
    },
  });

  const updateBoardMutation = useMutation({
    mutationFn: updateBoardAction,
    onSuccess: (res) => {
      if (res.ok) invalidate();
    },
  });

  const archiveBoardMutation = useMutation({
    mutationFn: toggleArchiveBoardAction,
    onSuccess: (res) => {
      if (res.ok) invalidate();
    },
  });

  async function handleBoardSubmit(values: CreateBoardInput) {
    if (boardModal.mode === "edit" && boardModal.board) {
      return updateBoardMutation.mutateAsync({
        id: boardModal.board.id,
        title: values.title,
        description: values.description,
        backgroundType: values.backgroundType,
        backgroundValue: values.backgroundValue,
      });
    }
    return createBoardMutation.mutateAsync(values);
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Workspace & Board
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Pilih board untuk mulai bekerja atau buat workspace baru untuk tim
            Anda.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
              showArchived
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            <Archive className="h-4 w-4" />
            {showArchived ? "Lihat Board Aktif" : "Lihat Arsip"}
          </button>

          <button
            type="button"
            onClick={() => setWorkspaceModal({ open: true, mode: "create" })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Plus className="h-4 w-4" />
            Workspace Baru
          </button>
        </div>
      </div>

      {workspaces.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <FolderKanban className="h-10 w-10 text-zinc-400" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Belum ada workspace
          </h2>
          <p className="mt-1 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
            Buat workspace pertama Anda untuk mulai membuat board kanban dan
            mengundang anggota tim.
          </p>
          <button
            type="button"
            onClick={() => setWorkspaceModal({ open: true, mode: "create" })}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Plus className="h-4 w-4" />
            Buat Workspace Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {workspaces.map((workspace) => {
            const visibleBoards = workspace.boards.filter(
              (b) => b.is_archived === showArchived
            );

            return (
              <section key={workspace.id} className="space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                      {workspace.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                        {workspace.name}
                      </h2>
                    </div>
                    {workspace.role === "owner" && (
                      <button
                        type="button"
                        onClick={() =>
                          setWorkspaceModal({
                            open: true,
                            mode: "edit",
                            workspaceId: workspace.id,
                            initialName: workspace.name,
                          })
                        }
                        className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        title="Ubah nama workspace"
                        aria-label={`Ubah nama workspace ${workspace.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {!showArchived && (
                    <button
                      type="button"
                      onClick={() =>
                        setBoardModal({
                          open: true,
                          mode: "create",
                          workspaceId: workspace.id,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <Plus className="h-4 w-4" />
                      Board Baru
                    </button>
                  )}
                </div>

                {visibleBoards.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                    {showArchived
                      ? "Tidak ada board yang diarsipkan di workspace ini."
                      : "Belum ada board aktif. Klik 'Board Baru' untuk memulai."}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {visibleBoards.map((board) => (
                      <BoardCard
                        key={board.id}
                        board={board}
                        onEdit={(b) =>
                          setBoardModal({
                            open: true,
                            mode: "edit",
                            workspaceId: b.workspace_id,
                            board: b,
                          })
                        }
                        onToggleArchive={(b) =>
                          archiveBoardMutation.mutate({
                            id: b.id,
                            isArchived: !b.is_archived,
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {workspaceModal.open && (
        <WorkspaceModal
          open={workspaceModal.open}
          mode={workspaceModal.mode}
          initialName={workspaceModal.initialName}
          onClose={() => setWorkspaceModal({ open: false, mode: "create" })}
          onSubmit={async (values) => {
            if (workspaceModal.mode === "edit" && workspaceModal.workspaceId) {
              return updateWorkspaceMutation.mutateAsync({
                id: workspaceModal.workspaceId,
                name: values.name,
              });
            }
            return createWorkspaceMutation.mutateAsync(values);
          }}
        />
      )}

      {boardModal.open && (
        <BoardModal
          open={boardModal.open}
          mode={boardModal.mode}
          workspaceId={boardModal.workspaceId}
          initialValues={
            boardModal.board
              ? {
                  title: boardModal.board.title,
                  description: boardModal.board.description ?? "",
                  backgroundType: boardModal.board.background_type,
                  backgroundValue: boardModal.board.background_value,
                }
              : undefined
          }
          onClose={() =>
            setBoardModal({ open: false, mode: "create", workspaceId: "" })
          }
          onSubmit={handleBoardSubmit}
        />
      )}
    </main>
  );
}
