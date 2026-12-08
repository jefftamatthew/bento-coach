import type { Activity, Goal, GoalPreset, Profile } from "./schema";

export const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const GOAL_ADJUST: Record<GoalPreset, number> = {
  lose: -500,
  maintain: 0,
  muscle: 300,
};

const PROTEIN_G_PER_KG: Record<GoalPreset, number> = {
  lose: 2.0,
  maintain: 1.6,
  muscle: 2.0,
};

const KCAL_FLOOR = { female: 1200, male: 1500 } as const;
const FAT_SHARE = 0.25;

/** Mifflin-St Jeor resting energy expenditure, kcal/day. */
export function restingKcal(p: Profile): number {
  const base = 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age;
  return base + (p.sex === "male" ? 5 : -161);
}

/** Resting energy times activity factor, unrounded. */
export function dailyKcal(p: Profile): number {
  return restingKcal(p) * ACTIVITY_FACTOR[p.activity];
}

export function computeTargets(p: Profile): Goal {
  const adjusted = Math.round((dailyKcal(p) + GOAL_ADJUST[p.goal]) / 10) * 10;
  const kcal = Math.max(KCAL_FLOOR[p.sex], adjusted);
  const protein_g = Math.round(PROTEIN_G_PER_KG[p.goal] * p.weight_kg);
  const fat_g = Math.round((kcal * FAT_SHARE) / 9);
  const carbs_g = Math.max(
    0,
    Math.round((kcal - protein_g * 4 - fat_g * 9) / 4),
  );
  return { preset: p.goal, kcal, protein_g, carbs_g, fat_g };
}
