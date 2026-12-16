"use client";

import { undoDelete, usePendingUndo } from "@/lib/undoDelete";

/** "Deleted 油條 · Undo", just above the bottom nav for a few seconds after a meal is deleted. */
export function UndoBar() {
  const pending = usePendingUndo();
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-28 z-40 mx-auto max-w-md px-4">
      {pending && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-nav py-1.5 pl-5 pr-1.5 text-sm text-on-nav shadow-lg">
          <span className="min-w-0 flex-1 truncate">Deleted {pending.meal.name}</span>
          <button
            type="button"
            onClick={undoDelete}
            className="min-h-11 shrink-0 rounded-full px-4 font-semibold text-accent hover:bg-white/10"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
