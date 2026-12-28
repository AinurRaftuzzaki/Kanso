import Link from "next/link";
import { ArrowRight, Kanban } from "lucide-react";

export default function Home() {
  return (
    <main
      id="main-content"
      className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-24 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50"
    >
      <div className="max-w-lg text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
          <Kanban className="h-6 w-6" />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight">Kanso</h1>
        <p className="mt-3 text-base text-zinc-600 dark:text-zinc-400">
          Manajemen proyek berbasis kanban dengan kolaborasi real-time.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 sm:w-auto dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Masuk
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/register"
            className="inline-flex w-full items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 sm:w-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Daftar Akun
          </Link>
        </div>
      </div>
    </main>
  );
}
