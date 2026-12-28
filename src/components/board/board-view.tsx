"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import {
  archiveCardAction,
  archiveListAction,
  createCardAction,
  createListAction,
  getBoardDetailAction,
  updateCardQuickAction,
  updateListTitleAction,
} from "@/app/(app)/boards/[boardId]/actions";
import { BoardHeader } from "@/components/board/board-header";
import { BoardList } from "@/components/board/board-list";
import type { BoardDetailData, CardWithRelations } from "@/lib/queries/board";
import { generateKeyBetween } from "@/lib/utils/fractional-index";

interface BoardViewProps {
  initialData: BoardDetailData;
}

export function BoardView({ initialData }: BoardViewProps) {
  const boardId = initialData.board.id;
  const queryClient = useQueryClient();
  const queryKey = ["board", boardId] as const;

  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey,
    queryFn: async () => {
      const next = await getBoardDetailAction(boardId);
      return next ?? initialData;
    },
    initialData,
  });

  const canEdit = data.currentUserRole !== "viewer";

  const createListMutation = useMutation({
    mutationFn: createListAction,
    onMutate: async (variables) => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BoardDetailData>(queryKey);
      const tempId = `temp-list-${Date.now()}`;

      queryClient.setQueryData<BoardDetailData>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          lists: [
            ...old.lists,
            {
              id: tempId,
              board_id: variables.boardId,
              title: variables.title,
              position: variables.position,
              is_archived: false,
              version: 1,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              cards: [],
            },
          ],
        };
      });

      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
      setErrorMessage("Gagal membuat list. Perubahan dikembalikan.");
    },
    onSuccess: (res) => {
      if (!res.ok) setErrorMessage(res.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const updateListTitleMutation = useMutation({
    mutationFn: updateListTitleAction,
    onMutate: async (variables) => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BoardDetailData>(queryKey);
      queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
        old
          ? {
              ...old,
              lists: old.lists.map((l) =>
                l.id === variables.id ? { ...l, title: variables.title } : l
              ),
            }
          : old
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
      setErrorMessage("Gagal mengubah judul list.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const archiveListMutation = useMutation({
    mutationFn: archiveListAction,
    onMutate: async (variables) => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BoardDetailData>(queryKey);
      queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
        old
          ? { ...old, lists: old.lists.filter((l) => l.id !== variables.id) }
          : old
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
      setErrorMessage("Gagal mengarsipkan list.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const createCardMutation = useMutation({
    mutationFn: createCardAction,
    onMutate: async (variables) => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BoardDetailData>(queryKey);
      const tempCard: CardWithRelations = {
        id: `temp-card-${Date.now()}`,
        list_id: variables.listId,
        board_id: variables.boardId,
        title: variables.title,
        description: null,
        position: variables.position,
        due_date: null,
        is_completed: false,
        is_archived: false,
        version: 1,
        created_by: "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        labels: [],
        assignees: [],
        checklistSummary: { total: 0, completed: 0 },
        commentCount: 0,
      };

      queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
        old
          ? {
              ...old,
              lists: old.lists.map((l) =>
                l.id === variables.listId
                  ? { ...l, cards: [...l.cards, tempCard] }
                  : l
              ),
            }
          : old
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
      setErrorMessage("Gagal membuat kartu. Perubahan dikembalikan.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const updateCardQuickMutation = useMutation({
    mutationFn: updateCardQuickAction,
    onMutate: async (variables) => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BoardDetailData>(queryKey);

      queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
        old
          ? {
              ...old,
              lists: old.lists.map((l) => ({
                ...l,
                cards: l.cards.map((c) =>
                  c.id === variables.id
                    ? {
                        ...c,
                        title: variables.title ?? c.title,
                        is_completed: variables.isCompleted ?? c.is_completed,
                      }
                    : c
                ),
              })),
            }
          : old
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
      setErrorMessage("Gagal memperbarui kartu.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const archiveCardMutation = useMutation({
    mutationFn: archiveCardAction,
    onMutate: async (variables) => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BoardDetailData>(queryKey);
      queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
        old
          ? {
              ...old,
              lists: old.lists.map((l) => ({
                ...l,
                cards: l.cards.filter((c) => c.id !== variables.id),
              })),
            }
          : old
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
      setErrorMessage("Gagal mengarsipkan kartu.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  function handleCreateListSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newListTitle.trim();
    if (!trimmed) return;
    const lastList = data.lists[data.lists.length - 1];
    const position = generateKeyBetween(lastList?.position ?? null, null);
    createListMutation.mutate({ boardId, title: trimmed, position });
    setNewListTitle("");
    setAddingList(false);
  }

  function handleCreateCard(listId: string, title: string) {
    const targetList = data.lists.find((l) => l.id === listId);
    const lastCard = targetList?.cards[targetList.cards.length - 1];
    const position = generateKeyBetween(lastCard?.position ?? null, null);
    createCardMutation.mutate({ boardId, listId, title, position });
  }

  const backgroundStyle =
    data.board.background_type === "color"
      ? { backgroundColor: data.board.background_value }
      : {
          backgroundImage: `url(${data.board.background_value})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        };

  return (
    <div
      className="relative flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden"
      style={backgroundStyle}
    >
      {data.board.background_type === "image" && (
        <div className="pointer-events-none absolute inset-0 bg-black/25" />
      )}

      <div className="relative z-10 flex h-full flex-col">
        <BoardHeader
          board={data.board}
          currentUserRole={data.currentUserRole}
          members={data.members}
        />

        {errorMessage && (
          <div
            role="alert"
            className="mx-4 mt-3 flex items-center justify-between rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 sm:mx-6"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Tutup pesan error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main className="flex flex-1 items-start gap-4 overflow-x-auto p-4 sm:p-6">
          {data.lists.map((list) => (
            <BoardList
              key={list.id}
              list={list}
              canEdit={canEdit}
              onUpdateListTitle={(id, title) =>
                updateListTitleMutation.mutate({ id, boardId, title })
              }
              onArchiveList={(id) =>
                archiveListMutation.mutate({ id, boardId, isArchived: true })
              }
              onCreateCard={handleCreateCard}
              onToggleCardComplete={(id, isCompleted) =>
                updateCardQuickMutation.mutate({ id, boardId, isCompleted })
              }
              onUpdateCardTitle={(id, title) =>
                updateCardQuickMutation.mutate({ id, boardId, title })
              }
              onArchiveCard={(id) =>
                archiveCardMutation.mutate({ id, boardId, isArchived: true })
              }
            />
          ))}

          {canEdit && (
            <div className="w-72 shrink-0">
              {addingList ? (
                <form
                  onSubmit={handleCreateListSubmit}
                  className="space-y-2 rounded-2xl border border-black/10 bg-zinc-100/95 p-3 shadow-sm backdrop-blur-xs dark:border-white/10 dark:bg-zinc-900/95"
                >
                  <input
                    type="text"
                    placeholder="Masukkan judul list..."
                    value={newListTitle}
                    onChange={(e) => setNewListTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setNewListTitle("");
                        setAddingList(false);
                      }
                    }}
                    autoFocus
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      Tambah List
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewListTitle("");
                        setAddingList(false);
                      }}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                      aria-label="Batal tambah list"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingList(true)}
                  className="flex w-full items-center gap-2 rounded-2xl border border-white/20 bg-white/20 px-4 py-3 text-sm font-medium text-white backdrop-blur-xs transition hover:bg-white/30"
                >
                  <Plus className="h-4 w-4" />
                  Tambah list
                </button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
