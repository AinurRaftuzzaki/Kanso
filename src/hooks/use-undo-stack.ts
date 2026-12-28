"use client";

import { useCallback, useState } from "react";

export interface UndoableAction {
  id: string;
  label: string;
  undo: () => Promise<void>;
}

const MAX_UNDO_STACK = 10;

export function useUndoStack() {
  const [stack, setStack] = useState<UndoableAction[]>([]);
  const [isUndoing, setIsUndoing] = useState(false);

  const pushAction = useCallback((action: Omit<UndoableAction, "id">) => {
    const entry: UndoableAction = {
      ...action,
      id: `undo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setStack((prev) => [entry, ...prev].slice(0, MAX_UNDO_STACK));
  }, []);

  const dismissLatest = useCallback(() => {
    setStack((prev) => prev.slice(1));
  }, []);

  const triggerUndo = useCallback(async (): Promise<string | null> => {
    if (isUndoing || stack.length === 0) return null;
    const [latest, ...rest] = stack;
    if (!latest) return null;

    setIsUndoing(true);
    setStack(rest);
    try {
      await latest.undo();
      return latest.label;
    } finally {
      setIsUndoing(false);
    }
  }, [isUndoing, stack]);

  return {
    lastAction: stack[0] ?? null,
    isUndoing,
    pushAction,
    dismissLatest,
    triggerUndo,
  };
}
