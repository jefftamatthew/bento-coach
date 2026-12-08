"use client";

import { ACTIVITY_LABEL, GOAL_LABEL, SEX_LABEL } from "@/lib/profileLabels";
import { clearDay, getGoal, getMeals, getProfile, todayKey } from "@/lib/storage";
import { useHydrated } from "@/lib/useHydrated";
import Link from "next/link";
import { useState } from "react";

export default function SettingsPage() {
  const hydrated = useHydrated();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const profile = hydrated ? getProfile() : null;
  const goal = hydrated ? getGoal() : null;
  const hasMealsToday = hydrated && getMeals(todayKey()).length > 0;

  return (
    <div className="space-y-6">
      <h1 className="pt-2 text-center text-lg font-semibold">Goals</h1>

      {hydrated && !profile && (
        <Link href="/profile" className="block rounded-3xl bg-card p-5 transition-transform active:scale-[0.98]">
          <span className="block font-semibold">Personalize your targets</span>
          <span className="mt-0.5 block text-sm text-muted">
            Answer 6 quick questions to get kcal and macros made for you.
          </span>
        </Link>
      )}

      {profile && (
        <section className="rounded-3xl bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">About you</h2>
            <Link
              href="/profile?edit=1"
              className="-mr-2 flex min-h-11 items-center px-2 text-sm font-medium text-accent-ink hover:underline"
            >
              Edit
            </Link>
          </div>
          <dl className="mt-1 divide-y divide-line text-sm">
            <Row label="Goal" value={GOAL_LABEL[profile.goal]} />
            <Row label="Sex" value={SEX_LABEL[profile.sex]} />
            <Row label="Age" value={`${profile.age} years`} />
            <Row label="Height" value={`${profile.height_cm} cm`} />
            <Row label="Weight" value={`${formatKg(profile.weight_kg)} kg`} />
            <Row label="Activity" value={ACTIVITY_LABEL[profile.activity]} />
          </dl>
        </section>
      )}

      {profile && goal && (
        <section className="rounded-3xl bg-card p-5">
          <h2 className="text-lg font-semibold">Daily targets</h2>
          <p className="mt-2 text-4xl font-bold tabular-nums">
            {Math.round(goal.kcal)} <span className="text-lg font-semibold text-muted">kcal</span>
          </p>
          <p className="mt-2 text-sm text-muted tabular-nums">
            {Math.round(goal.protein_g)}g protein · {Math.round(goal.carbs_g)}g carbs · {Math.round(goal.fat_g)}g fat
          </p>
        </section>
      )}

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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

/** One decimal only for halves: 62 -> "62", 62.5 -> "62.5". */
function formatKg(kg: number): string {
  return Number.isInteger(kg) ? String(kg) : kg.toFixed(1);
}
