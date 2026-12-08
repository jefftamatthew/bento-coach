"""Image transforms, the dataset, and the pretrained model with a new last layer."""

import random

import torch.nn as nn
from PIL import Image
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms

from config import MEAN, STD, Settings
from data import Item


def make_transforms(s: Settings):
    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(s.img_size, scale=(0.4, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.ColorJitter(0.2, 0.2, 0.2, 0.02),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])
    eval_tf = transforms.Compose([
        transforms.Resize(s.resize),
        transforms.CenterCrop(s.img_size),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])
    return train_tf, eval_tf


class FoodDataset(Dataset):
    def __init__(self, items: list[Item], tf, other_index: int, train: bool = False):
        self.items, self.tf, self.other_index, self.train = items, tf, other_index, train

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        path, box, label = self.items[i]
        img = Image.open(path).convert("RGB")
        if box:
            x1, y1, x2, y2 = box
            # Training sometimes keeps a lot of the surroundings (plate, table, other food),
            # like a real phone photo. Evaluation uses a tight crop.
            m = random.uniform(0.1, 1.0) if self.train and label != self.other_index else 0.1
            mx, my = int((x2 - x1) * m), int((y2 - y1) * m)
            img = img.crop((max(0, x1 - mx), max(0, y1 - my), min(img.width, x2 + mx), min(img.height, y2 + my)))
        return self.tf(img), label


def make_loaders(train: list[Item], val: list[Item], test: list[Item], other_index: int, s: Settings):
    train_tf, eval_tf = make_transforms(s)
    w = s.num_workers
    return {
        "train": DataLoader(FoodDataset(train, train_tf, other_index, train=True), s.batch_size,
                            shuffle=True, num_workers=w, pin_memory=True),
        "val": DataLoader(FoodDataset(val, eval_tf, other_index), s.batch_size, num_workers=w),
        "test": DataLoader(FoodDataset(test, eval_tf, other_index), s.batch_size, num_workers=w),
    }


def build_model(name: str, num_classes: int) -> nn.Module:
    """An ImageNet-pretrained model with its last layer replaced for our classes."""
    if name in ("efficientnet_b0", "efficientnet_b2"):
        model = getattr(models, name)(weights="DEFAULT")
        model.classifier[1] = nn.Linear(model.classifier[1].in_features, num_classes)
    elif name == "mobilenet_v3_large":
        model = models.mobilenet_v3_large(weights="DEFAULT")
        model.classifier[3] = nn.Linear(model.classifier[3].in_features, num_classes)
    else:
        raise ValueError(name)
    return model
