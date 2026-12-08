"""Fine-tune the model and measure accuracy."""

import os
import time
from collections import Counter

import torch
import torch.nn as nn

from config import Settings


def evaluate(model: nn.Module, loader, device: str, num_classes: int):
    """Returns (accuracy, top-3 accuracy, predictions, true labels)."""
    model.eval()
    correct = top3 = total = 0
    preds, trues = [], []
    with torch.no_grad(), torch.autocast(device, enabled=device == "cuda"):
        for x, y in loader:
            x, y = x.to(device), y.to(device)
            out = model(x)
            correct += (out.argmax(1) == y).sum().item()
            top3 += (out.topk(min(3, num_classes), 1).indices == y[:, None]).any(1).sum().item()
            total += len(y)
            preds += out.argmax(1).tolist()
            trues += y.tolist()
    return correct / total, top3 / total, preds, trues


def fit(model: nn.Module, loaders, train_items, num_classes: int, device: str, s: Settings) -> list[dict]:
    """Trains for `s.epochs`, keeps the weights with the best validation accuracy, and returns the history."""
    # Weight rare classes up so the model doesn't just learn the big ones.
    counts = Counter(label for _, _, label in train_items)
    weights = torch.tensor([len(train_items) / (num_classes * counts[i]) for i in range(num_classes)], dtype=torch.float)
    criterion = nn.CrossEntropyLoss(weight=weights.to(device), label_smoothing=0.1)
    optimizer = torch.optim.AdamW(model.parameters(), lr=5e-4, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.OneCycleLR(optimizer, max_lr=1e-3, total_steps=s.epochs * len(loaders["train"]))
    scaler = torch.amp.GradScaler(enabled=device == "cuda")
    best_path = os.path.join(s.out_dir, "best.pt")

    best_acc, history = 0.0, []
    for epoch in range(s.epochs):
        model.train()
        t0, running = time.time(), 0.0
        for x, y in loaders["train"]:
            x, y = x.to(device, non_blocking=True), y.to(device, non_blocking=True)
            optimizer.zero_grad()
            with torch.autocast(device, enabled=device == "cuda"):
                loss = criterion(model(x), y)
            scaler.scale(loss).backward()
            scaler.step(optimizer)
            scaler.update()
            scheduler.step()
            running += loss.item() * len(y)
        val_acc, val_top3, _, _ = evaluate(model, loaders["val"], device, num_classes)
        loss_avg = running / len(train_items)
        history.append({"epoch": epoch + 1, "loss": loss_avg, "val_acc": val_acc, "val_top3": val_top3})
        print(f"epoch {epoch + 1:2d}  loss {loss_avg:.3f}  val acc {val_acc:.1%}  top-3 {val_top3:.1%}  ({time.time() - t0:.0f}s)")
        if val_acc > best_acc:
            best_acc = val_acc
            torch.save(model.state_dict(), best_path)

    model.load_state_dict(torch.load(best_path))
    print(f"best val acc {best_acc:.1%}")
    return history
