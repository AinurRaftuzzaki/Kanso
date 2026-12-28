"use client";

import { useEffect } from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutsHelpModalProps {
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ["N"], description: "Tambah kartu baru di list pertama" },
  { keys: ["/"], description: "Fokus ke kotak pencarian kartu" },
  { keys: ["Ctrl", "Z"], description: "Urungkan (Undo) tindakan terakhir" },
  { keys: ["?"], description: "Tampilkan atau tutup bantuan pintasan" },
  { keys: ["Esc"], description: "Tutup modal atau batalkan edit" },
] as const;

export function ShortcutsHelpModal({ onClose }: ShortcutsHelpModalProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
            <h2
              id="shortcuts-modal-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-50"
            >
              Pintasan Keyboard
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Tutup bantuan pintasan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {SHORTCUTS.map((item) => (
            <li
              key={item.description}
              className="flex items-center justify-between py-2.5 text-xs"
            >
              <span className="text-zinc-700 dark:text-zinc-300">
                {item.description}
              </span>
              <div className="flex items-center gap-1">
                {item.keys.map((key) => (
                  <kbd
                    key={key}
                    className="rounded border border-zinc-300 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
