"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CameraCapture } from "@/components/CameraCapture";
import { CoachCard } from "@/components/CoachCard";
import { DishList } from "@/components/DishList";
import { KcalSummary } from "@/components/KcalSummary";
import { MenuPicker } from "@/components/MenuPicker";
import type { Shot } from "@/lib/image";
import {
  MEAL_TYPES,
  applyEdit,
  guessMealType,
  sumDishes,
  type Analysis,
  type AnalyzeRequest,
  type DishEdit,
  type MealType,
} from "@/lib/schema";
import { buildLocalAnalysis, type Prediction } from "@/lib/local/coach";
import { foodInfo } from "@/lib/local/nutrition";
import {
  addMeal,
  dayToDate,
  getEngine,
  getGoal,
  getMeals,
  parseDay,
  setEngine,
  todayKey,
  type Engine,
} from "@/lib/storage";
import { useHydrated } from "@/lib/useHydrated";

/**
 * `keys` runs parallel to `analysis.dishes`. `keys[0]` is the main dish: the model's top guess, another guess the
 * user picked, or a food chosen from the menu. Any others were added by hand ("+ Add a dish").
 */
type LocalInfo = { predictions: Prediction[]; keys: string[]; testAccuracy?: number };

const TYPICAL_TIME: Record<MealType, [number, number]> = {
  breakfast: [8, 0],
  lunch: [12, 30],
  dinner: [18, 30],
  snack: [15, 30],
};

/** The day to log into: `?day=` from the home screen's date strip, else today. Only read in the browser. */
function targetDay(): string {
  return parseDay(new URLSearchParams(window.location.search).get("day")) ?? todayKey();
}

/** Below this, My model's answer is treated as "not sure" and the user picks or asks Claude. */
const SURE_ENOUGH = 0.5;

type State =
  | { step: "capture" }
  | { step: "analyzing"; shot: Shot; engine: Engine }
  // My model said "other" or wasn't sure enough. `guesses` excludes "other".
  | { step: "unsure"; shot: Shot; guesses: Prediction[]; isOther: boolean; testAccuracy?: number }
  // `edits` runs parallel to `analysis.dishes`: the model's estimate stays untouched so scaling never compounds.
  | {
      step: "result";
      shot: Shot;
      analysis: Analysis;
      edits: DishEdit[];
      mealType: MealType;
      demo?: boolean;
      local?: LocalInfo;
    }
  | { step: "error"; shot: Shot; error: string };

/** Result screen for one of My model's guesses (its top one, or one the user picked). */
function localResult(shot: Shot, guesses: Prediction[], shown: Prediction, testAccuracy?: number): State {
  const analysis = buildLocalAnalysis([shown], todaysBudget());
  return {
    step: "result",
    shot,
    analysis,
    edits: analysis.dishes.map((d) => ({ name: d.name, scale: 1 })),
    mealType: guessMealType(new Date()),
    local: { predictions: guesses, keys: [shown.key], testAccuracy },
  };
}

type ResultState = Extract<State, { step: "result" }>;

/**
 * Rebuilds a My-model result for a new set of dishes, so the verdict and tips cover all of them.
 * `edits` lines up with `keys`; `null` marks a dish that's new and starts at its normal portion.
 */
function withLocalDishes(state: ResultState, keys: string[], edits: (DishEdit | null)[]): ResultState {
  const local = state.local!;
  // A dish the user chose themselves counts as certain; the model's own guess keeps its confidence.
  const items = keys.map((key, i) => ({
    key,
    prob: i === 0 ? (local.predictions.find((p) => p.key === key)?.prob ?? 1) : 1,
  }));
  const analysis = buildLocalAnalysis(items, todaysBudget());
  return {
    ...state,
    analysis,
    edits: analysis.dishes.map((d, i) => edits[i] ?? { name: d.name, scale: 1 }),
    local: { ...local, keys },
  };
}

function todaysBudget() {
  const meals = getMeals(targetDay());
  const goal = getGoal();
  return {
    meals,
    eatenToday: sumDishes(meals.map((m) => m.totals)),
    goal: { kcal: goal.kcal, protein_g: goal.protein_g, carbs_g: goal.carbs_g, fat_g: goal.fat_g },
    preset: goal.preset,
  };
}

