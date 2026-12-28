"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/providers/theme-provider";

const NEXT_THEME: Record<ThemeMode, ThemeMode> = {
  system: "light",
  light: "dark",
  dark: "system",
};

const THEME_LABEL: Record<ThemeMode, string> = {
  system: "Tema: Sistem",
  light: "Tema: Terang",
  dark: "Tema: Gelap",
};

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const displayTheme: ThemeMode = mounted ? theme : "system";

  return (
    <button
      type="button"
      onClick={() => setTheme(NEXT_THEME[displayTheme])}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      title={THEME_LABEL[displayTheme]}
      aria-label={THEME_LABEL[displayTheme]}
    >
      {displayTheme === "dark" ? (
        <Moon className="h-4 w-4" />
      ) : displayTheme === "light" ? (
        <Sun className="h-4 w-4" />
      ) : (
        <Monitor className="h-4 w-4" />
      )}
    </button>
  );
}
