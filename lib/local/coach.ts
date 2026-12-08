import type { Analysis, Dish, GoalPreset, Macros, Suggestion } from "../schema";
import { foodInfo, type FoodTag } from "./nutrition";

export type Prediction = { key: string; prob: number };

type Budget = { goal: Macros; eatenToday: Macros; preset?: GoalPreset };

const has = (tags: FoodTag[], t: FoodTag) => tags.includes(t);

/** Rule-based stand-in for Claude's coaching: same result shape, built from the nutrition table. */
export function buildLocalAnalysis(top: Prediction, budget: Budget): Analysis {
  const info = foodInfo(top.key);
  const dish: Dish = {
    name: info.name,
    local_name: info.local_name,
    portion: info.portion,
    kcal: info.kcal,
    protein_g: info.protein_g,
    carbs_g: info.carbs_g,
    fat_g: info.fat_g,
    confidence: top.prob >= 0.7 ? "high" : top.prob >= 0.4 ? "medium" : "low",
  };

  const remaining: Macros = {
    kcal: budget.goal.kcal - budget.eatenToday.kcal,
    protein_g: budget.goal.protein_g - budget.eatenToday.protein_g,
    carbs_g: budget.goal.carbs_g - budget.eatenToday.carbs_g,
    fat_g: budget.goal.fat_g - budget.eatenToday.fat_g,
  };

  return {
    is_food: true,
    meal_name: info.local_name ? `${info.name} (${info.local_name})` : info.name,
    dishes: [dish],
    verdict: verdict(dish, remaining),
    suggestions: suggestions(top.key, dish, remaining, budget.preset),
  };
}

function verdict(d: Dish, remaining: Macros): string {
  if (d.kcal === 0) return "My model knows this dish but the app has no nutrition data for it yet.";
  const proteinShare = (d.protein_g * 4) / d.kcal;
  const fatShare = (d.fat_g * 9) / d.kcal;
  const carbShare = (d.carbs_g * 4) / d.kcal;

  const notes: string[] = [];
  if (proteinShare >= 0.25) notes.push("good protein");
  else if (proteinShare < 0.12) notes.push("low on protein");
  if (fatShare >= 0.45) notes.push("heavy on oil");
  else if (carbShare >= 0.6) notes.push("mostly carbs");
  const text = notes.length ? notes.join(", ") : "a fairly balanced choice";
  const first = text.charAt(0).toUpperCase() + text.slice(1);

  const over = Math.round(d.kcal - remaining.kcal);
  if (over > 0) return `${first}. This takes you about ${over} kcal over today's goal.`;
  return `${first}. Fits today's budget with ${Math.round(remaining.kcal - d.kcal)} kcal to spare.`;
}

function suggestions(key: string, d: Dish, remaining: Macros, preset?: GoalPreset): Suggestion[] {
  const { tags } = foodInfo(key);
  const overBudget = d.kcal > remaining.kcal;
  // Same "low on protein" test as the verdict, plus room left in today's protein goal.
  const proteinShare = d.kcal ? (d.protein_g * 4) / d.kcal : 0;
  const lowProtein = (d.protein_g < 15 || proteinShare < 0.12) && remaining.protein_g - d.protein_g > 20;
  const cuts: Suggestion[] = [];
  const adds: Suggestion[] = [];

  if (has(tags, "sweet-drink")) {
    cuts.push({
      action: "Order it 微糖 with no pearls next time",
      reason: "Sugar and tapioca pearls are most of the drink's calories.",
      delta: { kcal: -290, protein_g: 0, carbs_g: -70, fat_g: 0 },
    });
  }
  if (has(tags, "rice")) {
    cuts.push({
      action: "Ask for half rice (飯少)",
      reason: "Cuts a big chunk of carbs while the toppings keep you full.",
      delta: { kcal: -140, protein_g: -3, carbs_g: -31, fat_g: 0 },
    });
  }
  if (has(tags, "fried")) {
    cuts.push({
      action: "Peel off most of the fried batter or skin",
      reason: "Most of the oil sits in the coating; the filling keeps the protein.",
      delta: { kcal: -Math.round(d.kcal * 0.25), protein_g: -2, carbs_g: -Math.round(d.carbs_g * 0.3), fat_g: -Math.round(d.fat_g * 0.4) },
    });
  }
  if (has(tags, "noodles") && overBudget) {
    cuts.push({
      action: "Leave about a third of the noodles",
      reason: "Noodles are most of the calories; you keep the meat and toppings.",
      delta: { kcal: -Math.round(d.carbs_g * 4 * 0.33), protein_g: -2, carbs_g: -Math.round(d.carbs_g * 0.33), fat_g: 0 },
    });
  }
  if (has(tags, "soup")) {
    cuts.push({
      action: "Leave most of the broth",
      reason: "The broth carries a lot of salt and some fat.",
      delta: { kcal: -40, protein_g: 0, carbs_g: -2, fat_g: -4 },
    });
  }

  if (lowProtein) {
    adds.push({
      action: "Add a braised egg (滷蛋)",
      reason: "Cheap, sold at most stalls, and adds easy protein.",
      delta: { kcal: 80, protein_g: 7, carbs_g: 1, fat_g: 5 },
    });
  }
  if (!has(tags, "veg") && !has(tags, "sweet-drink")) {
    adds.push({
      action: "Add a side of blanched greens (燙青菜)",
      reason: "Fiber and volume for very few calories, so the meal keeps you full longer.",
      delta: { kcal: 60, protein_g: 2, carbs_g: 5, fat_g: 3 },
    });
  }
  if (lowProtein && remaining.kcal - d.kcal > 200) {
    adds.push({
      action: "Have unsweetened soy milk (無糖豆漿) with it",
      reason: "More protein without added sugar.",
      delta: { kcal: 130, protein_g: 12, carbs_g: 6, fat_g: 6 },
    });
  }

  // Over budget or losing weight: cuts first. Otherwise lead with what's missing.
  const ordered = overBudget || preset === "lose" ? [...cuts, ...adds] : [...adds, ...cuts];
  return ordered.slice(0, 2);
}
