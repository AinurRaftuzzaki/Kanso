import Link from "next/link";
import { UserCog } from "lucide-react";

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Autentikasi aktif. Daftar Workspace dan Board akan dibangun pada Fase
          4.
        </p>
        <div className="mt-6">
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <UserCog className="h-4 w-4" />
            Kelola Profil
          </Link>
        </div>
      </div>
    </main>
  );
}
