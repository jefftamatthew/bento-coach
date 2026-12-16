import type { Macros } from "../schema";

/**
 * Nutrition for each class the local model can predict, for one typical Taiwanese serving.
 * Keys must match CLASSES / EXTRA_ONLY_CLASSES in ml/train_food_classifier.ipynb.
 *
 * Values are rounded estimates for a typical serving, cross-check with the
 * Taiwan FDA food nutrient database (衛福部食藥署 食品營養成分資料庫) before relying on them.
 */
export type FoodInfo = Macros & {
  name: string;
  local_name: string;
  portion: string;
  tags: FoodTag[];
};

export type FoodTag =
  | "rice" // a big part of it is white rice
  | "noodles"
  | "soup" // salty broth you can leave behind
  | "fried" // deep-fried batter or skin
  | "veg" // counts as a vegetable side
  | "protein" // mainly a protein dish
  | "drink"
  | "sweetened" // comes sweetened by default; 無糖 / 微糖 is usually an option
  | "sweet-drink"; // bubble tea: sugar plus tapioca pearls

export const FOODS: Record<string, FoodInfo> = {
  beef_noodle_soup: { name: "Beef noodle soup", local_name: "牛肉麵", portion: "1 bowl", kcal: 600, protein_g: 32, carbs_g: 70, fat_g: 20, tags: ["noodles", "soup"] },
  minced_pork_rice: { name: "Braised pork rice", local_name: "滷肉飯", portion: "1 small bowl (~200g)", kcal: 420, protein_g: 11, carbs_g: 58, fat_g: 16, tags: ["rice"] },
  fish_ball_soup: { name: "Fish ball soup", local_name: "魚丸湯", portion: "1 bowl, 3 fish balls", kcal: 110, protein_g: 8, carbs_g: 8, fat_g: 5, tags: ["soup"] },
  oyster_omelette: { name: "Oyster omelette", local_name: "蚵仔煎", portion: "1 plate", kcal: 450, protein_g: 15, carbs_g: 45, fat_g: 23, tags: ["fried"] },
  glutinous_oil_rice: { name: "Glutinous oil rice", local_name: "油飯", portion: "1 bowl (~200g)", kcal: 480, protein_g: 12, carbs_g: 70, fat_g: 16, tags: ["rice"] },
  turnip_cake: { name: "Pan-fried turnip cake", local_name: "蘿蔔糕", portion: "2 slices", kcal: 280, protein_g: 5, carbs_g: 40, fat_g: 11, tags: [] },
  stinky_tofu: { name: "Fried stinky tofu", local_name: "臭豆腐", portion: "1 plate with pickled cabbage", kcal: 380, protein_g: 20, carbs_g: 18, fat_g: 26, tags: ["fried", "protein"] },
  xiao_long_bao: { name: "Soup dumplings", local_name: "小籠包", portion: "8 pieces", kcal: 400, protein_g: 20, carbs_g: 40, fat_g: 18, tags: [] },
  dumplings: { name: "Boiled dumplings", local_name: "水餃", portion: "10 pieces", kcal: 500, protein_g: 22, carbs_g: 55, fat_g: 20, tags: [] },
  steamed_bun: { name: "Pork bun", local_name: "肉包", portion: "1 bun", kcal: 280, protein_g: 11, carbs_g: 38, fat_g: 9, tags: [] },
  fried_rice: { name: "Fried rice", local_name: "炒飯", portion: "1 plate", kcal: 650, protein_g: 18, carbs_g: 85, fat_g: 25, tags: ["rice"] },
  fried_noodles: { name: "Fried noodles", local_name: "炒麵", portion: "1 plate", kcal: 600, protein_g: 16, carbs_g: 80, fat_g: 23, tags: ["noodles"] },
  zha_jiang_mian: { name: "Noodles with meat sauce", local_name: "炸醬麵", portion: "1 bowl", kcal: 550, protein_g: 20, carbs_g: 75, fat_g: 18, tags: ["noodles"] },
  wonton_soup: { name: "Wonton soup", local_name: "餛飩湯", portion: "1 bowl, 8 wontons", kcal: 300, protein_g: 15, carbs_g: 30, fat_g: 12, tags: ["soup"] },
  hot_sour_soup: { name: "Hot and sour soup", local_name: "酸辣湯", portion: "1 bowl", kcal: 150, protein_g: 8, carbs_g: 15, fat_g: 6, tags: ["soup"] },
  fried_chicken: { name: "Fried chicken", local_name: "炸雞", portion: "1 serving (~200g)", kcal: 520, protein_g: 32, carbs_g: 22, fat_g: 34, tags: ["fried", "protein"] },
  pork_cutlet: { name: "Fried pork chop", local_name: "炸排骨", portion: "1 piece", kcal: 400, protein_g: 25, carbs_g: 18, fat_g: 25, tags: ["fried", "protein"] },
  three_cup_chicken: { name: "Three-cup chicken", local_name: "三杯雞", portion: "1 plate", kcal: 450, protein_g: 32, carbs_g: 10, fat_g: 30, tags: ["protein"] },
  kung_pao_chicken: { name: "Kung pao chicken", local_name: "宮保雞丁", portion: "1 plate", kcal: 430, protein_g: 30, carbs_g: 18, fat_g: 26, tags: ["protein"] },
  roast_duck_rice: { name: "Roast duck rice", local_name: "烤鴨飯", portion: "1 box", kcal: 750, protein_g: 30, carbs_g: 85, fat_g: 30, tags: ["rice", "protein"] },
  stir_fried_greens: { name: "Stir-fried greens", local_name: "炒青菜", portion: "1 side (~100g)", kcal: 80, protein_g: 2, carbs_g: 6, fat_g: 6, tags: ["veg"] },
  fried_egg: { name: "Fried egg", local_name: "荷包蛋", portion: "1 egg", kcal: 100, protein_g: 6, carbs_g: 1, fat_g: 8, tags: ["protein"] },
  crullers: { name: "Fried dough stick", local_name: "油條", portion: "1 stick", kcal: 230, protein_g: 5, carbs_g: 28, fat_g: 11, tags: ["fried"] },
  white_rice: { name: "White rice", local_name: "白飯", portion: "1 bowl (~200g)", kcal: 280, protein_g: 5, carbs_g: 62, fat_g: 1, tags: ["rice"] },
  // Only learned from your own photos (see ml/README.md).
  bubble_milk_tea: { name: "Bubble milk tea", local_name: "珍珠奶茶", portion: "1 large cup (700ml), regular sugar", kcal: 520, protein_g: 4, carbs_g: 92, fat_g: 15, tags: ["sweet-drink", "drink"] },
  chicken_leg_bento: { name: "Fried chicken leg bento", local_name: "雞腿便當", portion: "1 box with rice and 3 sides", kcal: 950, protein_g: 46, carbs_g: 100, fat_g: 40, tags: ["rice", "fried", "protein", "veg"] },
  // Breakfast-shop (早餐店) items. My model can't recognize these yet; they're picked from the menu.
  egg_crepe: { name: "Egg crepe", local_name: "蛋餅", portion: "1 roll", kcal: 250, protein_g: 9, carbs_g: 28, fat_g: 11, tags: [] },
  rice_ball: { name: "Sticky rice roll", local_name: "飯糰", portion: "1 roll with pork floss and 油條", kcal: 500, protein_g: 13, carbs_g: 75, fat_g: 16, tags: ["rice"] },
  soy_milk: { name: "Soy milk, sweetened", local_name: "豆漿", portion: "1 cup (~450ml)", kcal: 200, protein_g: 12, carbs_g: 24, fat_g: 6, tags: ["drink", "sweetened", "protein"] },
  rice_milk: { name: "Peanut rice milk", local_name: "米漿", portion: "1 cup (~450ml)", kcal: 300, protein_g: 5, carbs_g: 50, fat_g: 9, tags: ["drink", "sweetened"] },
  sesame_flatbread: { name: "Sesame flatbread", local_name: "燒餅", portion: "1 piece", kcal: 250, protein_g: 6, carbs_g: 35, fat_g: 9, tags: [] },
  ham_egg_sandwich: { name: "Ham and egg sandwich", local_name: "火腿蛋三明治", portion: "1 sandwich", kcal: 330, protein_g: 14, carbs_g: 30, fat_g: 17, tags: [] },
  pork_burger: { name: "Breakfast pork burger", local_name: "豬肉堡", portion: "1 burger", kcal: 400, protein_g: 16, carbs_g: 38, fat_g: 20, tags: [] },
  iron_plate_noodles: { name: "Iron-plate noodles with egg", local_name: "鐵板麵", portion: "1 plate, black pepper sauce", kcal: 550, protein_g: 15, carbs_g: 70, fat_g: 22, tags: ["noodles"] },
  peanut_thick_toast: { name: "Thick toast, peanut butter", local_name: "花生厚片", portion: "1 thick slice", kcal: 380, protein_g: 9, carbs_g: 45, fat_g: 18, tags: [] },
  scallion_pancake: { name: "Scallion pancake", local_name: "蔥抓餅", portion: "1 piece", kcal: 350, protein_g: 7, carbs_g: 40, fat_g: 18, tags: [] },
  breakfast_milk_tea: { name: "Breakfast-shop milk tea", local_name: "奶茶", portion: "1 large cup (~500ml)", kcal: 220, protein_g: 3, carbs_g: 38, fat_g: 6, tags: ["drink", "sweetened"] },
};

