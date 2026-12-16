"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BentoIllustration } from "@/components/BentoIllustration";
import { CalorieArc } from "@/components/CalorieArc";
import { setOnboarded } from "@/lib/storage";

const SAMPLE_DAY = { kcal: 1250, protein_g: 62, carbs_g: 150, fat_g: 41 };
const SAMPLE_GOAL = { kcal: 2000, protein_g: 90, carbs_g: 260, fat_g: 70 };

const SLIDES = [
  {
    title: "Your food, read from one photo",
    body: "Snap your 便當 or 自助餐 tray. You get an estimate of kcal, protein, carbs and fat for each dish.",
    visual: <BentoIllustration />,
  },
  {
    title: "See where your day stands",
    body: "Every meal fills in today's tiles, so you know what's left before dinner.",
    visual: (
      <div className="w-full max-w-[20rem]">
        <CalorieArc eaten={SAMPLE_DAY} goal={SAMPLE_GOAL} dateLabel="Example day" />
      </div>
    ),
  },
  {
    title: "One small swap, not a lecture",
    body: "Each scan ends with one or two concrete changes you can make at the counter.",
    visual: <SwapPreview />,
  },
];

const SWIPE_PX = 50;

export default function WelcomePage() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const startX = useRef<number | null>(null);
  const last = index === SLIDES.length - 1;

  const goTo = (i: number) => setIndex(Math.min(Math.max(i, 0), SLIDES.length - 1));

  const finish = () => {
    setOnboarded();
    router.replace("/profile");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, SLIDES.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const endDrag = () => {
    if (startX.current === null) return;
    if (drag < -SWIPE_PX) goTo(index + 1);
    else if (drag > SWIPE_PX) goTo(index - 1);
    startX.current = null;
    setDrag(0);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex justify-end px-4">
          <button
            type="button"
            onClick={finish}
            className={`min-h-11 rounded-full px-4 text-sm font-medium text-muted hover:text-ink ${last ? "invisible" : ""}`}
          >
            Skip
          </button>
        </div>

        <div
          className="flex-1 touch-pan-y overflow-hidden"
          aria-roledescription="carousel"
          onPointerDown={(e) => {
            startX.current = e.clientX;
          }}
          onPointerMove={(e) => {
            if (startX.current === null) return;
            const dx = e.clientX - startX.current;
            // Resist at the first and last slide so the edge doesn't feel broken.
            const atEdge = (dx > 0 && index === 0) || (dx < 0 && last);
            setDrag(atEdge ? dx / 4 : dx);
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
        >
          <div
            className={`flex h-full ${drag === 0 ? "transition-transform duration-300 ease-out motion-reduce:transition-none" : ""}`}
            style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}
          >
            {SLIDES.map((s, i) => (
              <section
                key={s.title}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${SLIDES.length}`}
                aria-hidden={i !== index}
                inert={i !== index}
                className="flex w-full shrink-0 select-none flex-col px-6"
              >
                <div className="flex flex-1 items-center justify-center">{s.visual}</div>
                <h1 className="text-center text-4xl font-bold leading-tight tracking-tight text-balance">{s.title}</h1>
                <p className="mx-auto mt-3 max-w-xs text-center text-muted text-pretty">{s.body}</p>
              </section>
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-center gap-1.5" aria-hidden>
          {SLIDES.map((s, i) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${
                i === index ? "w-5 bg-ink" : "w-1.5 bg-tile-empty"
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex gap-3 px-4">
          {index > 0 && (
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous slide"
              className="btn-secondary flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-transparent"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => (last ? finish() : goTo(index + 1))}
            className="min-h-14 flex-1 rounded-full bg-nav text-lg font-semibold text-on-nav transition-transform active:scale-[0.98]"
          >
            {last ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The coach card's first suggestion from the demo scan, shown as a preview. */
function SwapPreview() {
  return (
    <div className="w-full max-w-[20rem] space-y-3">
      <div className="rounded-[2rem] bg-card p-5 shadow-sm">
        <p className="text-sm font-semibold text-accent-ink">Coach</p>
        <p className="mt-1 text-lg font-semibold leading-snug">Good protein, but the rice and fried cutlet push it heavy.</p>
        <ol className="mt-4 space-y-3">
          <Swap n={1} text="Ask for half rice (飯少)" kcal={-175} />
          <Swap n={2} text="Leave some of the fried coating" kcal={-100} />
        </ol>
      </div>
      <p className="text-center text-xs text-muted text-balance">Example from a pork cutlet 便當. Estimates, roughly ±20%.</p>
    </div>
  );
}

function Swap({ n, text, kcal }: { n: number; text: string; kcal: number }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-on-accent">
        {n}
      </span>
      <span className="flex-1 text-sm">
        {text}
        <span className="ml-2 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-ink tabular-nums">
          {kcal} kcal
        </span>
      </span>
    </li>
  );
}
