// Runs the model trained in ml/train_food_classifier.ipynb in the browser with onnxruntime-web.
// Files expected in public/models/: food-classifier.onnx and labels.json (both from bento_model.zip).

import type { InferenceSession } from "onnxruntime-web";
import type { Prediction } from "./coach";

export type ModelMeta = {
  model: string;
  input_size: number;
  resize: number;
  mean: number[];
  std: number[];
  labels: string[];
  /** Label meaning "not one of the trained dishes" (models trained with the "other" class). */
  other_label?: string;
  test_accuracy?: number;
  test_top3_accuracy?: number;
};

const MODEL_URL = "/models/food-classifier.onnx";
const META_URL = "/models/labels.json";

export class ModelMissingError extends Error {}

let loading: Promise<{ session: InferenceSession; meta: ModelMeta; ort: typeof import("onnxruntime-web") }> | null =
  null;

function load() {
  loading ??= (async () => {
    const metaRes = await fetch(META_URL);
    if (!metaRes.ok) throw new ModelMissingError("No trained model found in public/models.");
    const meta = (await metaRes.json()) as ModelMeta;

    const ort = await import("onnxruntime-web/wasm");
    // WASM files are copied to public/ort by scripts/copy-ort.mjs. One thread: no special server headers needed.
    ort.env.wasm.wasmPaths = "/ort/";
    ort.env.wasm.numThreads = 1;

    const modelRes = await fetch(MODEL_URL);
    if (!modelRes.ok) throw new ModelMissingError("labels.json is there but food-classifier.onnx is missing.");
    const session = await ort.InferenceSession.create(new Uint8Array(await modelRes.arrayBuffer()), {
      executionProviders: ["wasm"],
    });
    return { session, meta, ort };
  })();
  // Let a failed load be retried (e.g. after copying the files in).
  loading.catch(() => (loading = null));
  return loading;
}

/** Load info about the trained model without running it, or null if none is installed. */
export async function getModelMeta(): Promise<ModelMeta | null> {
  try {
    const res = await fetch(META_URL);
    return res.ok ? ((await res.json()) as ModelMeta) : null;
  } catch {
    return null;
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read the photo."));
    img.src = src;
  });
}

/** Same preprocessing as eval_tf in the notebook: resize short side, center crop, normalize. */
function toTensorData(img: HTMLImageElement, meta: ModelMeta): Float32Array {
  const size = meta.input_size;
  const scale = meta.resize / Math.min(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  const { data } = ctx.getImageData(0, 0, size, size);

  const plane = size * size;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) {
      out[c * plane + i] = (data[i * 4 + c] / 255 - meta.mean[c]) / meta.std[c];
    }
  }
  return out;
}

/** Top-k predictions for a photo, most likely first. */
export async function classify(photoUrl: string, k = 5): Promise<{ predictions: Prediction[]; meta: ModelMeta }> {
  const [{ session, meta, ort }, img] = await Promise.all([load(), loadImage(photoUrl)]);
  const size = meta.input_size;
  const input = new ort.Tensor("float32", toTensorData(img, meta), [1, 3, size, size]);
  const output = await session.run({ [session.inputNames[0]]: input });
  const probs = output[session.outputNames[0]].data as Float32Array;

  const predictions = Array.from(probs, (prob, i) => ({ key: meta.labels[i], prob }))
    .sort((a, b) => b.prob - a.prob)
    .slice(0, k);
  return { predictions, meta };
}