export type MenuGroup = { id: string; label: string; keys: string[] };

/** Every food in FOODS, grouped the way people order, for picking a dish by hand. Each key appears once. */
export const MENU: MenuGroup[] = [
  {
    id: "breakfast",
    label: "Breakfast",
    keys: [
      "egg_crepe", "rice_ball", "soy_milk", "rice_milk", "sesame_flatbread", "crullers", "ham_egg_sandwich",
      "pork_burger", "peanut_thick_toast", "scallion_pancake", "iron_plate_noodles", "turnip_cake", "steamed_bun",
      "fried_egg", "breakfast_milk_tea",
    ],
  },
  {
    id: "rice-noodles",
    label: "Rice & noodles",
    keys: [
      "minced_pork_rice", "chicken_leg_bento", "roast_duck_rice", "fried_rice", "glutinous_oil_rice", "white_rice",
      "beef_noodle_soup", "zha_jiang_mian", "fried_noodles",
    ],
  },
  {
    id: "mains",
    label: "Mains & sides",
    keys: ["pork_cutlet", "fried_chicken", "three_cup_chicken", "kung_pao_chicken", "xiao_long_bao", "dumplings", "stir_fried_greens"],
  },
  { id: "soups", label: "Soups", keys: ["wonton_soup", "fish_ball_soup", "hot_sour_soup"] },
  { id: "snacks", label: "Snacks & drinks", keys: ["stinky_tofu", "oyster_omelette", "bubble_milk_tea"] },
];

/** MENU filtered to foods whose English or Chinese name contains `query`. Empty groups are dropped. */
export function searchMenu(query: string): MenuGroup[] {
  const q = query.trim().toLowerCase();
  if (!q) return MENU;
  return MENU.map((g) => ({
    ...g,
    keys: g.keys.filter((k) => {
      const f = FOODS[k];
      return f.name.toLowerCase().includes(q) || f.local_name.includes(q);
    }),
  })).filter((g) => g.keys.length > 0);
}

/** Info for a predicted label, or a placeholder if the app has no nutrition for it yet. */
export function foodInfo(key: string): FoodInfo {
  return (
    FOODS[key] ?? {
      name: key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
      local_name: "",
      portion: "1 serving (no nutrition data yet)",
      kcal: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
      tags: [],
    }
  );
}
