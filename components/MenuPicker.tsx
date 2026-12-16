"use client";

import { useEffect, useRef, useState } from "react";
import { FOODS, searchMenu } from "@/lib/local/nutrition";

/**
 * "Choose from the menu": every food the app has nutrition for, grouped and searchable, in a bottom sheet.
 * For dishes My model can't recognize (like 蛋餅) or got wrong. Renders nothing until `open`.
 */
export function MenuPicker({
  open,
  title = "Choose from the menu",
  onPick,
  onClose,
}: {
  open: boolean;
  title?: string;
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const groups = searchMenu(query);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop (outside the sheet) lands on the dialog element itself.
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="menu-picker-title"
      className="mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-md rounded-t-[2rem] bg-bg p-0 text-ink backdrop:bg-black/40"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="space-y-3 border-b border-line px-5 pb-4 pt-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="menu-picker-title" className="text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="btn-secondary flex h-11 w-11 items-center justify-center rounded-full text-lg"
            >
              ✕
            </button>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 蛋餅, rice, soup…"
            aria-label="Search the menu"
            className="min-h-11 w-full rounded-full border border-line bg-card px-4 text-base outline-none focus-visible:border-accent"
          />
        </div>

        <div className="overflow-y-auto px-5 pb-8 pt-2">
          {groups.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              Nothing called &ldquo;{query.trim()}&rdquo; yet. Try the English or Chinese name.
            </p>
          ) : (
            groups.map((g) => (
              <section key={g.id} className="pt-3">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{g.label}</h3>
                <ul>
                  {g.keys.map((k) => {
                    const f = FOODS[k];
                    return (
                      <li key={k}>
                        <button
                          type="button"
                          onClick={() => onPick(k)}
                          className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 text-left hover:bg-card active:scale-[0.99]"
                        >
                          <span lang="zh-Hant" className="w-24 shrink-0 font-semibold">
                            {f.local_name}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm text-muted">{f.name}</span>
                          <span className="shrink-0 text-sm tabular-nums">{f.kcal} kcal</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
