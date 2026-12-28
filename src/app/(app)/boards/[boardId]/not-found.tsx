import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";

export default function BoardNotFound() {
  return (
    <main className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Board tidak ditemukan
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Board ini mungkin sudah dihapus atau Anda belum terdaftar sebagai
        anggota di board ini.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Dashboard
      </Link>
    </main>
  );
}
