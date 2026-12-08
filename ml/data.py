"""Find UEC-Food256, collect the photos for each class, and split them 80/10/10.

UEC-Food256 photos often show a whole tray, and each category folder has a
`bb_info.txt` with the box around that dish. Cropping to the box teaches the
model what the dish itself looks like.
"""

import difflib
import glob
import os
import random
import re
from dataclasses import dataclass
from pathlib import Path

from config import CLASSES, EXTRA_ONLY_CLASSES, OTHER_KEY, Settings

IMAGE_EXTS = ("jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG")

# One training item: (image path, bounding box or None, label index).
Item = tuple[str, tuple[int, int, int, int] | None, int]


@dataclass
class Uec:
    root: Path
    names: dict[int, str]  # category id -> name


def find_uec(data_root: str) -> Uec:
    cat_files = glob.glob(os.path.join(data_root, "**", "category.txt"), recursive=True)
    assert cat_files, f"UEC-Food256 not found under {data_root}. On Kaggle, add it with 'Add Input' and search 'uecfood256'."
    root = Path(cat_files[0]).parent
    print("UEC-Food256 at", root)

    names = {}
    for line in open(cat_files[0], encoding="utf-8", errors="ignore"):
        parts = re.split(r"\t+|\s{2,}", line.strip(), maxsplit=1)
        if len(parts) == 2 and parts[0].isdigit():
            names[int(parts[0])] = parts[1].strip().lower()
    print(len(names), "UEC categories")
    return Uec(root, names)


def match_classes(uec: Uec) -> dict[str, list[int]]:
    """Maps each class key to its UEC category ids, with a 'did you mean' hint for names it can't find."""
    name_to_id = {n: i for i, n in uec.names.items()}
    class_to_ids = {}
    for key, names in CLASSES.items():
        ids = [name_to_id[n] for n in names if n in name_to_id]
        for n in (n for n in names if n not in name_to_id):
            close = difflib.get_close_matches(n, name_to_id.keys(), n=3, cutoff=0.6)
            print(f"  ! '{n}' not in UEC-Food256" + (f" (did you mean {close}?)" if close else ""))
        class_to_ids[key] = ids
        print(f"{key:20s} <- {[uec.names[i] for i in ids]}")
    used = {i for ids in class_to_ids.values() for i in ids}
    print(len(uec.names) - len(used), "other UEC categories go into the 'other' class")
    return class_to_ids


def read_boxes(folder: Path) -> dict[str, list[tuple[int, int, int, int]]]:
    boxes = {}
    f = folder / "bb_info.txt"
    if f.exists():
        for line in open(f, encoding="utf-8", errors="ignore"):
            p = line.split()
            if len(p) == 5 and all(x.lstrip("-").isdigit() for x in p):
                boxes.setdefault(p[0], []).append(tuple(int(x) for x in p[1:]))
    return boxes


def collect_samples(uec: Uec, class_to_ids: dict[str, list[int]], s: Settings) -> dict[str, list]:
    """Returns class key -> list of (path, box or None), shuffled and capped."""
    samples = {}
    for key, ids in class_to_ids.items():
        for cid in ids:
            folder = uec.root / str(cid)
            boxes = read_boxes(folder)
            for img in sorted(folder.glob("*.jpg")):
                for box in boxes.get(img.stem, [None]):
                    samples.setdefault(key, []).append((str(img), box))

    # "other": a few photos from every unused UEC category, cropped to that dish's box.
    # Photos that also appear in one of our classes' folders are left out (they show our dishes too).
    used = {i for ids in class_to_ids.values() for i in ids}
    our_photos = {Path(p).name for k in CLASSES for p, _ in samples.get(k, [])}
    for cid in sorted(set(uec.names) - used):
        folder = uec.root / str(cid)
        boxes = read_boxes(folder)
        imgs = [p for p in sorted(folder.glob("*.jpg")) if p.name not in our_photos]
        random.shuffle(imgs)
        for img in imgs[: s.other_per_category]:
            samples.setdefault(OTHER_KEY, []).append((str(img), boxes.get(img.stem, [None])[0]))

    # Your own photo folders: <data_root>/<any dataset>/**/<class_key>/*.jpg
    # (a folder named "other" works too: photos of food the model shouldn't guess, e.g. from your campus)
    known = set(CLASSES) | set(EXTRA_ONLY_CLASSES) | {OTHER_KEY}
    for d in glob.glob(os.path.join(s.data_root, "**", ""), recursive=True):
        key = Path(d).name
        if key in known and not str(Path(d)).startswith(str(uec.root)):
            imgs = [p for ext in IMAGE_EXTS for p in glob.glob(os.path.join(d, f"*.{ext}"))]
            samples.setdefault(key, []).extend((p, None) for p in imgs)
            print(f"own photos: {len(imgs):4d} for {key}")

    for key in list(samples):
        random.shuffle(samples[key])
        samples[key] = samples[key][: s.other_max if key == OTHER_KEY else s.max_per_class]
        if len(samples[key]) < s.min_images:
            print(f"skip {key}: only {len(samples[key])} images")
            del samples[key]

    print(f"\n{len(samples)} classes, {sum(map(len, samples.values()))} images")
    for k in sorted(samples):
        print(f"  {k:20s} {len(samples[k])}")
    return samples


def split(samples: dict[str, list], labels: list[str]) -> tuple[list[Item], list[Item], list[Item]]:
    """80 / 10 / 10 per class, so every class appears in validation and test."""
    train, val, test = [], [], []
    for li, key in enumerate(labels):
        items = [(p, b, li) for p, b in samples[key]]
        n = len(items)
        n_test, n_val = max(1, n // 10), max(1, n // 10)
        test += items[:n_test]
        val += items[n_test : n_test + n_val]
        train += items[n_test + n_val :]
    print(len(train), "train /", len(val), "val /", len(test), "test")
    return train, val, test
