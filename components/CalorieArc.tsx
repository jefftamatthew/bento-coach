import { formatKcal } from "@/lib/format";
import type { Macros } from "@/lib/schema";

const TILES = 11;
const SPAN = 200; // degrees, centered on 12 o'clock
const CX = 150;
const CY = 150;
const R = 112;

/**
 * The day's calories as a fan of rounded tiles. Tiles fill in orange as you eat;
 * past the goal every tile turns the deeper warn color. While `loading`, numbers show "–".
 */
export function CalorieArc({
  eaten,
  goal,
  dateLabel,
  loading = false,
}: {
  eaten: Macros;
  goal: Macros;
  dateLabel: string;
  loading?: boolean;
}) {
  const pct = !loading && goal.kcal > 0 ? eaten.kcal / goal.kcal : 0;
  const over = pct > 1;
  const filled = over ? TILES : eaten.kcal > 0 ? Math.max(1, Math.round(pct * TILES)) : 0;
  const left = Math.round(goal.kcal - eaten.kcal);

  return (
    <section aria-busy={loading} aria-label="Calories today">
      <div className="relative mx-auto w-full max-w-[20rem]">
        <svg viewBox="0 0 300 196" className="w-full" aria-hidden>
          {Array.from({ length: TILES }, (_, i) => {
            const angle = -SPAN / 2 + (SPAN / (TILES - 1)) * i;
            const on = i < filled;
            return (
              <rect
                key={i}
                x={CX - 13}
                y={CY - R - 20}
                width="26"
                height="40"
                rx="10"
                transform={`rotate(${angle} ${CX} ${CY})`}
                fill={on ? (over ? "var(--warn)" : "var(--accent)") : "var(--tile-empty)"}
                className="transition-[fill] duration-500 motion-reduce:transition-none"
                style={{ transitionDelay: `${i * 40}ms` }}
              />
            );
          })}
        </svg>
        <div className="absolute inset-x-0 top-[34%] flex flex-col items-center text-center">
          <span className="flex items-center gap-1 text-sm text-muted">
            <FlameIcon />
            {dateLabel}
          </span>
          <span className="mt-1 text-4xl font-bold tabular-nums">
            {loading ? "–" : formatKcal(eaten.kcal)} <span className="text-2xl">kcal</span>
          </span>
          <span className="mt-1 text-sm font-medium text-accent-ink tabular-nums">
            Goal {formatKcal(goal.kcal)} kcal
          </span>
          <span className="text-xs text-muted tabular-nums">
            {loading ? " " : over ? `${formatKcal(Math.abs(left))} kcal over` : `${formatKcal(left)} kcal left`}
          </span>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-4">
        <Bar label="Protein" value={eaten.protein_g} goal={goal.protein_g} color="var(--protein)" loading={loading} />
        <Bar label="Carbs" value={eaten.carbs_g} goal={goal.carbs_g} color="var(--carbs)" loading={loading} />
        <Bar label="Fat" value={eaten.fat_g} goal={goal.fat_g} color="var(--fat)" loading={loading} />
      </div>
    </section>
  );
}

function Bar({
  label,
  value,
  goal,
  color,
  loading,
}: {
  label: string;
  value: number;
  goal: number;
  color: string;
  loading: boolean;
}) {
  const pct = !loading && goal > 0 ? Math.min(value / goal, 1) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between gap-1 text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted tabular-nums">{loading ? "–" : `${Math.round(value)}/${goal}g`}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-tile-empty">
        <div
          className="h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none"
          style={{ width: `${pct * 100}%`, background: color }}
        />
      </div>
    </div>
  );
}

function FlameIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-accent-ink" fill="currentColor" aria-hidden>
      <path d="M13 2s1 3.5-1.5 6.5S8 12 8 14.5a4 4 0 0 0 8 0c0-1.3-.5-2.4-1-3.2 1.8.6 3 2.4 3 4.7a6 6 0 0 1-12 0C6 9 13 7.5 13 2z" />
    </svg>
  );
}