/** `claudeAvailable` false (no API key on the server): no engine picker, every scan uses My model. */
export function ScanScreen({ claudeAvailable }: { claudeAvailable: boolean }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [state, setState] = useState<State>({ step: "capture" });
  const [engineChoice, setEngineChoice] = useState<Engine | null>(null);
  const engine: Engine = !claudeAvailable
    ? "local"
    : (engineChoice ?? (hydrated ? getEngine() : "claude"));

  function chooseEngine(e: Engine) {
    setEngine(e);
    setEngineChoice(e);
  }

  async function analyzeLocally(shot: Shot) {
    setState({ step: "analyzing", shot, engine: "local" });
    try {
      const { classify, ModelMissingError } = await import("@/lib/local/classifier");
      try {
        const { predictions, meta } = await classify(shot.dataUrl);
        const otherKey = meta.other_label ?? "other";
        const guesses = predictions.filter((p) => p.key !== otherKey);
        const top = predictions[0];
        if (top.key === otherKey || top.prob < SURE_ENOUGH) {
          setState({
            step: "unsure",
            shot,
            guesses,
            isOther: top.key === otherKey,
            testAccuracy: meta.test_accuracy,
          });
          return;
        }
        setState(localResult(shot, guesses, top, meta.test_accuracy));
      } catch (err) {
        if (err instanceof ModelMissingError) {
          throw new Error(
            "No trained model yet. Train one with ml/train_food_classifier.ipynb and copy its files into public/models/" +
              (claudeAvailable ? ", or switch to Claude AI." : "."),
          );
        }
        throw err;
      }
    } catch (err) {
      console.error(err);
      setState({ step: "error", shot, error: err instanceof Error ? err.message : "Recognition failed." });
    }
  }

  /** `use` overrides the picked engine, e.g. "Ask Claude AI" after My model wasn't sure. */
  async function analyze(shot: Shot, use: Engine = engine) {
    if (use === "local") return analyzeLocally(shot);
    setState({ step: "analyzing", shot, engine: "claude" });
    const { meals, eatenToday, goal, preset } = todaysBudget();
    const body: AnalyzeRequest = {
      image: shot.base64,
      eatenToday,
      goal,
      goalType: preset,
      mealsToday: meals.map((m) => m.name),
    };
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({ error: "Unexpected server response." }));
      if (!res.ok) throw new Error(data.error ?? "Analysis failed.");
      const analysis = data as Analysis;
      setState({
        step: "result",
        shot,
        analysis,
        edits: analysis.dishes.map((d) => ({ name: d.name, scale: 1 })),
        mealType: guessMealType(new Date()),
        demo: data.demo === true,
      });
    } catch (err) {
      setState({ step: "error", shot, error: err instanceof Error ? err.message : "Analysis failed." });
    }
  }

  function save() {
    if (state.step !== "result") return;
    const { analysis, edits, shot, mealType } = state;
    const dishes = analysis.dishes.map((d, i) => applyEdit(d, edits[i]));
    const day = targetDay();
    // Today: when it was scanned. An earlier day: a typical time for that meal, so the day's list sorts sensibly.
    const time = day === todayKey() ? new Date() : dayToDate(day);
    if (day !== todayKey()) time.setHours(...TYPICAL_TIME[mealType]);
    const id = crypto.randomUUID();
    addMeal(
      {
        id,
        time: time.toISOString(),
        name: analysis.meal_name,
        dishes,
        totals: sumDishes(dishes),
        thumbnail: shot.thumbnail,
        mealType,
        verdict: analysis.verdict,
        suggestions: analysis.suggestions,
      },
      day,
    );
    router.push(day === todayKey() ? "/" : `/?day=${day}`);
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <Link href="/" className="btn-secondary flex h-11 w-11 items-center justify-center rounded-full text-sm" aria-label="Back">
          ←
        </Link>
        <h1 className="text-xl font-bold">Scan a meal</h1>
      </header>

      {state.step === "capture" && (
        <>
          {claudeAvailable ? (
            <EnginePicker engine={engine} onChange={chooseEngine} />
          ) : (
            <p className="px-1 text-xs text-muted">{ENGINES.find((e) => e.id === "local")?.hint}</p>
          )}
          <CameraCapture onShot={analyze} />
        </>
      )}

      {state.step !== "capture" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={state.shot.dataUrl}
          alt="Your meal"
          className={`aspect-[4/3] w-full rounded-3xl object-cover ${state.step === "analyzing" ? "animate-pulse motion-reduce:animate-none" : ""}`}
        />
      )}

      {state.step === "analyzing" && (
        <div className="rounded-3xl border border-line bg-card p-6 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-line border-t-accent" />
          {state.engine === "local" ? (
            <>
              <p className="mt-3 font-semibold">Recognizing the dish…</p>
              <p className="text-sm text-muted">Your model is running on this device</p>
            </>
          ) : (
            <>
              <p className="mt-3 font-semibold">Reading your plate…</p>
              <p className="text-sm text-muted">Splitting dishes and estimating portions</p>
            </>
          )}
        </div>
      )}

      {state.step === "error" && (
        <div className="space-y-3 rounded-3xl bg-warn-soft p-5">
          <p className="font-semibold text-warn-ink">{state.error}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => analyze(state.shot)}
              className="btn-primary min-h-11 rounded-full px-4 py-2 text-sm font-semibold"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => setState({ step: "capture" })}
              className="btn-secondary min-h-11 rounded-full px-4 py-2 text-sm font-semibold"
            >
              Retake
            </button>
          </div>
        </div>
      )}

      {state.step === "unsure" && (
        <Unsure
          state={state}
          onAskClaude={claudeAvailable ? () => analyze(state.shot, "claude") : undefined}
          onPick={(p) => setState(localResult(state.shot, state.guesses, p, state.testAccuracy))}
          onChooseFromMenu={(key) =>
            setState(localResult(state.shot, state.guesses, { key, prob: 1 }, state.testAccuracy))
          }
          onRetake={() => setState({ step: "capture" })}
        />
      )}

      {state.step === "result" && <Result state={state} setState={setState} onSave={save} />}
    </div>
  );
}

