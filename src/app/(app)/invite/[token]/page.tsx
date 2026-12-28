import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

async function AcceptInviteContent({ params }: InvitePageProps) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    redirect("/login");
  }

  const { token } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  const { data: boardId, error } = await supabase.rpc(
    "accept_board_invitation",
    {
      p_token: token,
    }
  );

  if (!error && boardId) {
    redirect(`/boards/${boardId as string}`);
  }

  return (
    <main className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        Undangan Tidak Dapat Diproses
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {error?.message ??
          "Link undangan tidak valid, sudah kedaluwarsa, atau ditujukan untuk akun lain."}
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Dashboard
      </Link>
    </main>
  );
}

export default function InvitePage({ params }: InvitePageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center py-24">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-zinc-100" />
        </main>
      }
    >
      <AcceptInviteContent params={params} />
    </Suspense>
  );
}
