"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RotateCcw, X } from "lucide-react";
import {
  archiveCardAction,
  archiveListAction,
  createCardAction,
  createLabelAction,
  createListAction,
  getBoardDetailAction,
  moveCardAction,
  moveListAction,
  toggleCardAssigneeAction,
  toggleCardLabelAction,
  updateCardDetailsAction,
  updateCardQuickAction,
  updateListTitleAction,
} from "@/app/(app)/boards/[boardId]/actions";
import { BoardActivityDrawer } from "@/components/board/board-activity-drawer";
import { BoardCard } from "@/components/board/board-card";
import { BoardFilterBar } from "@/components/board/board-filter-bar";
import { BoardHeader } from "@/components/board/board-header";
import { BoardList } from "@/components/board/board-list";
import { BoardMembersModal } from "@/components/board/board-members-modal";
import { CardDetailModal } from "@/components/board/card-detail-modal";
import { ShortcutsHelpModal } from "@/components/board/shortcuts-help-modal";
import { useBoardRealtime } from "@/hooks/use-board-realtime";
import { useBoardShortcuts } from "@/hooks/use-board-shortcuts";
import { useUndoStack } from "@/hooks/use-undo-stack";
import type {
  BoardDetailData,
  CardWithRelations,
  ListWithCards,
} from "@/lib/queries/board";
import { computeMovedCard, computeMovedList } from "@/lib/utils/board-reorder";
import {
  DEFAULT_CARD_FILTER,
  filterCards,
  hasActiveCardFilter,
  type CardFilterState,
} from "@/lib/utils/card-filters";
import { generateKeyBetween } from "@/lib/utils/fractional-index";

interface BoardViewProps {
  initialData: BoardDetailData;
}

type ActiveDragItem =
  | { type: "list"; list: ListWithCards }
  | { type: "card"; card: CardWithRelations }
  | null;

