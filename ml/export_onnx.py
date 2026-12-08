"""Export the trained model to ONNX for the app, with labels.json next to it."""

import json
import os
import shutil
import time

import numpy as np
import torch
import torch.nn as nn

from config import MEAN, OTHER_KEY, STD, Settings


class WithSoftmax(nn.Module):
    """Makes the exported model output probabilities, which is what the app reads."""

    def __init__(self, m: nn.Module):
        super().__init__()
        self.m = m

    def forward(self, x):
        return torch.softmax(self.m(x), dim=1)


def export(model: nn.Module, export_dir: str, s: Settings) -> str:
    """Writes food-classifier.onnx and checks onnxruntime gives the same output as PyTorch."""
    import onnxruntime as ort

    os.makedirs(export_dir, exist_ok=True)
    export_model = WithSoftmax(model).cpu().eval()
    dummy = torch.randn(1, 3, s.img_size, s.img_size)
    onnx_path = os.path.join(export_dir, "food-classifier.onnx")
    torch.onnx.export(export_model, dummy, onnx_path, input_names=["input"], output_names=["probs"],
                      dynamic_axes={"input": {0: "batch"}, "probs": {0: "batch"}}, opset_version=17, dynamo=False)

    ref = export_model(dummy).detach().numpy()
    got = ort.InferenceSession(onnx_path).run(None, {"input": dummy.numpy()})[0]
    print("max difference torch vs onnx:", float(np.abs(ref - got).max()))
    print("size:", round(os.path.getsize(onnx_path) / 1e6, 1), "MB")
    return onnx_path


def write_labels(export_dir: str, labels: list[str], results: dict, s: Settings) -> None:
    """labels.json: class names and preprocessing for the app, plus test results for the report."""
    meta = {
        "model": s.model_name,
        "input_size": s.img_size,
        "resize": s.resize,
        "mean": MEAN,
        "std": STD,
        "labels": labels,
        "other_label": OTHER_KEY,
        "test_accuracy": round(results["test_acc"], 4),
        "test_top3_accuracy": round(results["test_top3"], 4),
        "test_images": results["test_images"],
        "train_images": results["train_images"],
        "per_class_accuracy": results["per_class"],
        "history": results["history"],
        "trained_at": time.strftime("%Y-%m-%d"),
    }
    with open(os.path.join(export_dir, "labels.json"), "w") as f:
        json.dump(meta, f, indent=2)


def zip_export(export_dir: str, out_dir: str) -> str:
    return shutil.make_archive(os.path.join(out_dir, "bento_model"), "zip", export_dir)
