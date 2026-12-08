# Train your own food model

Bento Coach can recognize food in two ways. You pick which one on the scan screen:

| | **Claude AI** | **My model** |
|---|---|---|
| How it works | Sends the photo to Claude | Runs your trained classifier in the browser |
| Finds | Every dish on a tray | One dish per photo (the most likely one) |
| Nutrition | Estimated per photo | Looked up in `lib/local/nutrition.ts` |
| Coach tips | Written by Claude | Rules in `lib/local/coach.ts` |
| Needs | API key + internet | The model files in `public/models/` |

This folder has the notebook that trains **My model** on free datasets in Kaggle.

## 1. Set up Kaggle (once)

1. Make an account at [kaggle.com](https://www.kaggle.com) and **verify your phone number** (Settings → Phone verification). Without it you can't use the GPU or internet in notebooks.
2. Go to **Code → New Notebook**, then **File → Import Notebook** and upload `train_food_classifier.ipynb` from this folder.

## 2. Add the data

In the notebook's right-hand panel:

1. **Add Input** → search **`uecfood256`** → add **UEC-Food256** (by rkuo2000). It's ~4 GB but stays on Kaggle; you don't download it.
2. **Session options → Accelerator → GPU T4 x1**.
3. **Session options → Internet → On** (to download the pretrained weights).

### Optional: your own photos

UEC-Food256 doesn't have bubble tea or a full 雞腿便當, and your own photos from campus make the model much better on real meals.

1. On your computer, make one folder per dish using the class keys from the notebook, e.g.:
   ```
   my-food-photos/
     bubble_milk_tea/   (50+ photos)
     chicken_leg_bento/ (50+ photos)
     minced_pork_rice/  (extra photos of a class that already exists is fine too)
   ```
2. On Kaggle: **Datasets → New Dataset**, upload the folder, keep it private.
3. In the notebook: **Add Input** → your dataset. The notebook finds the folders by name.

## 3. Train

Press **Run all**. Training takes about 15–25 minutes on a T4. Each epoch prints the validation accuracy, and section 6 prints the final **test accuracy** plus accuracy per dish.

What the notebook does to work on real photos, not just neat dataset crops:

- **An "other" class.** A few photos of every UEC-Food256 dish that isn't in the list go into one extra class. The model can then answer "not one of my dishes" instead of forcing a wrong guess. Section 6 prints how often it does that correctly.
- **Wider crops while training.** Training photos sometimes keep the plate, table and nearby food around the dish, like a real phone photo.
- **EfficientNet-B2 at 260px**, a slightly bigger model than B0. Set `MODEL_NAME = "efficientnet_b0"` for a smaller file and faster training.

In the app, when the model says "other" or is under 50% sure, the scan screen says it doesn't recognize the dish and offers **Ask Claude AI** or a list of its guesses.

When it's done, open the **Output** panel (right side, `/kaggle/working`) and download **`bento_model.zip`**.

### Or run the Python scripts

The same training is also split into plain Python files, one step each:

| File | What it does |
|---|---|
| `config.py` | The dish list (`CLASSES`) and settings |
| `data.py` | Finds UEC-Food256 and your photos, crops to the boxes, splits 80/10/10 |
| `model.py` | Image transforms, the dataset, the pretrained model |
| `train.py` | Training loop and accuracy |
| `report.py` | Test results, confusion matrix and training curve |
| `export_onnx.py` | `food-classifier.onnx`, `labels.json` and `bento_model.zip` |
| `train_food_classifier.py` | Runs all of the above in order |

On Kaggle, upload this `ml/` folder as a dataset, add it as an input, and in a notebook cell run:

```
!cd /kaggle/input/<your-dataset-name> && python train_food_classifier.py
```

On a computer with an NVIDIA GPU:

```
pip install -r ml/requirements.txt
python ml/train_food_classifier.py --data-root path/to/datasets --out-dir ml/out
```

`--model efficientnet_b0` and `--epochs` change the model and the training length. The scripts give the same data split as the notebook. If you change `CLASSES`, change it in both places.

## 4. Put the model in the app

1. Unzip it. You get:
   - `food-classifier.onnx`: the model (~35 MB for EfficientNet-B2, ~16 MB for B0)
   - `labels.json`: class names, preprocessing settings and test results
   - `confusion_matrix.png`, `training_curve.png`: charts for your report
2. Copy **`food-classifier.onnx`** and **`labels.json`** into **`public/models/`** in this project (create the folder if needed).
3. Run `npm run dev`, open **Scan a meal**, choose **My model**, and take a photo.

The result screen shows how sure the model is, its test accuracy, and up to three other guesses you can tap if the first one is wrong.

Commit the two files if you want the model to work on your deployed site too.

## Changing which dishes it learns

The list is `CLASSES` in section 1 of the notebook. Each key can merge several UEC-Food256 names (the notebook prints a "did you mean" hint if a name isn't found).

When you add a class, also add it to **`lib/local/nutrition.ts`** with its nutrition per serving, otherwise the app shows it with 0 kcal and a "no nutrition data yet" note. Taiwan's FDA food nutrient database (衛福部食藥署 食品營養成分資料庫) is a good source for local dishes. The current values are typical-serving estimates.

## For your report

Useful things to include:

- **Data:** which datasets, how many classes, images per class (printed in section 3), the 80/10/10 split
- **Method:** transfer learning from an ImageNet-pretrained EfficientNet-B0, bounding-box crops, augmentation, class-weighted loss
- **Results:** test accuracy and top-3 accuracy, the confusion matrix, which dishes get mixed up and why
- **Comparison:** run the same 20–30 test photos through both **Claude AI** and **My model** in the app and compare them: correct dish? calories close? speed? cost?
- **Before/after:** the first model (B0, no "other" class) vs. this one on the same real photos
- **Limits:** one dish per photo, fixed portion sizes, only the dishes it was trained on

## Datasets

- [UEC-Food256 on Kaggle](https://www.kaggle.com/datasets/rkuo2000/uecfood256) (original: Kawano & Yanai, foodcam.mobi). For research and education use.
- Optional extras: [Taiwanese Food Detection](https://universe.roboflow.com/chads-workshop/taiwanese-food-detection) and [TW_Food](https://universe.roboflow.com/twfood/tw_food) on Roboflow. Export as *Folder Structure* (classification), rename the folders to match the class keys, and upload them as your own-photos dataset.