export function BoardView({ initialData }: BoardViewProps) {
  const boardId = initialData.board.id;
  const queryClient = useQueryClient();
  const queryKey = ["board", boardId] as const;

  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [activityDrawerOpen, setActivityDrawerOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [cardFilter, setCardFilter] =
    useState<CardFilterState>(DEFAULT_CARD_FILTER);
  const [activeDrag, setActiveDrag] = useState<ActiveDragItem>(null);
  const dragSnapshotRef = useRef<BoardDetailData | null>(null);

  const { data } = useQuery({
    queryKey,
    queryFn: async () => {
      const next = await getBoardDetailAction(boardId);
      return next ?? initialData;
    },
    initialData,
  });

  const canEdit = data.currentUserRole !== "viewer";

  const currentMemberProfile = useMemo(() => {
    const found = data.members.find((m) => m.user_id === data.currentUserId);
    if (!found) return null;
    return {
      id: found.user_id,
      email: found.profile.email,
      full_name: found.profile.full_name,
      avatar_url: found.profile.avatar_url,
    };
  }, [data.members, data.currentUserId]);

  const { onlineUsers, status: realtimeStatus } = useBoardRealtime({
    boardId,
    currentUser: currentMemberProfile,
  });

  const { lastAction, isUndoing, pushAction, dismissLatest, triggerUndo } =
    useUndoStack();

  const handleUndo = useCallback(async () => {
    await triggerUndo();
  }, [triggerUndo]);

  const anyOverlayOpen =
    Boolean(selectedCardId) ||
    membersModalOpen ||
    activityDrawerOpen ||
    shortcutsOpen;

  useBoardShortcuts({
    disabled: anyOverlayOpen,
    onFocusSearch: () => {
      document.getElementById("board-search-input")?.focus();
    },
    onNewCard: () => {
      if (!canEdit) return;
      document.getElementById("first-list-add-card")?.click();
    },
    onUndo: () => {
      void handleUndo();
    },
    onToggleHelp: () => {
      setShortcutsOpen((prev) => !prev);
    },
  });

  const onlineUserIds = useMemo(
    () => new Set(onlineUsers.map((u) => u.user_id)),
    [onlineUsers]
  );

  const isFiltered = hasActiveCardFilter(cardFilter);
  const displayedLists = useMemo(() => {
    if (!isFiltered) return data.lists;
    return data.lists.map((list) => ({
      ...list,
      cards: filterCards(list.cards, cardFilter),
    }));
  }, [data.lists, cardFilter, isFiltered]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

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
    onSuccess: (res, variables) => {
      if (res.ok && variables.isArchived) {
        pushAction({
          label: "Arsipkan list",
          undo: async () => {
            await archiveListAction({
              id: variables.id,
              boardId,
              isArchived: false,
            });
            await queryClient.invalidateQueries({ queryKey });
          },
        });
      }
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
    onSuccess: (res, variables) => {
      if (res.ok && variables.isCompleted !== undefined) {
        const prevCompleted = !variables.isCompleted;
        pushAction({
          label: variables.isCompleted
            ? "Tandai kartu selesai"
            : "Tandai kartu belum selesai",
          undo: async () => {
            await updateCardQuickAction({
              id: variables.id,
              boardId,
              isCompleted: prevCompleted,
            });
            await queryClient.invalidateQueries({ queryKey });
          },
        });
      }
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
    onSuccess: (res, variables) => {
      if (res.ok && variables.isArchived) {
        pushAction({
          label: "Arsipkan kartu",
          undo: async () => {
            await archiveCardAction({
              id: variables.id,
              boardId,
              isArchived: false,
            });
            await queryClient.invalidateQueries({ queryKey });
          },
        });
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const moveListMutation = useMutation({
    mutationFn: moveListAction,
    onError: () => {
      if (dragSnapshotRef.current) {
        queryClient.setQueryData(queryKey, dragSnapshotRef.current);
      }
      setErrorMessage("Gagal memindahkan list. Perubahan dikembalikan.");
    },
    onSuccess: (res, variables) => {
      if (!res.ok) {
        if (dragSnapshotRef.current) {
          queryClient.setQueryData(queryKey, dragSnapshotRef.current);
        }
        setErrorMessage(res.message);
        return;
      }
      const prevList = dragSnapshotRef.current?.lists.find(
        (l) => l.id === variables.id
      );
      if (prevList && res.data) {
        const nextVersion = res.data.version;
        pushAction({
          label: "Pindahkan list",
          undo: async () => {
            await moveListAction({
              id: variables.id,
              boardId,
              position: prevList.position,
              expectedVersion: nextVersion,
            });
            await queryClient.invalidateQueries({ queryKey });
          },
        });
      }
    },
    onSettled: () => {
      dragSnapshotRef.current = null;
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const moveCardMutation = useMutation({
    mutationFn: moveCardAction,
    onError: () => {
      if (dragSnapshotRef.current) {
        queryClient.setQueryData(queryKey, dragSnapshotRef.current);
      }
      setErrorMessage("Gagal memindahkan kartu. Perubahan dikembalikan.");
    },
    onSuccess: (res, variables) => {
      if (!res.ok) {
        if (dragSnapshotRef.current) {
          queryClient.setQueryData(queryKey, dragSnapshotRef.current);
        }
        setErrorMessage(res.message);
        return;
      }
      const prevCard = dragSnapshotRef.current?.lists
        .flatMap((l) => l.cards)
        .find((c) => c.id === variables.id);
      if (prevCard && res.data) {
        const nextVersion = res.data.version;
        pushAction({
          label: "Pindahkan kartu",
          undo: async () => {
            await moveCardAction({
              id: variables.id,
              boardId,
              listId: prevCard.list_id,
              position: prevCard.position,
              expectedVersion: nextVersion,
            });
            await queryClient.invalidateQueries({ queryKey });
          },
        });
      }
    },
    onSettled: () => {
      dragSnapshotRef.current = null;
      queryClient.invalidateQueries({ queryKey });
    },
  });

  function handleDragStart(event: DragStartEvent) {
    setErrorMessage(null);
    dragSnapshotRef.current =
      queryClient.getQueryData<BoardDetailData>(queryKey) ?? data;

    const dragType = event.active.data.current?.type;
    if (dragType === "list") {
      setActiveDrag({
        type: "list",
        list: event.active.data.current?.list as ListWithCards,
      });
    } else if (dragType === "card") {
      setActiveDrag({
        type: "card",
        card: event.active.data.current?.card as CardWithRelations,
      });
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    if (active.data.current?.type !== "card") return;

    const activeCardId = String(active.id);
    const overId = String(over.id);

    queryClient.setQueryData<BoardDetailData>(queryKey, (old) => {
      if (!old) return old;

      const sourceList = old.lists.find((l) =>
        l.cards.some((c) => c.id === activeCardId)
      );
      const overList =
        old.lists.find((l) => l.id === overId) ??
        old.lists.find((l) => l.cards.some((c) => c.id === overId));

      if (!sourceList || !overList || sourceList.id === overList.id) {
        return old;
      }

      const overCardIndex = overList.cards.findIndex((c) => c.id === overId);
      const targetIndex =
        overCardIndex === -1 ? overList.cards.length : overCardIndex;

      const moved = computeMovedCard(
        old.lists,
        activeCardId,
        overList.id,
        targetIndex
      );
      if (!moved) return old;

      // Preserve original version in cache during hover preview so onDragEnd uses server version
      const restoredVersionLists = moved.nextLists.map((l) => ({
        ...l,
        cards: l.cards.map((c) =>
          c.id === activeCardId ? { ...c, version: moved.expectedVersion } : c
        ),
      }));

      return { ...old, lists: restoredVersionLists };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDrag(null);

    const snapshot = dragSnapshotRef.current;
    if (!over || !snapshot) {
      dragSnapshotRef.current = null;
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    const dragType = active.data.current?.type;

    if (dragType === "list") {
      if (activeId === overId) {
        dragSnapshotRef.current = null;
        return;
      }
      const moved = computeMovedList(snapshot.lists, activeId, overId);
      if (!moved) {
        dragSnapshotRef.current = null;
        return;
      }
      queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
        old ? { ...old, lists: moved.nextLists } : old
      );
      moveListMutation.mutate({
        id: activeId,
        boardId,
        position: moved.position,
        expectedVersion: moved.expectedVersion,
      });
      return;
    }

    if (dragType === "card") {
      const current =
        queryClient.getQueryData<BoardDetailData>(queryKey) ?? snapshot;
      const targetList =
        current.lists.find((l) => l.id === overId) ??
        current.lists.find((l) => l.cards.some((c) => c.id === overId));

      if (!targetList) {
        queryClient.setQueryData(queryKey, snapshot);
        dragSnapshotRef.current = null;
        return;
      }

      const overCardIndex = targetList.cards.findIndex((c) => c.id === overId);
      const targetIndex =
        overCardIndex === -1 ? targetList.cards.length : overCardIndex;

      // Compute final position from snapshot's original card version
      const originalCard = snapshot.lists
        .flatMap((l) => l.cards)
        .find((c) => c.id === activeId);

      const moved = computeMovedCard(
        current.lists,
        activeId,
        targetList.id,
        targetIndex
      );

      if (!moved || !originalCard) {
        dragSnapshotRef.current = null;
        return;
      }

      // Check if neither list nor index actually changed relative to snapshot
      const snapshotList = snapshot.lists.find((l) =>
        l.cards.some((c) => c.id === activeId)
      );
      const snapshotIndex =
        snapshotList?.cards.findIndex((c) => c.id === activeId) ?? -1;
      const finalIndex = moved.nextLists
        .find((l) => l.id === targetList.id)
        ?.cards.findIndex((c) => c.id === activeId);

      if (snapshotList?.id === targetList.id && snapshotIndex === finalIndex) {
        dragSnapshotRef.current = null;
        return;
      }

      queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
        old ? { ...old, lists: moved.nextLists } : old
      );

      moveCardMutation.mutate({
        id: activeId,
        boardId,
        listId: targetList.id,
        position: moved.position,
        expectedVersion: originalCard.version,
      });
    }
  }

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
          onlineUserIds={onlineUserIds}
          realtimeStatus={realtimeStatus}
          onOpenMembers={() => setMembersModalOpen(true)}
          onOpenActivity={() => setActivityDrawerOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        <BoardFilterBar
          filter={cardFilter}
          labels={data.labels}
          members={data.members}
          onChange={setCardFilter}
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

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          accessibility={{
            announcements: {
              onDragStart({ active }) {
                const type =
                  active.data.current?.type === "list" ? "list" : "kartu";
                return `Mengambil ${type}. Gunakan tombol panah untuk memindahkan.`;
              },
              onDragOver({ active, over }) {
                if (!over) return;
                const type =
                  active.data.current?.type === "list" ? "List" : "Kartu";
                return `${type} berada di atas area tujuan.`;
              },
              onDragEnd({ active, over }) {
                const type =
                  active.data.current?.type === "list" ? "List" : "Kartu";
                return over
                  ? `${type} berhasil dipindahkan.`
                  : `${type} dikembalikan ke posisi semula.`;
              },
              onDragCancel({ active }) {
                const type =
                  active.data.current?.type === "list" ? "List" : "Kartu";
                return `Pemindahan ${type} dibatalkan.`;
              },
            },
          }}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => {
            if (dragSnapshotRef.current) {
              queryClient.setQueryData(queryKey, dragSnapshotRef.current);
              dragSnapshotRef.current = null;
            }
            setActiveDrag(null);
          }}
        >
          <main
            id="main-content"
            className="flex flex-1 snap-x snap-mandatory items-start gap-4 overflow-x-auto p-4 sm:snap-none sm:p-6"
          >
            <SortableContext
              items={displayedLists.map((l) => l.id)}
              strategy={horizontalListSortingStrategy}
            >
              {displayedLists.map((list, idx) => (
                <BoardList
                  key={list.id}
                  list={list}
                  canEdit={canEdit}
                  isFirstList={idx === 0}
                  onSelectCard={(cardId) => setSelectedCardId(cardId)}
                  onUpdateListTitle={(id, title) =>
                    updateListTitleMutation.mutate({ id, boardId, title })
                  }
                  onArchiveList={(id) =>
                    archiveListMutation.mutate({
                      id,
                      boardId,
                      isArchived: true,
                    })
                  }
                  onCreateCard={handleCreateCard}
                  onToggleCardComplete={(id, isCompleted) =>
                    updateCardQuickMutation.mutate({
                      id,
                      boardId,
                      isCompleted,
                    })
                  }
                  onUpdateCardTitle={(id, title) =>
                    updateCardQuickMutation.mutate({ id, boardId, title })
                  }
                  onArchiveCard={(id) =>
                    archiveCardMutation.mutate({
                      id,
                      boardId,
                      isArchived: true,
                    })
                  }
                />
              ))}
            </SortableContext>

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

          <DragOverlay>
            {activeDrag?.type === "card" ? (
              <div className="w-64">
                <BoardCard
                  card={activeDrag.card}
                  canEdit={false}
                  isOverlay
                  onToggleComplete={() => {}}
                  onUpdateTitle={() => {}}
                  onArchive={() => {}}
                />
              </div>
            ) : activeDrag?.type === "list" ? (
              <BoardList
                list={activeDrag.list}
                canEdit={false}
                isOverlay
                onUpdateListTitle={() => {}}
                onArchiveList={() => {}}
                onCreateCard={() => {}}
                onToggleCardComplete={() => {}}
                onUpdateCardTitle={() => {}}
                onArchiveCard={() => {}}
              />
            ) : null}
          </DragOverlay>
        </DndContext>

        {selectedCardId &&
          (() => {
            const ownerList = data.lists.find((l) =>
              l.cards.some((c) => c.id === selectedCardId)
            );
            const selectedCard = ownerList?.cards.find(
              (c) => c.id === selectedCardId
            );
            if (!ownerList || !selectedCard) return null;

            return (
              <CardDetailModal
                key={selectedCard.id}
                boardId={boardId}
                card={selectedCard}
                listTitle={ownerList.title}
                boardLabels={data.labels}
                boardMembers={data.members}
                currentUserId={data.currentUserId}
                currentUserRole={data.currentUserRole}
                canEdit={canEdit}
                onClose={() => setSelectedCardId(null)}
                onSaveDetails={async (values) => {
                  const previous =
                    queryClient.getQueryData<BoardDetailData>(queryKey);
                  queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
                    old
                      ? {
                          ...old,
                          lists: old.lists.map((l) => ({
                            ...l,
                            cards: l.cards.map((c) =>
                              c.id === values.id
                                ? {
                                    ...c,
                                    title: values.title,
                                    description: values.description,
                                    due_date: values.dueDate,
                                    is_completed: values.isCompleted,
                                  }
                                : c
                            ),
                          })),
                        }
                      : old
                  );
                  const res = await updateCardDetailsAction({
                    ...values,
                    boardId,
                  });
                  if (!res.ok && previous) {
                    queryClient.setQueryData(queryKey, previous);
                  }
                  void queryClient.invalidateQueries({ queryKey });
                  return res;
                }}
                onToggleLabel={async (cardId, labelId, attached) => {
                  const labelObj = data.labels.find((l) => l.id === labelId);
                  if (!labelObj) return;
                  const previous =
                    queryClient.getQueryData<BoardDetailData>(queryKey);
                  queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
                    old
                      ? {
                          ...old,
                          lists: old.lists.map((l) => ({
                            ...l,
                            cards: l.cards.map((c) => {
                              if (c.id !== cardId) return c;
                              const nextLabels = attached
                                ? [...c.labels, labelObj]
                                : c.labels.filter((lb) => lb.id !== labelId);
                              return { ...c, labels: nextLabels };
                            }),
                          })),
                        }
                      : old
                  );
                  const res = await toggleCardLabelAction({
                    boardId,
                    cardId,
                    labelId,
                    attached,
                  });
                  if (!res.ok && previous) {
                    queryClient.setQueryData(queryKey, previous);
                  }
                  void queryClient.invalidateQueries({ queryKey });
                }}
                onToggleAssignee={async (cardId, userId, assigned) => {
                  const memberObj = data.members.find(
                    (m) => m.user_id === userId
                  );
                  if (!memberObj) return;
                  const previous =
                    queryClient.getQueryData<BoardDetailData>(queryKey);
                  queryClient.setQueryData<BoardDetailData>(queryKey, (old) =>
                    old
                      ? {
                          ...old,
                          lists: old.lists.map((l) => ({
                            ...l,
                            cards: l.cards.map((c) => {
                              if (c.id !== cardId) return c;
                              const nextAssignees = assigned
                                ? [...c.assignees, memberObj.profile]
                                : c.assignees.filter((a) => a.id !== userId);
                              return { ...c, assignees: nextAssignees };
                            }),
                          })),
                        }
                      : old
                  );
                  const res = await toggleCardAssigneeAction({
                    boardId,
                    cardId,
                    userId,
                    assigned,
                  });
                  if (!res.ok && previous) {
                    queryClient.setQueryData(queryKey, previous);
                  }
                  void queryClient.invalidateQueries({ queryKey });
                }}
                onCreateLabel={async (name, color) => {
                  const res = await createLabelAction({
                    boardId,
                    name,
                    color,
                  });
                  if (res.ok && res.data) {
                    const createdLabel = res.data;
                    queryClient.setQueryData<BoardDetailData>(
                      queryKey,
                      (old) =>
                        old
                          ? { ...old, labels: [...old.labels, createdLabel] }
                          : old
                    );
                  }
                  void queryClient.invalidateQueries({ queryKey });
                  return res;
                }}
              />
            );
          })()}

        {membersModalOpen && (
          <BoardMembersModal
            boardId={boardId}
            members={data.members}
            currentUserId={data.currentUserId}
            currentUserRole={data.currentUserRole}
            onClose={() => setMembersModalOpen(false)}
          />
        )}

        {activityDrawerOpen && (
          <BoardActivityDrawer
            boardId={boardId}
            onClose={() => setActivityDrawerOpen(false)}
          />
        )}

        {shortcutsOpen && (
          <ShortcutsHelpModal onClose={() => setShortcutsOpen(false)} />
        )}

        {lastAction && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-5 z-40 flex items-center gap-3 rounded-xl border border-zinc-700/80 bg-zinc-900/95 px-4 py-2.5 text-xs text-white shadow-xl backdrop-blur-md"
          >
            <span>{lastAction.label}</span>
            <button
              type="button"
              disabled={isUndoing}
              onClick={() => void handleUndo()}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-zinc-900 transition hover:bg-zinc-200 disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" />
              Urungkan
            </button>
            <button
              type="button"
              onClick={dismissLatest}
              className="rounded p-0.5 text-zinc-400 hover:text-white"
              aria-label="Tutup notifikasi undo"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
