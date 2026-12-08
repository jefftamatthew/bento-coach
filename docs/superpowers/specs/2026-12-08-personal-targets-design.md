# Personal daily targets ("About you" onboarding)

Date: 2026-12-08 · Status: approved in chat

## Why

Every user got the same targets from three fixed presets (e.g. Maintain = 2,100 kcal, 90 g protein, 260 g carbs, 70 g fat), which is wrong for most people. Targets should come from the user's body, activity and goal (lose weight, maintain, bulk), and the coaching should know which goal they chose.

## Goals

- A step-by-step "About you" flow right after the welcome slides, styled after the reference screens (one question per screen, segmented progress, ruler picker) but in the app's own stone-and-orange design.
- Personal kcal, protein, carbs and fat targets calculated from the answers.
- The Goals page shows the profile and targets, with an edit button; editing recalculates the targets.
- Claude AI and the local coach are told the goal type, so tips fit losing, maintaining or bulking.

## Non-goals

- Accounts or a server database. See the storage decision doc: data stays in the browser's local storage.
- Typing custom macro numbers, weight history, target-weight timelines.

## Anti-goals

- Stock photos of people, body-part goals, or a sign-up wall before first use.
- Targets that could be unsafe: no calorie target below 1,200 (female) / 1,500 (male); ages outside 18 to 80 are not accepted.

## Approaches

Storage: on-device (picked) vs server database with accounts (rejected for now: privacy of health data, sign-up friction, several times the work). Full reasoning in the "where user data is stored, and why" doc.

Screen layout: one question per screen (picked, from the reference) vs one form with all fields (the first proposal). The stepped flow is easier on a phone and matches the welcome slides.

## Design

**Route** `/profile`, full-screen like `/welcome` (bottom nav hidden).

- From the welcome slides (Get started or Skip) the app goes to `/profile`.
- From Goals, "Edit" opens `/profile?edit=1`, pre-filled; finishing returns to Goals.
- "Set up later" (top right, like Skip) goes to Today and keeps the default targets. Hidden in edit mode.

**Steps** (6 progress segments, title centered above them):

| Step | Question | Input |
|---|---|---|
| Goal | What's your goal? | 3 cards: Lose weight (about 0.5 kg a week), Maintain, Bulk up (slow muscle gain) |
| Sex | Sex | 2 cards: Female, Male, with "Only used in the calorie formula." |
| Age | How old are you? | Ruler 18 to 80, default 20 |
| Height | How tall are you? | Ruler 140 to 210 cm, default 165 |
| Weight | What do you weigh? | Ruler 35 to 150 kg in 0.5 kg steps, default 60 |
| Activity | How active are you? | 4 cards: Mostly sitting, Lightly active, Moderately active, Very active, each with an everyday example |

Then a result screen, "Your daily targets": big kcal number, protein/carbs/fat tiles, one line on how it was worked out ("You burn about 2,250 kcal a day; losing weight takes 500 off"), a short "estimates, not for pregnancy or medical diets" note, and a "Start tracking" button.

**Bottom bar** matches `/welcome`: round back button (from step 2 on) next to a full-width dark "Next" pill; "Next" is disabled until the step has an answer.

**Ruler picker** (new component): big current value with unit, a tick strip that moves under a fixed orange center marker, drag or swipe to change, a unit pill below. Accessible as a slider: `role="slider"`, `aria-valuemin/max/now/text`, arrow keys ±1 step, Page Up/Down ±10 steps. Respects reduced motion.

**Calculation** (`lib/targets.ts`):

- Resting energy: Mifflin-St Jeor. Male `10w + 6.25h − 5a + 5`, female `… − 161`.
- Daily use = resting × activity factor: 1.2, 1.375, 1.55, 1.725.
- Goal: lose −500 kcal, maintain 0, bulk +300; floor 1,200 (female) / 1,500 (male); rounded to 10 kcal.
- Protein: 2.0 g/kg (lose, bulk), 1.6 g/kg (maintain). Fat: 25% of kcal. Carbs: the rest.

**Storage**: `Profile` saved under `bento-coach:profile`. `setProfile` also saves the computed `Goal`, so every screen that calls `getGoal()` gets personal numbers without changes. The `muscle` goal key stays for compatibility; it is labeled "Bulk up".

**Goals page**: profile summary card with Edit, targets card. With no profile: a card inviting the user to set up their targets. The three presets are removed.

**Today**: while no profile exists, a small "Personalize your targets" card above the meals links to `/profile`.

**Coaching**: `AnalyzeRequest` gains the goal type; the Claude prompt states it. The local coach orders cuts first when losing weight, additions first when bulking (unless the meal is over budget).

## Left to the builder

Card wording, exact ruler tick spacing and animation, icons on option cards.
