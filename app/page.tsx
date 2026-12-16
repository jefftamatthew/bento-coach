"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { DateStrip } from "@/components/DateStrip";
import { CalorieArc } from "@/components/CalorieArc";
import { MealCard } from "@/components/MealCard";
import { formatKcal } from "@/lib/format";
import { MEAL_TYPES, MEAL_TYPE_LABEL, mealTypeOf, sumDishes } from "@/lib/schema";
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
      <Hero>
        <Header title="Today" />
        <div className="h-[4.75rem]" />
        <CalorieArc eaten={{ kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }} goal={DEFAULT_GOAL} loading />
      </Hero>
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
  const isToday = day === today;

  // Only the day lives in the URL. An old ?meal= filter link is simply ignored.
  const navigate = (d: string) => {
    router.replace(d !== today ? `${pathname}?day=${d}` : pathname, { scroll: false });
  };

  const meals = getMeals(day).sort((a, b) => a.time.localeCompare(b.time));
  const goal = getGoal();
  const eaten = sumDishes(meals.map((m) => m.totals));
  const groups = MEAL_TYPES.map((t) => ({ type: t.id, meals: meals.filter((m) => mealTypeOf(m) === t.id) })).filter(
    (g) => g.meals.length > 0,
  );

  const shortDay = dayToDate(day).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <div className="space-y-5">
      <Hero>
        <Header title={isToday ? "Today" : shortDay}>
          <CalendarPicker day={day} onPick={navigate} />
        </Header>

        <DateStrip selected={day} logged={daysWithMeals()} onSelect={navigate} />

        <CalorieArc eaten={eaten} goal={goal} />
      </Hero>

      <Link
        href={isToday ? "/scan" : `/scan?day=${day}`}
        className="btn-primary flex min-h-14 items-center justify-center gap-2 rounded-full font-semibold active:scale-[0.98]"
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
        <h2 className="sr-only">{isToday ? "Today’s meals" : `Meals on ${shortDay}`}</h2>

        {groups.length === 0 ? (
          <p className="rounded-[2rem] border-2 border-dashed border-tile-empty p-6 text-center text-sm text-muted">
            {isToday ? "Nothing logged yet. Snap your breakfast, a 便當, or that bubble tea." : `Nothing logged on ${shortDay}.`}
          </p>
        ) : (
          <div className="space-y-5">
            {groups.map((g) => (
              <section key={g.type} aria-labelledby={`group-${g.type}`}>
                <h3
                  id={`group-${g.type}`}
                  className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-muted tabular-nums"
                >
                  {MEAL_TYPE_LABEL[g.type]} · {formatKcal(sumDishes(g.meals.map((m) => m.totals)).kcal)}
                </h3>
                <ul className="space-y-3">
                  {g.meals.map((m) => (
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
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** Dark block that runs from the top edge of the screen and curves into the page. */
function Hero({ children }: { children: React.ReactNode }) {
  return <div className="hero -mx-4 -mt-6 space-y-5 rounded-b-[2rem] px-4 pb-6 pt-6">{children}</div>;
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
