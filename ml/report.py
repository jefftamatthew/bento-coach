"""Test-set results and the two charts for the report."""

import os

import matplotlib

matplotlib.use("Agg")  # save files only; works without a screen
import matplotlib.pyplot as plt
import numpy as np


def summarize(preds: list[int], trues: list[int], labels: list[str], other_index: int) -> dict[str, float]:
    """Prints how the model does on our dishes and on 'other', and returns accuracy per class."""
    known = [(t, p) for t, p in zip(trues, preds) if t != other_index]
    other_rows = [(t, p) for t, p in zip(trues, preds) if t == other_index]
    print(f"our dishes recognized correctly:   {sum(t == p for t, p in known) / len(known):.1%}")
    print(f"our dishes wrongly called 'other': {sum(p == other_index for _, p in known) / len(known):.1%}")
    print(f"other food correctly called 'other': {sum(p == other_index for _, p in other_rows) / max(1, len(other_rows)):.1%}")

    cm = confusion_matrix(preds, trues, len(labels))
    per_class = {labels[i]: round(cm[i, i] / max(1, cm[i].sum()), 3) for i in range(len(labels))}
    for k, v in sorted(per_class.items(), key=lambda kv: kv[1]):
        print(f"  {k:20s} {v:.0%}")
    return per_class


def confusion_matrix(preds: list[int], trues: list[int], n: int) -> np.ndarray:
    cm = np.zeros((n, n), dtype=int)
    for t, p in zip(trues, preds):
        cm[t, p] += 1
    return cm


def save_charts(preds, trues, labels: list[str], test_acc: float, history: list[dict], export_dir: str) -> None:
    os.makedirs(export_dir, exist_ok=True)
    cm = confusion_matrix(preds, trues, len(labels))

    fig, ax = plt.subplots(figsize=(11, 10))
    ax.imshow(cm / cm.sum(1, keepdims=True).clip(min=1), cmap="Greens")
    ax.set_xticks(range(len(labels)), labels, rotation=90)
    ax.set_yticks(range(len(labels)), labels)
    ax.set_xlabel("predicted")
    ax.set_ylabel("true")
    ax.set_title(f"Test accuracy {test_acc:.1%}")
    plt.tight_layout()
    plt.savefig(os.path.join(export_dir, "confusion_matrix.png"), dpi=120)
    plt.close(fig)

    fig = plt.figure(figsize=(6, 4))
    plt.plot([h["epoch"] for h in history], [h["val_acc"] for h in history], marker="o")
    plt.xlabel("epoch")
    plt.ylabel("validation accuracy")
    plt.grid(alpha=0.3)
    plt.savefig(os.path.join(export_dir, "training_curve.png"), dpi=120)
    plt.close(fig)
