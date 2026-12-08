"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ProfileResult } from "@/components/ProfileResult";
import { RulerPicker } from "@/components/RulerPicker";
import { ACTIVITY_LABEL, GOAL_LABEL, SEX_LABEL } from "@/lib/profileLabels";
import type { Profile } from "@/lib/schema";
import { getProfile, setProfile } from "@/lib/storage";
import { useHydrated } from "@/lib/useHydrated";

type Option = { value: string; title: string; detail?: string };
type RulerField = "age" | "height_cm" | "weight_kg";
type CardField = "goal" | "sex" | "activity";

type Step = { title: string; question: string; why: string } & (
  | { kind: "cards"; field: CardField; options: Option[] }
  | { kind: "ruler"; field: RulerField; min: number; max: number; step: number; unit: string; label: string }
);

const STEPS: Step[] = [
  {
    kind: "cards",
    field: "goal",
    title: "Goal",
    question: "What's your goal?",
    why: "We'll set your daily calories around it.",
    options: [
      { value: "lose", title: GOAL_LABEL.lose, detail: "About 0.5 kg a week" },
      { value: "maintain", title: GOAL_LABEL.maintain, detail: "Stay where you are" },
      { value: "muscle", title: GOAL_LABEL.muscle, detail: "Slow, steady muscle gain" },
    ],
  },
  {
    kind: "cards",
    field: "sex",
    title: "Sex",
    question: "What's your sex?",
    why: "Only used in the calorie formula.",
    options: [
      { value: "female", title: SEX_LABEL.female },
      { value: "male", title: SEX_LABEL.male },
    ],
  },
  {
    kind: "ruler",
    field: "age",
    title: "Age",
    question: "How old are you?",
    why: "Energy needs drop a little with age.",
    min: 18,
    max: 80,
    step: 1,
    unit: "years",
    label: "Age",
  },
  {
    kind: "ruler",
    field: "height_cm",
    title: "Height",
    question: "How tall are you?",
    why: "Taller bodies burn a bit more at rest.",
    min: 140,
    max: 210,
    step: 1,
    unit: "cm",
    label: "Height",
  },
  {
    kind: "ruler",
    field: "weight_kg",
    title: "Weight",
    question: "What do you weigh?",
    why: "Protein targets are set per kilo.",
    min: 35,
    max: 150,
    step: 0.5,
    unit: "kg",
    label: "Weight",
  },
  {
    kind: "cards",
    field: "activity",
    title: "Activity",
    question: "How active are you?",
    why: "Pick your typical week.",
    options: [
      { value: "sedentary", title: ACTIVITY_LABEL.sedentary, detail: "Classes, desk work, little walking" },
      { value: "light", title: ACTIVITY_LABEL.light, detail: "Walking around campus, light exercise 1–3 days a week" },
      { value: "moderate", title: ACTIVITY_LABEL.moderate, detail: "Exercise 3–5 days a week" },
      { value: "active", title: ACTIVITY_LABEL.active, detail: "Hard exercise or sports 6–7 days a week" },
    ],
  },
];

const RULER_DEFAULTS = { age: 20, height_cm: 165, weight_kg: 60 };
const RESULT = STEPS.length;

/** `?step=` is 1-6 for the questions, 7 or "result" for the result screen. Anything else is step 1. */
function parseStep(raw: string | null): number {
  if (raw === "result") return RESULT;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= RESULT + 1 ? n - 1 : 0;
}

const stepUrl = (i: number, edit: boolean) => `/profile?${edit ? "edit=1&" : ""}step=${i + 1}`;

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-40 bg-bg" />}>
      <ProfileGate />
    </Suspense>
  );
}

/** Waits for hydration so the stepper can seed its answers from localStorage. */
function ProfileGate() {
  const hydrated = useHydrated();
  const params = useSearchParams();
  const edit = params.get("edit") === "1";
  if (!hydrated) return <div className="fixed inset-0 z-40 bg-bg" />;
  return <Stepper edit={edit} requested={parseStep(params.get("step"))} />;
}

