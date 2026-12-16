"use client";

import { useSyncExternalStore } from "react";
import type { Meal } from "./schema";
import { addMeal, deleteMeal } from "./storage";

/**
 * Delete-with-Undo for meals. Deleting happens right away; the meal is kept here for UNDO_MS so
 * the Undo bar (components/UndoBar.tsx, shown on every page) can put it back. Lives outside React
 * state so it survives the jump from a meal's page back to the homepage.
 */
export const UNDO_MS = 5000;

type Pending = { meal: Meal; day: string };

let pending: Pending | null = null;
// Bumped on every delete and undo, so pages listing meals know to re-read storage.
let version = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function deleteWithUndo(meal: Meal, day: string) {
  deleteMeal(meal.id, day);
  pending = { meal, day };
  version++;
  clearTimeout(timer);
  timer = setTimeout(dismissUndo, UNDO_MS);
  emit();
}

export function undoDelete() {
  if (!pending) return;
  addMeal(pending.meal, pending.day);
  pending = null;
  version++;
  clearTimeout(timer);
  emit();
}

export function dismissUndo() {
  pending = null;
  clearTimeout(timer);
  emit();
}

/** The meal that can still be undone, or null. */
export function usePendingUndo(): Pending | null {
  return useSyncExternalStore(subscribe, () => pending, () => null);
}

/** Changes whenever a meal is deleted or restored. */
export function useMealsVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}
