# Personal Daily Targets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three fixed goal presets with kcal and macro targets calculated from a step-by-step "About you" profile, and make coaching goal-aware.

**Architecture:** A pure `computeTargets(profile)` in `lib/targets.ts`; `setProfile` in `lib/storage.ts` saves the profile and the computed `Goal`, so every existing `getGoal()` caller becomes personal. A new full-screen `/profile` route (stepper + `RulerPicker` component) follows the `/welcome` layout.

**Tech Stack:** Next.js 16 App Router (client components), React 19, Tailwind v4 tokens from `app/globals.css`, localStorage, Node's built-in test runner (`node --test`, type stripping) for the pure math.

**Spec:** `docs/superpowers/specs/2026-12-08-personal-targets-design.md`

## Global Constraints

- No accounts or server database; profile key `bento-coach:profile` in localStorage.
- Ages 18 to 80; height 140 to 210 cm; weight 35 to 150 kg in 0.5 kg steps.
- kcal floor 1,200 (female) / 1,500 (male); kcal rounded to 10.
- Goal keys stay `"lose" | "maintain" | "muscle"`; `muscle` is labeled "Bulk up".
- Colors only from existing tokens (`bg`, `card`, `ink`, `muted`, `line`, `accent`, `accent-ink`, `on-accent`, `accent-soft`, `nav`, `on-nav`, `tile-empty`); no photos of people.
- Every text pair keeps 4.5:1 contrast (DESIGN.md).

## Review Focus

- Editing an existing profile: steps open pre-filled, "Set up later" hidden, finishing returns to `/settings`.
- A user with old preset data and no profile: app still works on their saved goal; Today shows the personalize card.
- Ruler with keyboard only (arrows, Page Up/Down) and at its min/max: value clamps, no NaN, no half-steps for age/height.
- Very light, older female on "lose": floor applies (test in Task 1).
- Back button / browser back mid-flow: answers already given are kept.

---

### Task 1: Target math

**Files:**
- Create: `lib/targets.ts`, `tests/targets.test.mjs`
- Modify: `lib/schema.ts` (add types), `package.json` (`"test": "node --test tests/"`)

**Interfaces:**
- Produces in `lib/schema.ts`: `type Sex = "female" | "male"`, `type Activity = "sedentary" | "light" | "moderate" | "active"`, `type Profile = { goal: GoalPreset; sex: Sex; age: number; height_cm: number; weight_kg: number; activity: Activity }`.
- Produces in `lib/targets.ts` (type-only imports so Node can run it): `ACTIVITY_FACTOR: Record<Activity, number>`, `GOAL_ADJUST: Record<GoalPreset, number>`, `restingKcal(p: Profile): number`, `dailyKcal(p: Profile): number` (resting × factor, unrounded), `computeTargets(p: Profile): Goal`.

- [ ] **Step 1: Write failing tests** in `tests/targets.test.mjs` importing `../lib/targets.ts`:
  - male 25 y, 180 cm, 80 kg, moderate, maintain → resting 1805, kcal 2800, protein 128, fat 78, carbs = round((2800 − 128·4 − 78·9)/4) = 397.
  - same on "lose" → kcal 2300, protein 160; on "muscle" → kcal 3100, protein 160.
  - female 60 y, 150 cm, 45 kg, sedentary, lose → kcal 1200 (floor).
  - every result: `preset` equals the profile goal, all numbers finite and ≥ 0.
- [ ] **Step 2:** `npm test` → FAIL (module missing).
- [ ] **Step 3: Implement** per the spec: Mifflin-St Jeor; factors 1.2 / 1.375 / 1.55 / 1.725; adjust −500 / 0 / +300; floor; round kcal to 10; protein 2.0 g/kg (lose, muscle) or 1.6 g/kg; fat = round(kcal × 0.25 / 9); carbs = max(0, round(rest / 4)).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `Add personal target calculation`.

### Task 2: Profile storage

**Files:** Modify `lib/storage.ts`.

**Interfaces:**
- Consumes: `computeTargets`, `Profile`.
- Produces: `getProfile(): Profile | null`, `setProfile(p: Profile): void` (writes profile and `setGoal(computeTargets(p))`), `DEFAULT_GOAL: Goal` (the old maintain numbers). `GOAL_PRESETS` is removed; `getGoal()` falls back to `DEFAULT_GOAL`.