function Stepper({ edit, requested }: { edit: boolean; requested: number }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Partial<Profile>>(() => ({ ...RULER_DEFAULTS, ...getProfile() }));
  const [leaving, setLeaving] = useState(false);

  // A question can't be reached by URL while an earlier card question is unanswered.
  const firstOpen = STEPS.findIndex((s) => answers[s.field] === undefined);
  const index = Math.min(requested, firstOpen === -1 ? RESULT : firstOpen);
  const canonical = stepUrl(index, edit);
  useEffect(() => {
    if (index !== requested) router.replace(canonical);
  }, [index, requested, router, canonical]);

  // The step shown at the flow's first history entry. Each Next pushes one entry and each
  // Back (ours or the browser's) pops one, so `index - base` is how many entries the flow added.
  const [base, setBase] = useState(index);
  const depth = index - base;

  const goTo = (i: number) => router.push(stepUrl(i, edit));
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Move focus to the new question so screen readers announce it; not on first load.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus();
  }, [index]);

  const onResult = index === RESULT;
  const step = onResult ? null : STEPS[index];
  const answered = step ? answers[step.field] !== undefined : true;

  /** Rewinds the entries this flow added, then replaces the first one, so Back afterwards skips the questions. */
  const leave = (path: string) => {
    if (depth <= 0) {
      router.replace(path);
      return;
    }
    setLeaving(true);
    window.addEventListener("popstate", () => setTimeout(() => router.replace(path), 0), { once: true });
    window.history.go(-depth);
  };

  const back = () => {
    if (index > 0) {
      if (depth > 0) router.back();
      else {
        setBase((b) => b - 1); // replace keeps the same history entry
        router.replace(stepUrl(index - 1, edit));
      }
    } else if (edit) {
      if (window.history.length > 1) router.back();
      else router.replace("/settings");
    }
    else leave("/welcome");
  };

  const save = () => {
    setProfile(answers as Profile);
    leave(edit ? "/settings" : "/");
  };

  if (leaving) return <div className="fixed inset-0 z-40 bg-bg" />;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg">
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4">
          <button
            type="button"
            onClick={back}
            aria-label="Back"
            className="btn-secondary flex h-11 w-11 items-center justify-center rounded-full border-transparent"
          >
            <BackArrow />
          </button>
          <p className="text-center font-semibold">
            {step ? step.title : "Your targets"}
            <span className="sr-only">{step ? `, step ${index + 1} of ${STEPS.length}` : ""}</span>
          </p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => leave("/")}
              className={`min-h-11 rounded-full px-4 text-sm font-medium text-muted hover:text-ink ${
                edit || onResult ? "invisible" : ""
              }`}
            >
              Set up later
            </button>
          </div>
        </div>

        <div className="mt-3 flex gap-1.5 px-4" aria-hidden>
          {STEPS.map((s, i) => (
            <span
              key={s.field}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                i <= index ? "bg-ink" : "bg-tile-empty"
              }`}
            />
          ))}
        </div>

        <div className="mt-8 flex min-h-0 flex-1 flex-col overflow-y-auto px-6">
          <h1 id="step-question" ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight tracking-tight text-balance outline-none">
            {step ? step.question : "Your daily targets"}
          </h1>
          {step && <p className="mt-2 text-muted text-pretty">{step.why}</p>}

          {step?.kind === "cards" && (
            <div role="radiogroup" aria-labelledby="step-question" className="mt-8 space-y-3 pb-2">
              {step.options.map((o) => (
                <OptionCard
                  key={o.value}
                  option={o}
                  selected={answers[step.field] === o.value}
                  onSelect={() => setAnswers({ ...answers, [step.field]: o.value })}
                />
              ))}
            </div>
          )}

          {step?.kind === "ruler" && (
            <div className="flex flex-1 items-center justify-center py-8">
              <div className="w-full">
                <RulerPicker
                  min={step.min}
                  max={step.max}
                  step={step.step}
                  value={answers[step.field] ?? RULER_DEFAULTS[step.field]}
                  onChange={(v) => setAnswers({ ...answers, [step.field]: v })}
                  unit={step.unit}
                  label={step.label}
                />
              </div>
            </div>
          )}

          {onResult && <ProfileResult profile={answers as Profile} />}
        </div>

        <div className="mt-6 flex gap-3 px-4">
          {index > 0 && (
            <button
              type="button"
              onClick={back}
              aria-label="Previous question"
              className="btn-secondary flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-transparent"
            >
              <BackArrow className="h-6 w-6" />
            </button>
          )}
          <button
            type="button"
            disabled={!answered}
            onClick={() => (onResult ? save() : goTo(index + 1))}
            className="min-h-14 flex-1 rounded-full bg-nav text-lg font-semibold text-on-nav transition-transform active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100"
          >
            {onResult ? (edit ? "Save" : "Start tracking") : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionCard({ option, selected, onSelect }: { option: Option; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      role="radio"
      aria-checked={selected}
      className={`block w-full rounded-3xl border-2 bg-card p-4 text-left transition-transform active:scale-[0.98] motion-reduce:transition-none ${
        selected ? "border-accent" : "border-transparent hover:border-line"
      }`}
    >
      <span className="block font-semibold">{option.title}</span>
      {option.detail && <span className="mt-0.5 block text-sm text-muted">{option.detail}</span>}
    </button>
  );
}

function BackArrow({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </svg>
  );
}
