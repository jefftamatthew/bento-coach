import type { GoalPreset, Profile } from "@/lib/schema";
import { formatKcal } from "@/lib/format";
import { computeTargets, dailyKcal, GOAL_ADJUST } from "@/lib/targets";

const GOAL_SENTENCE: Record<GoalPreset, string> = {
  lose: "Losing weight takes 500 off.",
  maintain: "Maintaining keeps you there.",
  muscle: "Bulking up adds 300.",
};

const MACROS = [
  { key: "protein_g", label: "Protein", ink: "var(--protein-ink)" },
  { key: "carbs_g", label: "Carbs", ink: "var(--carbs-ink)" },
  { key: "fat_g", label: "Fat", ink: "var(--fat-ink)" },
] as const;

/** The result screen body: daily kcal, the three macro targets and how they were worked out. */
export function ProfileResult({ profile }: { profile: Profile }) {
  const targets = computeTargets(profile);
  const daily = Math.round(dailyKcal(profile) / 10) * 10;
  const raisedToFloor = targets.kcal > daily + GOAL_ADJUST[profile.goal];

  return (
    <div className="flex flex-col items-center text-center">
      <p className="mt-6 leading-none">
        <span className="block text-6xl font-bold tabular-nums">{formatKcal(targets.kcal)}</span>
        <span className="mt-2 block text-muted">kcal a day</span>
      </p>

      <dl className="mt-8 grid w-full grid-cols-3 gap-3">
        {MACROS.map((m) => (
          <div key={m.key} className="flex flex-col-reverse rounded-3xl bg-card p-4">
            <dt className="text-sm text-muted">{m.label}</dt>
            <dd className="text-2xl font-bold tabular-nums" style={{ color: m.ink }}>
              {targets[m.key]}g
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-8 max-w-xs text-pretty">
        You burn about {formatKcal(daily)} kcal a day.{" "}
        {raisedToFloor
          ? `We don't suggest going below ${formatKcal(targets.kcal)} kcal, so your target stays there.`
          : GOAL_SENTENCE[profile.goal]}
      </p>
      <p className="mt-3 max-w-xs text-sm text-muted text-pretty">
        Estimates for healthy adults. Not for pregnancy or medical diets.
      </p>
    </div>
  );
}
