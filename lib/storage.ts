import type { Goal, GoalPreset, Meal, Profile } from "./schema";
import { computeTargets } from "./targets";

const MEALS_KEY = "bento-coach:meals";
const GOAL_KEY = "bento-coach:goal";
const ENGINE_KEY = "bento-coach:engine";
const PROFILE_KEY = "bento-coach:profile";

/** Which recognizer the scan page uses: Claude via the API route, or the locally trained model. */
export type Engine = "claude" | "local";

export function getEngine(): Engine {
  return read<Engine>(ENGINE_KEY, "claude") === "local" ? "local" : "claude";
}

export function setEngine(engine: Engine) {
  write(ENGINE_KEY, engine);
}

/** Daily targets used until the user saves a profile. */
export const DEFAULT_GOAL: Goal = { preset: "maintain", kcal: 2100, protein_g: 90, carbs_g: 260, fat_g: 70 };

export const GOAL_PRESETS: Record<GoalPreset, Goal & { label: string }> = {
  lose: { preset: "lose", label: "Lose weight", kcal: 1700, protein_g: 110, carbs_g: 180, fat_g: 55 },
  maintain: { ...DEFAULT_GOAL, label: "Maintain" },
  muscle: { preset: "muscle", label: "Build muscle", kcal: 2500, protein_g: 150, carbs_g: 300, fat_g: 75 },
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // storage full or blocked: the app still works for this session
    return false;
  }
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A `YYYY-MM-DD` key that is a real date and not in the future, or null. */
export function parseDay(value: string | null | undefined): string | null {
  if (!value || !DAY_RE.test(value)) return null;
  const d = dayToDate(value);
  if (Number.isNaN(d.getTime()) || todayKey(d) !== value) return null;
  return value <= todayKey() ? value : null;
}

/** Local midnight of a `YYYY-MM-DD` key. */
export function dayToDate(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(day: string, n: number): string {
  const d = dayToDate(day);
  d.setDate(d.getDate() + n);
  return todayKey(d);
}

type MealsByDay = Record<string, Meal[]>;

/** Days that have at least one meal logged. */
export function daysWithMeals(): Set<string> {
  const all = read<MealsByDay>(MEALS_KEY, {});
  return new Set(Object.keys(all).filter((d) => all[d]?.length));
}

export function getMeal(id: string, day = todayKey()): Meal | undefined {
  return getMeals(day).find((m) => m.id === id);
}

export function updateMeal(id: string, day: string, patch: Partial<Omit<Meal, "id">>) {
  const all = read<MealsByDay>(MEALS_KEY, {});
  all[day] = (all[day] ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m));
  write(MEALS_KEY, all);
}

export function getMeals(day = todayKey()): Meal[] {
  return read<MealsByDay>(MEALS_KEY, {})[day] ?? [];
}

export function addMeal(meal: Meal, day = todayKey()) {
  const all = read<MealsByDay>(MEALS_KEY, {});
  all[day] = [...(all[day] ?? []), meal];
  if (write(MEALS_KEY, all)) return;
  // Storage is full: the photo is the big part, so keep the meal without it rather than losing it.
  all[day] = [...all[day].slice(0, -1), { ...meal, thumbnail: undefined }];
  write(MEALS_KEY, all);
}

export function deleteMeal(id: string, day = todayKey()) {
  const all = read<MealsByDay>(MEALS_KEY, {});
  all[day] = (all[day] ?? []).filter((m) => m.id !== id);
  write(MEALS_KEY, all);
}

export function clearDay(day = todayKey()) {
  const all = read<MealsByDay>(MEALS_KEY, {});
  delete all[day];
  write(MEALS_KEY, all);
}

export function getGoal(): Goal {
  return read<Goal>(GOAL_KEY, DEFAULT_GOAL);
}

export function setGoal(goal: Goal) {
  write(GOAL_KEY, goal);
}

const GOALS: string[] = ["lose", "maintain", "muscle"];
const SEXES: string[] = ["female", "male"];
const ACTIVITIES: string[] = ["sedentary", "light", "moderate", "active"];

/** The saved profile, or null when none is stored or the stored value is unusable. */
export function getProfile(): Profile | null {
  const p = read<Partial<Profile> | null>(PROFILE_KEY, null);
  if (
    !p ||
    typeof p !== "object" ||
    !GOALS.includes(p.goal as string) ||
    !SEXES.includes(p.sex as string) ||
    !ACTIVITIES.includes(p.activity as string) ||
    !Number.isFinite(p.age) ||
    !Number.isFinite(p.height_cm) ||
    !Number.isFinite(p.weight_kg)
  ) {
    return null;
  }
  return p as Profile;
}

/** Saves the profile and the daily targets computed from it. */
export function setProfile(profile: Profile) {
  write(PROFILE_KEY, profile);
  setGoal(computeTargets(profile));
}

const ONBOARDED_KEY = "bento-coach:onboarded";

/** True once the welcome slides have been finished or skipped. */
export function hasOnboarded(): boolean {
  return read<boolean>(ONBOARDED_KEY, false);
}

export function setOnboarded() {
  write(ONBOARDED_KEY, true);
}
