"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { DateStrip } from "@/components/DateStrip";
import { CalorieArc } from "@/components/CalorieArc";
import { MealCard } from "@/components/MealCard";
import { MEAL_TYPES, MEAL_TYPE_LABEL, mealTypeOf, sumDishes, type MealType } from "@/lib/schema";
import {
  DEFAULT_GOAL,
  dayToDate,
  daysWithMeals,
  getGoal,
  getMeals,
  getProfile,
  hasOnboarded,
  parseDay,
  todayKey,
  updateMeal,
} from "@/lib/storage";
import { deleteWithUndo, useMealsVersion } from "@/lib/undoDelete";
import { useHydrated } from "@/lib/useHydrated";

type Filter = MealType | "all";

export default function HomePage() {
  return (
    <Suspense fallback={<Shell />}>
      <Daily />
    </Suspense>
  );
}

/** Same layout as the loaded page, with "–" for numbers, so nothing jumps on load. */
function Shell() {
  return (
    <div className="space-y-5">
      <Header title="Today" />
      <div className="h-[4.75rem]" />
      <CalorieArc eaten={{ kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }} goal={DEFAULT_GOAL} dateLabel=" " loading />
    </div>
  );
}

function Daily() {
  const hydrated = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  // Re-render when a meal is deleted or brought back with Undo.
  useMealsVersion();
  const firstVisit = hydrated && !hasOnboarded();

  useEffect(() => {
    if (firstVisit) router.replace("/welcome");
  }, [firstVisit, router]);

  if (!hydrated || firstVisit) return <Shell />;

  const today = todayKey();
  const day = parseDay(params.get("day")) ?? today;
  const rawFilter = params.get("meal");
  const filter: Filter = MEAL_TYPES.some((t) => t.id === rawFilter) ? (rawFilter as MealType) : "all";
  const isToday = day === today;

  const navigate = (next: { day?: string; meal?: Filter }) => {
    const q = new URLSearchParams();
    const d = next.day ?? day;
    const m = next.meal ?? filter;
    if (d !== today) q.set("day", d);
    if (m !== "all") q.set("meal", m);
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const meals = getMeals(day).sort((a, b) => a.time.localeCompare(b.time));
  const goal = getGoal();
  const eaten = sumDishes(meals.map((m) => m.totals));
  const counts = Object.fromEntries(MEAL_TYPES.map((t) => [t.id, 0])) as Record<MealType, number>;
  for (const m of meals) counts[mealTypeOf(m)]++;
  const shown = filter === "all" ? meals : meals.filter((m) => mealTypeOf(m) === filter);

  const dayLabel = dayToDate(day).toLocaleDateString("en-US", { day: "numeric", month: "short" });
  const shortDay = dayToDate(day).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <div className="space-y-5">
      <Header title={isToday ? "Today" : shortDay}>
        <CalendarPicker day={day} onPick={(d) => navigate({ day: d })} />
      </Header>

      <DateStrip selected={day} logged={daysWithMeals()} onSelect={(d) => navigate({ day: d })} />

      <CalorieArc eaten={eaten} goal={goal} dateLabel={dayLabel} />

      <Link
        href={isToday ? "/scan" : `/scan?day=${day}`}
        className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-tile-empty font-semibold transition-transform hover:bg-line active:scale-[0.98]"
      >
        <span aria-hidden className="text-2xl font-normal leading-none">+</span>
        {isToday ? "Add a meal" : `Add a meal for ${shortDay}`}
      </Link>

      {isToday && !getProfile() && (
        <Link href="/profile" className="block rounded-3xl bg-card p-4 transition-transform active:scale-[0.98]">
          <span className="block font-semibold">Personalize your targets</span>
          <span className="mt-0.5 block text-sm text-muted">
            Answer 6 quick questions to get kcal and macros made for you.
          </span>
        </Link>
      )}

      <section>
        <h2 className="mb-3 pt-1 text-lg font-semibold">{isToday ? "Today's meals" : `Meals on ${shortDay}`}</h2>

        <div
          className="mb-3 flex gap-1 overflow-x-auto rounded-full bg-card p-1 [scrollbar-width:none]"
          role="group"
          aria-label="Filter by meal"
        >
          {(["all", ...MEAL_TYPES.map((t) => t.id)] as Filter[]).map((f) => {
            const active = f === filter;
            const count = f === "all" ? meals.length : counts[f];
            const name = f === "all" ? "All" : MEAL_TYPE_LABEL[f];
            return (
              <button
                key={f}
                type="button"
                onClick={() => navigate({ meal: f })}
                aria-pressed={active}
                aria-label={`${name}, ${count} logged`}
                className={`relative flex min-h-11 flex-auto items-center justify-center whitespace-nowrap rounded-full px-2 text-sm font-medium transition-colors ${
                  active ? "bg-nav text-on-nav" : count > 0 ? "text-ink hover:bg-accent-soft" : "text-muted hover:text-ink"
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>

        {shown.length === 0 ? (
          <p className="rounded-[2rem] border-2 border-dashed border-tile-empty p-6 text-center text-sm text-muted">
            {meals.length === 0
              ? isToday
                ? "Nothing logged yet. Snap your breakfast, a 便當, or that bubble tea."
                : `Nothing logged on ${shortDay}.`
              : `No ${MEAL_TYPE_LABEL[filter as MealType].toLowerCase()} logged ${isToday ? "today" : `on ${shortDay}`}.`}
          </p>
        ) : (
          <ul className="space-y-3">
            {shown.map((m) => (
              <MealCard
                key={m.id}
                meal={m}
                day={day}
                goal={goal}
                onMove={(mealType) => {
                  updateMeal(m.id, day, { mealType });
                  refresh();
                }}
                onDelete={() => deleteWithUndo(m, day)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Header({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center">
      {children ?? <span />}
      <h1 className="text-center text-lg font-semibold">{title}</h1>
      <span />
    </header>
  );
}

/** Calendar button that opens the browser's date picker, for days older than the strip shows. */
function CalendarPicker({ day, onPick }: { day: string; onPick: (day: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          const input = ref.current;
          if (!input) return;
          try {
            input.showPicker();
          } catch {
            input.focus();
          }
        }}
        aria-label="Pick a date from the calendar"
        className="btn-secondary flex h-11 w-11 items-center justify-center rounded-2xl border-transparent"
      >
        <CalendarIcon />
      </button>
      <input
        ref={ref}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={day}
        max={todayKey()}
        onChange={(e) => {
          const picked = parseDay(e.target.value);
          if (picked) onPick(picked);
        }}
        className="pointer-events-none absolute inset-0 opacity-0"
      />
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}