- [ ] **Step 1:** Implement; replace `GOAL_PRESETS.maintain` in `app/page.tsx` with `DEFAULT_GOAL`.
- [ ] **Step 2:** `npx tsc --noEmit` → only errors in `app/settings/page.tsx` (fixed in Task 5).
- [ ] **Step 3:** Commit together with Task 5 (build must pass per commit).

### Task 3: RulerPicker component

**Files:** Create `components/RulerPicker.tsx`.

**Interfaces:**
- Produces: `RulerPicker({ min, max, step, value, onChange, unit, label }: { min: number; max: number; step: number; value: number; onChange: (v: number) => void; unit: string; label: string })`.

- [ ] **Step 1:** Implement: large value + unit above; tick strip (major tick every 10 steps with number, minor otherwise) translated so `value` sits under a fixed orange triangle; pointer drag changes value by `dx / PX_PER_STEP` (PX_PER_STEP = 12), snapped to `step` and clamped; `role="slider"` with `aria-valuemin/max/now`, `aria-valuetext="{value} {unit}"`, `aria-label={label}`, `tabIndex=0`; ArrowLeft/Down −step, ArrowRight/Up +step, PageDown/PageUp ±10 steps, Home/End to min/max; unit pill `bg-accent text-on-accent` below; `touch-pan-y`, no transition under `motion-reduce`. Round to avoid float drift (`Math.round(v / step) * step`, then to 1 decimal).
- [ ] **Step 2:** Verified in Task 4's browser check.

### Task 4: `/profile` stepper and result screen

**Files:** Create `app/profile/page.tsx`. Modify `app/welcome/page.tsx` (`finish` → `router.replace("/profile")`), `components/BottomNav.tsx` (hide on `/profile`).

**Interfaces:**
- Consumes: `RulerPicker`, `getProfile`, `setProfile`, `computeTargets`, `dailyKcal`, `GOAL_ADJUST`.

- [ ] **Step 1:** Implement per the spec's step table. Layout copies `/welcome`: `fixed inset-0 z-40 bg-bg`, `max-w-md`; header row = back arrow (left, `aria-label="Back"`), centered step title, "Set up later" (right, hidden when `?edit=1`); 6 segments (`h-1 rounded-full`, done = `bg-ink`, todo = `bg-tile-empty`); `h1` question (`text-3xl font-bold`) + one muted line of why; option cards = `rounded-3xl border-2 bg-card p-4`, selected `border-accent`, `aria-pressed`; bottom = round back button from step 2 + dark `bg-nav text-on-nav` "Next" pill, disabled until answered. State kept in one `useState<Partial<Profile>>` seeded from `getProfile()`; step index in state, so back keeps answers. Result screen: kcal, three macro tiles, "You burn about {dailyKcal rounded to 10} kcal a day" + goal sentence, estimate note, "Start tracking" → `setProfile`, then `router.replace(edit ? "/settings" : "/")`. Wrap `useSearchParams` in `Suspense` (as `app/page.tsx` does).
- [ ] **Step 2:** Commit with Task 5.

### Task 5: Goals page, Today card, coaching

**Files:** Modify `app/settings/page.tsx`, `app/page.tsx`, `lib/schema.ts` (`AnalyzeRequest.goalType?: GoalPreset`), `app/scan/page.tsx` (send `goalType`, pass preset to local coach), `lib/prompt.ts`, `lib/local/coach.ts`.

- [ ] **Step 1: Goals page:** with profile → "About you" card (goal label, sex, age, height, weight, activity) + "Edit" link to `/profile?edit=1`, and a "Daily targets" card (kcal + macros). Without → card "Personalize your targets" linking to `/profile`. Keep "Show the intro again" and "Reset today".
- [ ] **Step 2: Today:** when `!getProfile()`, a `rounded-3xl bg-card` link card "Personalize your targets" under the "Add a meal" pill.
- [ ] **Step 3: Coaching:** prompt adds `Goal: lose weight (calorie deficit)` / `maintain weight` / `bulk up (small surplus, prioritize protein)`; local coach `Budget` gains `preset?: GoalPreset`; ordering = over budget or `lose` → cuts first, else adds first.
- [ ] **Step 4:** `npx tsc --noEmit` and `npm run lint` → clean; `npm test` → PASS.
- [ ] **Step 5:** Browser check at 375×812, light and dark: fresh storage → welcome → 6 steps → result → Today shows personal goal; ruler by drag and keyboard; Goals → Edit pre-filled → returns to Goals; old user without profile sees the card.
- [ ] **Step 6: Commit** `Add About you onboarding with personal targets`.
