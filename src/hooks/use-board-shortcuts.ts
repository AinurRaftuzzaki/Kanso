"use client";

import { useEffect } from "react";

interface UseBoardShortcutsOptions {
  disabled?: boolean;
  onFocusSearch: () => void;
  onNewCard: () => void;
  onUndo: () => void;
  onToggleHelp: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function useBoardShortcuts({
  disabled = false,
  onFocusSearch,
  onNewCard,
  onUndo,
  onToggleHelp,
}: UseBoardShortcutsOptions) {
  useEffect(() => {
    if (disabled) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !e.shiftKey
      ) {
        if (!isEditableTarget(e.target)) {
          e.preventDefault();
          onUndo();
        }
        return;
      }

      if (isEditableTarget(e.target)) {
        if (e.key === "Escape" && e.target instanceof HTMLElement) {
          e.target.blur();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        onFocusSearch();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        onNewCard();
      } else if (e.key === "?") {
        e.preventDefault();
        onToggleHelp();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [disabled, onFocusSearch, onNewCard, onUndo, onToggleHelp]);
}
