"use client";

import { type GoalPreset } from "@/lib/schema";
import { GOAL_PRESETS, clearDay, getGoal, getMeals, setGoal, todayKey } from "@/lib/storage";
import { useHydrated } from "@/lib/useHydrated";
import Link from "next/link";
import { useState } from "react";

export default function SettingsPage() {
  const hydrated = useHydrated();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const goal = hydrated ? getGoal() : null;
  const hasMealsToday = hydrated && getMeals(todayKey()).length > 0;

  return (
    <div className="space-y-6">
      <h1 className="pt-2 text-center text-lg font-semibold">Goals</h1>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Daily goal</h2>
          <p className="text-sm text-muted">Sets the kcal and macro targets on the Today screen.</p>
        </div>
        <div className="space-y-2">
          {(Object.keys(GOAL_PRESETS) as GoalPreset[]).map((p) => {
            const preset = GOAL_PRESETS[p];
            const active = goal?.preset === p;
            return (
              <button
                key={p}
                type="button"
                disabled={!hydrated}
                onClick={() => {
                  const { label: _label, ...g } = preset;
                  void _label;
                  setGoal(g);
                  refresh();
                }}
                aria-pressed={active}
                className={`flex w-full items-center justify-between rounded-3xl border-2 bg-card p-4 text-left transition-transform active:scale-[0.98] ${
                  active ? "border-accent" : "border-transparent hover:border-line"
                }`}
              >
                <span>
                  <span className="block font-semibold">{preset.label}</span>
                  <span className="block text-sm text-muted tabular-nums">
                    {preset.protein_g}g protein · {preset.carbs_g}g carbs · {preset.fat_g}g fat
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap text-lg font-bold tabular-nums">{preset.kcal} kcal</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap gap-x-6">
        <Link href="/welcome" className="flex min-h-11 items-center text-sm font-medium text-accent-ink hover:underline">
          Show the intro again
        </Link>
      {hasMealsToday && (
        <button
          type="button"
          onClick={() => {
            if (confirm("Clear all meals logged today?")) {
              clearDay(todayKey());
              refresh();
            }
          }}
          className="min-h-11 text-sm font-medium text-warn-ink hover:underline"
        >
          Reset today
        </button>
      )}
      </div>
    </div>
  );
}
