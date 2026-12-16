# Homepage hierarchy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the homepage's "kcal left" fan and the Add button the two loud things, on an edge-to-edge dark top.

**Architecture:** A `.hero` CSS class re-points the existing color tokens (ink, muted, card, tile-empty, nav, accent-ink, warn, macros) to their on-dark values. `CalorieArc` and `DateStrip` then render correctly inside it with no new props, because `@theme inline` makes the Tailwind utilities read the variables directly. The homepage wraps its header, date strip and fan in that block and groups the meals by type.

**Tech Stack:** Next.js 16 (client page), Tailwind 4, CSS custom properties.

**Spec:** `docs/superpowers/specs/2026-12-16-homepage-hierarchy-design.md`

## Global Constraints
- Light-mode hero background is `#262422` (the bottom bar's dark). In dark mode it is a slightly lighter brown than the `#171513` page.
- Text on the hero must reach 4.5:1 contrast. The date strip and tiles must reach 3:1.
- The welcome page's fan stays on its light background.
- No new dependencies.

## Review Focus
- Over the goal: the center reads "You're over by" with the number in the warn color, readable on dark.
- Empty day, today vs a past day: the existing empty messages still show.
- Old `?meal=lunch` links: the page opens normally and the param is ignored.
- Loading shell: it has the same dark block height, so nothing jumps on hydrate.
- Dark mode: the hero still reads as a separate area from the page.

---

### Task 1: Hero tokens and fan copy
**Files:** `app/globals.css`, `components/CalorieArc.tsx`, `app/welcome/page.tsx`
- [ ] Add `--hero-bg` and `--hero-tile` for light and dark, plus a `.hero` class that overrides the tokens for on-dark use.
- [ ] `CalorieArc`: drop the `dateLabel` prop. Center text is "You can still eat" / `{left}` / "kcal · {eaten} of {goal} eaten". When over the goal, it is "You're over by" with the number in `text-warn-ink`.
- [ ] Update both callers.

### Task 2: Homepage layout
**Files:** `app/page.tsx`
- [ ] Wrap the header, date strip and fan in `<div className="hero -mx-4 -mt-6 rounded-b-[2rem] px-4 pb-6 pt-6">`, and mirror it in `Shell`.
- [ ] Change "Add a meal" to `btn-primary`.
- [ ] Remove the filter tabs, the `Filter` type and the `meal` param. Group the meals by `MEAL_TYPES` order under `<h3>` labels like "Breakfast · 450", and keep an `sr-only` `<h2>`.

### Task 3: Quieter meal card
**Files:** `components/MealCard.tsx`
- [ ] Change the kcal from `text-2xl font-bold` to `text-base font-semibold`.

### Verify
- [ ] Check in the browser pane at phone size: light, dark, over the goal, an empty day and a past day.
- [ ] `npx tsc --noEmit`, `npx eslint .`, `node --test "tests/**/*.test.mjs"` and `npx next build` all pass.