const ENGINES: { id: Engine; label: string; hint: string }[] = [
  { id: "claude", label: "Claude AI", hint: "Splits trays into dishes and writes tips. Needs internet." },
  { id: "local", label: "My model", hint: "Your trained classifier. Runs on this device, one dish per photo." },
];

function EnginePicker({ engine, onChange }: { engine: Engine; onChange: (e: Engine) => void }) {
  return (
    <fieldset>
      <legend className="sr-only">Recognize with</legend>
      <div className="grid grid-cols-2 gap-2">
        {ENGINES.map((e) => {
          const active = e.id === engine;
          return (
            <label
              key={e.id}
              className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border text-sm font-medium transition-transform has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent active:scale-[0.98] ${
                active ? "border-accent bg-accent-soft text-accent-ink" : "border-line bg-card hover:border-accent"
              }`}
            >
              <input
                type="radio"
                name="engine"
                value={e.id}
                checked={active}
                onChange={() => onChange(e.id)}
                className="sr-only"
              />
              {e.label}
            </label>
          );
        })}
      </div>
      <p className="mt-2 px-1 text-xs text-muted">{ENGINES.find((e) => e.id === engine)?.hint}</p>
    </fieldset>
  );
}

/**
 * My model said "other" or wasn't sure: offer Claude AI (when available), one of its guesses,
 * or any food from the menu.
 */
function Unsure({
  state,
  onAskClaude,
  onPick,
  onChooseFromMenu,
  onRetake,
}: {
  state: Extract<State, { step: "unsure" }>;
  onAskClaude?: () => void;
  onPick: (p: Prediction) => void;
  onChooseFromMenu: (key: string) => void;
  onRetake: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const guesses = state.guesses.filter((p) => p.prob >= 0.03).slice(0, 3);
  return (
    <div className="space-y-4 rounded-3xl bg-warn-soft p-5">
      <div>
        <p className="font-semibold text-warn-ink">
          {state.isOther ? "My model doesn't know this dish" : "My model isn't sure what this is"}
        </p>
        <p className="mt-1 text-sm text-muted">
          It only knows the Taiwanese dishes it was trained on, one dish per photo.
          {onAskClaude ? " Claude AI can read any meal." : " You can still choose the dish yourself."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {onAskClaude && (
          <button
            type="button"
            onClick={onAskClaude}
            className="btn-primary min-h-11 rounded-full px-4 py-2 text-sm font-semibold"
          >
            Ask Claude AI
          </button>
        )}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className={`${onAskClaude ? "btn-secondary" : "btn-primary"} min-h-11 rounded-full px-4 py-2 text-sm font-semibold`}
        >
          Choose from the menu
        </button>
        <button
          type="button"
          onClick={onRetake}
          className="btn-secondary min-h-11 rounded-full px-4 py-2 text-sm font-semibold"
        >
          Retake
        </button>
      </div>
      <MenuPicker
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onPick={(key) => {
          setMenuOpen(false);
          onChooseFromMenu(key);
        }}
      />
      {guesses.length > 0 && (
        <div>
          <p className="mb-2 text-xs text-muted">
            {onAskClaude ? "Or pick the dish" : "Pick the dish"} if it&apos;s one of these:
          </p>
          <div className="flex flex-wrap gap-2">
            {guesses.map((p) => {
              const info = foodInfo(p.key);
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => onPick(p)}
                  className="btn-secondary min-h-11 rounded-full px-3 text-sm"
                >
                  {info.name}
                  {info.local_name && <span className="ml-1 text-muted">{info.local_name}</span>}
                  <span className="ml-1 text-xs text-muted tabular-nums">{Math.round(p.prob * 100)}%</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Says where the main dish came from (the model, one of its other guesses, or the menu)
 * and lets the user swap it for another guess or any food on the menu.
 */
function LocalModelNote({
  local,
  onReplace,
  onOpenMenu,
}: {
  local: LocalInfo;
  onReplace: (key: string) => void;
  onOpenMenu: () => void;
}) {
  const top = local.predictions[0];
  const mainKey = local.keys[0];
  const fromModel = local.predictions.find((p) => p.key === mainKey);
  // Once the user chose from the menu, the model's guesses for this photo are just noise.
  const alternatives = fromModel
    ? local.predictions.filter((p) => p.key !== mainKey && p.prob >= 0.03).slice(0, 3)
    : [];
  const accuracy = local.testAccuracy !== undefined ? ` · ${Math.round(local.testAccuracy * 100)}% test accuracy` : "";

  return (
    <div className="space-y-3 rounded-2xl border border-line px-4 py-3 text-sm">
      <p>
        {!fromModel ? (
          <span className="font-semibold">You chose this from the menu</span>
        ) : fromModel.key === top?.key ? (
          <>
            <span className="font-semibold">Recognized by your model</span>{" "}
            <span className="text-muted tabular-nums">
              · {Math.round(fromModel.prob * 100)}% sure{accuracy}
            </span>
          </>
        ) : (
          <>
            <span className="font-semibold">You picked this dish</span>{" "}
            <span className="text-muted tabular-nums">
              · model gave it {Math.round(fromModel.prob * 100)}%{accuracy}
            </span>
          </>
        )}
      </p>
      <div>
        <p className="mb-2 text-xs text-muted">{alternatives.length > 0 ? "Not right? It might be:" : "Not right?"}</p>
        <div className="flex flex-wrap gap-2">
          {alternatives.map((p) => {
            const info = foodInfo(p.key);
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onReplace(p.key)}
                className="btn-secondary min-h-11 rounded-full px-3 text-sm"
              >
                {info.name}
                {info.local_name && <span className="ml-1 text-muted">{info.local_name}</span>}
                <span className="ml-1 text-xs text-muted tabular-nums">{Math.round(p.prob * 100)}%</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenMenu}
            className="btn-secondary min-h-11 rounded-full px-3 text-sm font-semibold"
          >
            Choose from the menu
          </button>
        </div>
      </div>
    </div>
  );
}

function Result({
  state,
  setState,
  onSave,
}: {
  state: Extract<State, { step: "result" }>;
  setState: (s: State) => void;
  onSave: () => void;
}) {
  const { analysis, edits, local } = state;
  const retake = () => setState({ step: "capture" });
  // Which job the menu sheet is open for: swapping the main dish, or adding another one.
  const [menu, setMenu] = useState<"replace" | "add" | null>(null);

  if (!analysis.is_food) {
    return (
      <div className="space-y-3 rounded-3xl bg-warn-soft p-5">
        <p className="font-semibold">No food spotted</p>
        <p className="text-sm text-muted">{analysis.verdict}</p>
        <button
          type="button"
          onClick={retake}
          className="btn-primary min-h-11 rounded-full px-4 py-2 text-sm font-semibold"
        >
          Retake
        </button>
      </div>
    );
  }

  const day = targetDay();
  const saveLabel =
    day === todayKey()
      ? "Save to today"
      : `Save to ${dayToDate(day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  const dishes = analysis.dishes.map((d, i) => applyEdit(d, edits[i]));
  const totals = sumDishes(dishes);
  const edited = edits.some((e, i) => e.scale !== 1 || e.name !== analysis.dishes[i].name);
  const original = sumDishes(analysis.dishes);
  const kcalChange = Math.round(totals.kcal - original.kcal);

  const setEdit = (i: number, patch: Partial<DishEdit>) =>
    setState({ ...state, edits: edits.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const removeDish = (i: number) => {
    const keys = local?.keys.filter((_, j) => j !== i);
    // My model's results are rebuilt so the verdict covers what's left; the last dish removed just empties the list.
    if (local && keys && keys.length > 0) {
      setState(withLocalDishes(state, keys, edits.filter((_, j) => j !== i)));
      return;
    }
    setState({
      ...state,
      analysis: { ...analysis, dishes: analysis.dishes.filter((_, j) => j !== i) },
      edits: edits.filter((_, j) => j !== i),
      local: local && { ...local, keys: [] },
    });
  };
  const replaceMain = (key: string) =>
    local && setState(withLocalDishes(state, [key, ...local.keys.slice(1)], [null, ...edits.slice(1)]));
  const addDish = (key: string) => local && setState(withLocalDishes(state, [...local.keys, key], [...edits, null]));

  return (
    <div className="space-y-5">
      {local && local.keys.length > 0 && (
        <LocalModelNote local={local} onReplace={replaceMain} onOpenMenu={() => setMenu("replace")} />
      )}
      {local && (
        <MenuPicker
          open={menu !== null}
          title={menu === "add" ? "Add a dish" : "Choose from the menu"}
          onClose={() => setMenu(null)}
          onPick={(key) => {
            if (menu === "add" || local.keys.length === 0) addDish(key);
            else replaceMain(key);
            setMenu(null);
          }}
        />
      )}
      {state.demo && (
        <p className="rounded-2xl border border-warn bg-warn-soft px-4 py-3 text-sm">
          <span className="font-semibold text-warn-ink">Demo result.</span> No API key is set, so this is a sample meal,
          not your photo. Add <code className="font-mono text-xs">ANTHROPIC_API_KEY</code> to{" "}
          <code className="font-mono text-xs">.env.local</code> for real analysis.
        </p>
      )}
      <div>
        <h2 className="text-2xl font-bold">{analysis.meal_name}</h2>
        <div className="mt-3">
          <KcalSummary totals={totals} />
        </div>
      </div>

      <CoachCard verdict={analysis.verdict} suggestions={analysis.suggestions} />
      {edited && (
        <p className="-mt-3 px-1 text-xs text-muted">
          You adjusted this meal ({kcalChange >= 0 ? "+" : "−"}
          {Math.abs(kcalChange)} kcal vs. the photo estimate). The coach&apos;s tips are based on the original estimate.
        </p>
      )}

      <div>
        <h3 className="text-lg font-semibold">What we see</h3>
        <p className="mb-3 text-sm text-muted">Fix names, portions, or remove mistakes.</p>
        {analysis.dishes.length > 0 ? (
          <DishList
            dishes={dishes}
            editing={{
              scales: edits.map((e) => e.scale),
              onScale: (i, scale) => setEdit(i, { scale }),
              onRename: (i, name) => setEdit(i, { name }),
              onRemove: removeDish,
            }}
          />
        ) : (
          <p className="text-sm text-muted">All items removed.</p>
        )}
        {local && (
          <button
            type="button"
            onClick={() => setMenu("add")}
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-tile-empty text-sm font-semibold transition-transform hover:border-accent active:scale-[0.98]"
          >
            <span aria-hidden className="text-xl font-normal leading-none">+</span>
            Add a dish
          </button>
        )}
      </div>

      <fieldset>
        <legend className="mb-2 text-lg font-semibold">Log as</legend>
        <div className="grid grid-cols-4 gap-2">
          {MEAL_TYPES.map((t) => {
            const active = t.id === state.mealType;
            return (
              <label
                key={t.id}
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border text-sm font-medium transition-transform has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent active:scale-[0.98] ${
                  active ? "border-accent bg-accent-soft text-accent-ink" : "border-line bg-card hover:border-accent"
                }`}
              >
                <input
                  type="radio"
                  name="meal-type"
                  value={t.id}
                  checked={active}
                  onChange={() => setState({ ...state, mealType: t.id })}
                  className="sr-only"
                />
                {t.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={retake}
          className="btn-secondary flex-1 rounded-full py-3 font-semibold"
        >
          Retake
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={analysis.dishes.length === 0}
          className="btn-primary flex-[2] rounded-full py-3 font-semibold"
        >
          {saveLabel}
        </button>
      </div>
      <p className="text-center text-xs text-muted">Estimates from a photo. Real values can differ by 20% or more.</p>
    </div>
  );
}
