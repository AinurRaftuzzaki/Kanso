"use client";

import { useQuery } from "@tanstack/react-query";
import { LayoutList } from "lucide-react";
import { BoardHeader } from "@/components/board/board-header";
import { BoardList } from "@/components/board/board-list";
import type { BoardDetailData } from "@/lib/queries/board";

interface BoardViewProps {
  initialData: BoardDetailData;
}

export function BoardView({ initialData }: BoardViewProps) {
  const { data } = useQuery({
    queryKey: ["board", initialData.board.id],
    queryFn: async () => initialData,
    initialData,
  });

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

        <main className="flex flex-1 items-start gap-4 overflow-x-auto p-4 sm:p-6">
          {data.lists.length === 0 ? (
            <div className="flex w-72 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/20 bg-black/30 p-6 text-center text-white backdrop-blur-md">
              <LayoutList className="h-7 w-7 text-white/80" />
              <p className="mt-2 text-sm font-medium">Belum ada list</p>
              <p className="mt-1 text-xs text-white/75">
                Pembuatan list dan kartu akan ditambahkan pada Fase 6.
              </p>
            </div>
          ) : (
            data.lists.map((list) => <BoardList key={list.id} list={list} />)
          )}
        </main>
      </div>
    </div>
  );
}
