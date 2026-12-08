"use client";

import { useRef, useState } from "react";

const PX_PER_STEP = 12;
const LABEL_EVERY = 10; // a major tick (with a number) at every multiple of 10 units

/** Snap to the step grid from `min`, clamp, and strip float drift (62.49999 -> 62.5). */
function snap(v: number, min: number, max: number, step: number) {
  const n = min + Math.round((v - min) / step) * step;
  return Math.round(Math.min(max, Math.max(min, n)) * 10) / 10;
}

function fmt(v: number) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/**
 * Horizontal ruler number picker. The value sits under a fixed orange marker while the
 * ticks slide; drag left to increase, like a physical ruler. Controlled via `value`.
 */
export function RulerPicker({
  min,
  max,
  step,
  value,
  onChange,
  unit,
  label,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  unit: string;
  label: string;
}) {
  const drag = useRef<{ x: number; start: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const count = Math.round((max - min) / step) + 1;
  const index = (value - min) / step;
  const ticks = Array.from({ length: count }, (_, i) => {
    const v = Math.round((min + i * step) * 10) / 10;
    const major = Math.abs(v % LABEL_EVERY) < 1e-9;
    return { i, v, major };
  });

  function commit(v: number) {
    const next = snap(v, min, max, step);
    if (next !== value) onChange(next);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const big = step * 10;
    const delta: Record<string, number> = {
      ArrowLeft: -step,
      ArrowDown: -step,
      ArrowRight: step,
      ArrowUp: step,
      PageDown: -big,
      PageUp: big,
    };
    if (e.key === "Home") commit(min);
    else if (e.key === "End") commit(max);
    else if (e.key in delta) commit(value + delta[e.key]);
    else return;
    e.preventDefault();
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => commit(value - step)}
          disabled={value <= min}
          aria-label={`Decrease ${label.toLowerCase()}`}
          className="btn-secondary flex h-11 w-11 items-center justify-center rounded-full border-transparent text-2xl leading-none disabled:opacity-40"
        >
          <span aria-hidden>−</span>
        </button>
        <span className="min-w-[4.5ch] text-center text-5xl font-bold tabular-nums" aria-hidden>
          {fmt(value)}
        </span>
        <button
          type="button"
          onClick={() => commit(value + step)}
          disabled={value >= max}
          aria-label={`Increase ${label.toLowerCase()}`}
          className="btn-secondary flex h-11 w-11 items-center justify-center rounded-full border-transparent text-2xl leading-none disabled:opacity-40"
        >
          <span aria-hidden>+</span>
        </button>
      </div>

      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${fmt(value)} ${unit}`}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, start: value };
          setDragging(true);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x;
          commit(drag.current.start - (dx / PX_PER_STEP) * step);
        }}
        onPointerUp={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
        className={`relative h-24 w-full max-w-sm touch-pan-y select-none overflow-hidden rounded-2xl bg-card ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div
          className={`absolute left-1/2 top-0 h-full motion-reduce:transition-none ${
            dragging ? "" : "transition-transform duration-100"
          }`}
          style={{
            width: count * PX_PER_STEP,
            transform: `translateX(${-index * PX_PER_STEP}px)`,
          }}
          aria-hidden
        >
          {ticks.map(({ i, v, major }) => (
            <div
              key={i}
              className="absolute top-4"
              style={{ left: i * PX_PER_STEP - 1 }}
            >
              <div className={`w-0.5 rounded-full ${major ? "h-8 bg-ink" : "h-5 bg-muted"}`} />
              {major && (
                <span className="absolute left-1/2 top-9 -translate-x-1/2 text-xs text-muted tabular-nums">
                  {v}
                </span>
              )}
            </div>
          ))}
        </div>
        {/* fixed center marker */}
        <svg
          viewBox="0 0 16 10"
          className="pointer-events-none absolute left-1/2 top-0 h-2.5 w-4 -translate-x-1/2 text-accent"
          fill="currentColor"
          aria-hidden
        >
          <path d="M0 0h16L8 10z" />
        </svg>
      </div>

      <span className="rounded-full bg-accent px-4 py-1 text-sm font-semibold text-on-accent">
        {unit}
      </span>
    </div>
  );
}
