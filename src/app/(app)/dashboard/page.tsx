import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { fetchWorkspacesWithBoards } from "@/lib/queries/workspaces";
import { getSupabaseEnv } from "@/lib/supabase/env";

async function DashboardContent() {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    redirect("/login");
  }

  const workspaces = await fetchWorkspacesWithBoards();
  return <DashboardView initialWorkspaces={workspaces} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="h-48 w-full animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
