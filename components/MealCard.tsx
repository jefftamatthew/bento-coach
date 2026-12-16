"use client";

import Link from "next/link";
import { MealMenu } from "@/components/MealMenu";
import { MEAL_TYPE_LABEL, mealTypeOf, type Macros, type Meal, type MealType } from "@/lib/schema";

const MACROS = [
  { key: "protein_g", label: "Protein" },
  { key: "carbs_g", label: "Carbs" },
  { key: "fat_g", label: "Fat" },
] as const;

export function MealCard({
  meal,
  day,
  goal,
  onMove,
  onDelete,
}: {
  meal: Meal;
  day: string;
  goal: Macros;
  onMove: (type: MealType) => void;
  onDelete: () => void;
}) {
  const type = mealTypeOf(meal);
  const time = new Date(meal.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  const pctOfGoal = goal.kcal > 0 ? Math.round((meal.totals.kcal / goal.kcal) * 100) : 0;

  return (
    <li className="rounded-[2rem] bg-card p-4">
      <div className="flex items-start gap-3">
        <Link
          href={`/meal/${meal.id}?day=${day}`}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-2xl"
        >
          {meal.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={meal.thumbnail}
              alt=""
              className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-accent ring-offset-2 ring-offset-card"
            />
          ) : (
            <div className="h-14 w-14 shrink-0 rounded-full bg-tile-empty" />
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold decoration-accent underline-offset-4 group-hover:underline">
              {meal.name}
            </p>
            <p className="text-xs text-muted">
              {MEAL_TYPE_LABEL[type]} · {time}
            </p>
          </div>
        </Link>
        <p className="shrink-0 text-right leading-tight">
          <span className="block text-base font-semibold tabular-nums">
            {Math.round(meal.totals.kcal)} <span className="text-sm font-normal text-muted">kcal</span>
          </span>
          <span className="text-xs font-medium text-accent-ink tabular-nums">{pctOfGoal}% of goal</span>
        </p>
      </div>

      <div className="mt-3 flex items-end gap-2">
        <dl className="grid flex-1 grid-cols-3 gap-2">
          {MACROS.map((m) => (
            <div key={m.key}>
              <dt className="text-xs text-muted">{m.label}</dt>
              <dd className="font-semibold tabular-nums">{Math.round(meal.totals[m.key])}g</dd>
            </div>
          ))}
        </dl>
        <MealMenu mealName={meal.name} mealType={type} onMove={onMove} onDelete={onDelete} />
      </div>
    </li>
  );
}
