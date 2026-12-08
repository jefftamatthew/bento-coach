"""Settings for training the Bento Coach food classifier.

`CLASSES` decides what the model learns. Each key maps to one or more category
names in UEC-Food256 (several names are merged into one class).

The keys must match `lib/local/nutrition.ts` in the app, because that's where
calories and macros come from. If you add a class here, add its nutrition there too.
"""

from dataclasses import dataclass

CLASSES = {
    # key                 UEC-Food256 category names (lowercase)
    "beef_noodle_soup":   ["beef noodle soup", "beef noodle"],
    "minced_pork_rice":   ["minced pork rice"],
    "fish_ball_soup":     ["fish ball soup"],
    "oyster_omelette":    ["oyster omelette"],
    "glutinous_oil_rice": ["glutinous oil rice"],
    "turnip_cake":        ["trunip pudding", "turnip pudding"],
    "stinky_tofu":        ["stinky tofu"],
    "xiao_long_bao":      ["xiao long bao"],
    "dumplings":          ["jiaozi"],
    "steamed_bun":        ["steamed meat dumpling"],
    "fried_rice":         ["fried rice"],
    "fried_noodles":      ["fried noodle", "chow mein"],
    "zha_jiang_mian":     ["zha jiang mian"],
    "wonton_soup":        ["wonton soup"],
    "hot_sour_soup":      ["hot & sour soup"],
    "fried_chicken":      ["fried chicken"],
    "pork_cutlet":        ["pork cutlet", "pork loin cutlet"],
    "three_cup_chicken":  ["three cup chicken"],
    "kung_pao_chicken":   ["kung pao chicken"],
    "roast_duck_rice":    ["rice with roast duck", "roast duck"],
    "stir_fried_greens":  ["sauteed vegetables", "stir-fried mixed vegetables", "sauteed spinach"],
    "fried_egg":          ["egg sunny-side up"],
    "crullers":           ["crullers"],
    "white_rice":         ["rice"],
}

# Classes that only come from your own photo folders (not in UEC-Food256).
EXTRA_ONLY_CLASSES = ["bubble_milk_tea", "chicken_leg_bento"]

# Every UEC-Food256 dish not used above becomes one "other" class, so the model
# can answer "not one of my dishes" instead of forcing a wrong guess.
OTHER_KEY = "other"

# ImageNet normalization, used by the pretrained weights and by the app.
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]


@dataclass
class Settings:
    data_root: str = "/kaggle/input"      # searched for UEC-Food256 and your own photo folders
    out_dir: str = "/kaggle/working"      # best.pt, export/ and bento_model.zip go here
    model_name: str = "efficientnet_b2"   # or "efficientnet_b0" (16 MB, faster, a bit less accurate)
    epochs: int = 15
    batch_size: int = 48
    num_workers: int = 4
    other_per_category: int = 8           # photos taken from each unused UEC category
    other_max: int = 1600
    min_images: int = 30                  # classes with fewer images are skipped
    max_per_class: int = 800              # cap big classes so they don't dominate
    seed: int = 42

    @property
    def img_size(self) -> int:
        return 260 if self.model_name == "efficientnet_b2" else 224

    @property
    def resize(self) -> int:
        return int(self.img_size * 256 / 224)
