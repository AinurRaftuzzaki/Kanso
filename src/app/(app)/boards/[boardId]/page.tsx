import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { BoardView } from "@/components/board/board-view";
import { fetchBoardDetail } from "@/lib/queries/board";
import { getSupabaseEnv } from "@/lib/supabase/env";

interface BoardPageProps {
  params: Promise<{ boardId: string }>;
}

const uuidSchema = z.string().uuid();

async function BoardContent({ params }: BoardPageProps) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    redirect("/login");
  }

  const { boardId } = await params;
  if (!uuidSchema.safeParse(boardId).success) {
    notFound();
  }

  const data = await fetchBoardDetail(boardId);
  if (!data) {
    notFound();
  }

  return <BoardView initialData={data} />;
}

export default function BoardPage({ params }: BoardPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center bg-zinc-900 p-8 text-white">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        </div>
      }
    >
      <BoardContent params={params} />
    </Suspense>
  );
}
