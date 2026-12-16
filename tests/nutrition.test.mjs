import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, MENU, searchMenu } from "../lib/local/nutrition.ts";

test("every food is on the menu exactly once", () => {
  const onMenu = MENU.flatMap((g) => g.keys);
  assert.deepEqual([...onMenu].sort(), Object.keys(FOODS).sort());
  assert.equal(new Set(onMenu).size, onMenu.length);
});

test("kcal roughly matches the macros (4/4/9 rule)", () => {
  for (const [key, f] of Object.entries(FOODS)) {
    const fromMacros = f.protein_g * 4 + f.carbs_g * 4 + f.fat_g * 9;
    assert.ok(Math.abs(fromMacros - f.kcal) / f.kcal < 0.12, `${key}: ${f.kcal} kcal vs ${fromMacros} from macros`);
  }
});

test("breakfast group holds the breakfast-shop classics", () => {
  const breakfast = MENU.find((g) => g.id === "breakfast").keys;
  for (const k of ["egg_crepe", "rice_ball", "soy_milk", "sesame_flatbread", "crullers"]) assert.ok(breakfast.includes(k), k);
});

test("search matches English and Chinese names, case-insensitive", () => {
  assert.deepEqual(searchMenu("蛋餅").flatMap((g) => g.keys), ["egg_crepe"]);
  assert.deepEqual(searchMenu("SOY").flatMap((g) => g.keys), ["soy_milk"]);
  assert.ok(searchMenu("noodle").every((g) => g.keys.length > 0));
  assert.equal(searchMenu("pizza").length, 0);
  assert.equal(searchMenu("  ").length, MENU.length);
});
