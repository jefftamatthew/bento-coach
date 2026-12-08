"""Train the Bento Coach food classifier from start to finish.

Does the same as train_food_classifier.ipynb: finds UEC-Food256 (and your own photo
folders), fine-tunes a pretrained EfficientNet, prints test results, saves the charts,
and exports food-classifier.onnx + labels.json in bento_model.zip.

On Kaggle (defaults):    python train_food_classifier.py
Elsewhere:               python train_food_classifier.py --data-root ./data --out-dir ./out
"""

import argparse
import os
import random

import torch

from config import OTHER_KEY, Settings
from data import collect_samples, find_uec, match_classes, split
from export_onnx import export, write_labels, zip_export
from model import build_model, make_loaders
from report import save_charts, summarize
from train import evaluate, fit


def parse_args() -> Settings:
    d = Settings()
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data-root", default=d.data_root, help="folder searched for UEC-Food256 and your own photos")
    p.add_argument("--out-dir", default=d.out_dir, help="where best.pt, export/ and bento_model.zip go")
    p.add_argument("--model", dest="model_name", default=d.model_name,
                   choices=["efficientnet_b2", "efficientnet_b0", "mobilenet_v3_large"])
    p.add_argument("--epochs", type=int, default=d.epochs)
    p.add_argument("--batch-size", type=int, default=d.batch_size)
    p.add_argument("--num-workers", type=int, default=d.num_workers)
    p.add_argument("--seed", type=int, default=d.seed)
    return Settings(**vars(p.parse_args()))


def main(s: Settings) -> None:
    random.seed(s.seed)
    os.makedirs(s.out_dir, exist_ok=True)
    export_dir = os.path.join(s.out_dir, "export")

    # 1. Data
    uec = find_uec(s.data_root)
    samples = collect_samples(uec, match_classes(uec), s)
    labels = sorted(samples)
    other_index = labels.index(OTHER_KEY)
    train, val, test = split(samples, labels)
    loaders = make_loaders(train, val, test, other_index, s)

    # 2. Train
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print("device:", device)
    model = build_model(s.model_name, len(labels)).to(device)
    history = fit(model, loaders, train, len(labels), device, s)

    # 3. Test results
    test_acc, test_top3, preds, trues = evaluate(model, loaders["test"], device, len(labels))
    print(f"TEST accuracy {test_acc:.1%}   top-3 accuracy {test_top3:.1%}   ({len(test)} images)")
    per_class = summarize(preds, trues, labels, other_index)
    save_charts(preds, trues, labels, test_acc, history, export_dir)

    # 4. Export for the app
    export(model, export_dir, s)
    write_labels(export_dir, labels, {
        "test_acc": test_acc, "test_top3": test_top3, "test_images": len(test),
        "train_images": len(train), "per_class": per_class, "history": history,
    }, s)
    print("Done:", zip_export(export_dir, s.out_dir))


if __name__ == "__main__":
    main(parse_args())
