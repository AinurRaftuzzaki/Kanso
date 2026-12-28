export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-24 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="max-w-lg text-center">
        <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium tracking-wide text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Fase 1 · Project Setup
        </span>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">Kanso</h1>
        <p className="mt-3 text-base text-zinc-600 dark:text-zinc-400">
          Manajemen proyek berbasis kanban dengan kolaborasi real-time.
        </p>
      </div>
    </main>
  );
}
