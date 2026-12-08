import test from "node:test";
import assert from "node:assert/strict";
import { restingKcal, computeTargets } from "../lib/targets.ts";

const male = {
  goal: "maintain",
  sex: "male",
  age: 25,
  height_cm: 180,
  weight_kg: 80,
  activity: "moderate",
};

test("Mifflin-St Jeor resting kcal", () => {
  assert.equal(restingKcal(male), 1805);
});

test("maintain targets for an active male", () => {
  assert.deepEqual(computeTargets(male), {
    preset: "maintain",
    kcal: 2800,
    protein_g: 128,
    fat_g: 78,
    carbs_g: 397,
  });
});

test("lose subtracts 500 kcal and raises protein", () => {
  const t = computeTargets({ ...male, goal: "lose" });
  assert.equal(t.kcal, 2300);
  assert.equal(t.protein_g, 160);
});

test("muscle adds 300 kcal and raises protein", () => {
  const t = computeTargets({ ...male, goal: "muscle" });
  assert.equal(t.kcal, 3100);
  assert.equal(t.protein_g, 160);
});

test("kcal never drops below the female floor", () => {
  const t = computeTargets({
    goal: "lose",
    sex: "female",
    age: 60,
    height_cm: 150,
    weight_kg: 45,
    activity: "sedentary",
  });
  assert.equal(t.kcal, 1200);
});

test("results are finite, non-negative and keep the preset", () => {
  for (const goal of ["lose", "maintain", "muscle"]) {
    const t = computeTargets({ ...male, goal });
    assert.equal(t.preset, goal);
    for (const k of ["kcal", "protein_g", "carbs_g", "fat_g"]) {
      assert.ok(Number.isFinite(t[k]) && t[k] >= 0, k);
    }
  }
});
