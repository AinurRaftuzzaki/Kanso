import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useUndoStack } from "./use-undo-stack";

describe("useUndoStack", () => {
  it("pushes actions and executes latest undo in LIFO order", async () => {
    const firstUndo = vi.fn().mockResolvedValue(undefined);
    const secondUndo = vi.fn().mockResolvedValue(undefined);

    const { result } = renderHook(() => useUndoStack());

    act(() => {
      result.current.pushAction({ label: "Aksi 1", undo: firstUndo });
      result.current.pushAction({ label: "Aksi 2", undo: secondUndo });
    });

    expect(result.current.lastAction?.label).toBe("Aksi 2");

    await act(async () => {
      const undone = await result.current.triggerUndo();
      expect(undone).toBe("Aksi 2");
    });

    expect(secondUndo).toHaveBeenCalledTimes(1);
    expect(firstUndo).not.toHaveBeenCalled();
    expect(result.current.lastAction?.label).toBe("Aksi 1");
  });

  it("dismisses latest action without running undo", () => {
    const undoFn = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useUndoStack());

    act(() => {
      result.current.pushAction({ label: "Arsipkan kartu", undo: undoFn });
      result.current.dismissLatest();
    });

    expect(result.current.lastAction).toBeNull();
    expect(undoFn).not.toHaveBeenCalled();
  });
});
