# Bento Coach: Design

Bento Coach is a phone-first tool for checking a meal in the 30 seconds before you eat it. You're standing at a 自助餐 counter or holding a 便當 with one hand. The UI should feel like a friend who knows food glancing at your tray: warm, quick, specific. It shouldn't look like a fitness tracker or a medical chart.

## Design Read

Reading this as: a phone-first meal checker for people eating out in Taiwan, in a warm stone-and-orange language, dial ENERGY 2 / RHYTHM 1 / MOTION 2.

- **ENERGY 2:** friendly and warm (warm stone, one orange accent, one big number per screen), but it's a tool you use standing at a counter, not a poster.
- **RHYTHM 1:** screens stay predictable on purpose. The same card shapes repeat so the user always knows where kcal, macros and actions are.
- **MOTION 2:** transitions only where values change (tile and bar fills, onboarding slides) plus press feedback. Nothing moves on its own.

## Personality

- **Warm, not clinical.** Warm stone background, soft rounded cards, food-colored macros. No sterile white or gray dashboards.
- **Local, not generic.** Taiwanese food names (滷蛋, 微糖, 三寶飯) appear as-is, next to English. They're content, not decoration.
- **Honest about uncertainty.** Every number comes from a photo estimate. Confidence levels, the "±20%" note and the demo banner stay visible and are never styled away.
- **Calm about going over.** Going over a goal turns the tiles a deeper burnt orange (`warn`), never red, and never with alarm language. The coach suggests the next small change; it doesn't scold.

## Look

Warm stone `bg`, near-white cards with large radii and no borders, one orange `accent`, and a dark floating bottom bar (Today, Scan, Goals) with a raised orange scan button. The Today screen centers on a fan of rounded tiles (`CalorieArc`) that fill orange as you eat, with the kcal eaten as the big number and the goal under it. Selected chips (date strip, meal filter) use the dark `nav` color, so orange stays for progress and the one main action.

**Onboarding:** the first visit shows three welcome slides at `/welcome` (photo to estimate, the day's tiles, one swap), then sets `bento-coach:onboarded`. Slides move with Next, the round back arrow, a swipe or the arrow keys. Goals has "Show the intro again". The slides use the demo scan's real numbers, not invented ones. The bento drawing keeps its food colors inside `BentoIllustration.tsx`; they're illustration-only and never used for UI.

## Color

All colors are CSS tokens in `app/globals.css`, exposed to Tailwind (`bg-card`, `text-muted`, etc.). Never hard-code hex values in components.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#efebe5` | `#171513` | Page background (warm stone) |
| `card` | `#fdfbf8` | `#211e1b` | Cards, list rows, secondary buttons |
| `ink` | `#232120` | `#f1ece6` | Body text, kcal numbers |
| `muted` | `#6b625b` | `#a9a29b` | Secondary text, labels, timestamps |
| `line` | `#e5ded5` | `#34302c` | Dividers, hover outlines |
| `tile-empty` | `#e3ddd4` | `#34302c` | Unfilled calorie tiles, bar tracks, the "Add a meal" pill |
| `accent` | `#f2925f` | `#f39a66` | Primary action, filled tiles, active nav item (fills only on light backgrounds) |
| `accent-ink` | `#a84a1a` | `#f39a66` | Orange **text** (goal line, "% of goal", coach label), focus outline |
| `accent-hover` | `#ec7d43` | `#f6b089` | Primary button hover |
| `on-accent` | `#2a1a10` | `#2a1a10` | Text and icons on a filled `accent` background |
| `accent-soft` | `#fbe6d8` | `#3a2619` | Coach card background, chips, menu hover |
| `warn` | `#a8481a` | `#d9692b` | Over-goal tiles, low confidence (fills and borders only) |
| `warn-ink` | `#963f15` | `#f0a374` | Warn-colored **text** |
| `warn-soft` | `#f8e1d2` | `#3a2619` | Error and demo banners |
| `nav` | `#262422` | `#3b3631` | Bottom bar, selected date and filter chip, onboarding main button |
| `on-nav` | `#f5f1ec` | `#f5f1ec` | Text on `nav` |
| `nav-muted` | `#a9a29b` | `#a9a29b` | Inactive bottom-bar items |

### Macro colors

Each macro has one color everywhere: bars, chips, the stat grid and dish rows. Never swap or reuse them for anything else.

| Macro | Fill (bars) | Text on light | Dark mode |
|---|---|---|---|
| Protein | `#c2452d` | `#c2452d` | `#e06a52` |
| Carbs | `#d9a32b` | `#8a6414` | `#e8bd55` |
| Fat | `#4a7bb7` | `#3f6ea8` | `#78a3d9` |

The bright fill colors are fine for bars but too light for small text. For words and numbers, use the ink tokens: `var(--protein-ink)`, `var(--carbs-ink)`, `var(--fat-ink)`.

### Contrast (checked with antislop's contrast tool)

Text must reach 4.5:1. Rule of thumb: `text-*` classes use an `-ink` token or `ink`/`muted`; plain `accent`, `warn` and macro fills are for backgrounds, borders, bars and tiles.

Checked after the Dec 2026 orange restyle (light / dark):

| Pair | Light | Dark |
|---|---|---|
| `muted` on `bg` | 5.02:1 | 7.22:1 |
| `muted` on `card` | 5.77:1 | 6.58:1 |
| `accent-ink` on `card` | 5.14:1 | 7.6:1 |
| `accent-ink` on `bg` | 4.83:1 | 8.35:1 |
| `accent-ink` on `accent-soft` | 4.76:1 | 6.54:1 |
| `on-accent` on `accent` | 7.22:1 | 7.68:1 |
| `warn-ink` on `warn-soft` | 5.53:1 | 6.93:1 |
| `ink` on `tile-empty` ("Add a meal") | 11.88:1 | 11.14:1 |
| Active nav (`accent`) on `nav` | 6.67:1 | 5.48:1 |
| `nav-muted` on `nav` | 6.13:1 | 4.74:1 |
| `on-nav` on `nav` | 13.75:1 | 10.62:1 |
| Protein / carbs / fat ink on `card` | 4.86 / 5.19 / 5.07:1 | 5.02 / 9.35 / 6.35:1 |

Plain `accent` is under 3:1 on stone and card, so it never carries text on light backgrounds and focus outlines use `accent-ink`. A first try of `accent-ink` `#b04e1c` measured 4.49:1 on `accent-soft` and was darkened to `#a84a1a`.

### Theme

The app follows the phone's light/dark setting and has no in-app toggle. People open it for 30 seconds at a time, often in a bright food court or a dim night market, and the phone setting already matches where they are. A toggle would add a control to every screen for something they set once. Both themes must pass every contrast check above.

## Type

- **DM Sans** for everything, **Geist Mono** only for code (env var names in the demo banner). Reason: its round, geometric shapes match the soft tiles and large card radii, and its figures stay even with `tabular-nums`, which matters in an app that's mostly numbers.
- Chinese characters fall back to the system CJK font (PingFang TC / Noto Sans TC). Don't load a separate CJK web font; it's several MB.
- All numbers use `tabular-nums` so kcal and grams don't jump around as they change.
- Scale: screen title `text-lg font-semibold` (centered in the header), the day's kcal `text-4xl font-bold`, onboarding headline `text-4xl font-bold`, meal kcal `text-2xl font-bold`, section heading `text-lg font-semibold`, body `text-base`, metadata `text-xs text-muted`. No uppercase or wide-tracked labels. Section labels are sentence case and semibold ("Coach", "What we see"), with any instructions in a muted line under them.

## Layout

- Single column, `max-w-md`, `px-4`. Designed at 375px wide first; on desktop it's the same column, centered. No desktop-only layouts.
- Cards: `rounded-[2rem]`, `bg-card`, `p-4`, no border. Items inside cards are `rounded-2xl`. Buttons, chips and date pills are `rounded-full`.
- Shadows only on floating things: the bottom bar, the onboarding kcal tags and menus. Cards rely on the `card`/`bg` contrast.
- The bottom bar floats over content, so pages keep `pb-32`. It's hidden on `/scan` (camera) and `/welcome`.
- Vertical rhythm: `space-y-5` or `space-y-6` between sections.
- The main action sits within thumb reach: the Scan button in the bottom bar, "Add a meal" under the tiles, Next on onboarding.

## Components

- **Buttons:** `btn-primary` (filled orange with dark text, for the one main action per screen) and `btn-secondary` (card fill) live in `globals.css`. Both show a pointer cursor, a hover state (deeper fill or accent border) and a press state (`scale(0.98)`). Disabled buttons fade to 50% and show `not-allowed`. Every focusable element gets a 2px `accent-ink` `focus-visible` outline.
- **Scan result total:** kcal is the one large number (`text-5xl`); protein, carbs and fat sit smaller to its right. Nothing else on the screen competes with it.
- **Loading:** while saved data loads, numbers show "–" and the meal list says "Loading today's meals…". Never show an empty state ("Nothing logged yet", empty tiles) before the data has been read.

- **Calorie tiles (`CalorieArc`):** 11 rounded tiles in a 200° fan. Eaten kcal in the center, the goal in `accent-ink` under it, then "kcal left". Tiles fill in proportion to the goal; past it every tile turns `warn` and the label switches to "kcal over". Protein, carbs and fat bars sit in a row underneath.
- **Meal cards:** round photo, meal name, then meal type and time in `muted`. kcal is large on the right with "% of goal" in `accent-ink`. Protein, carbs and fat sit in a row at the bottom next to the ⋯ menu.
- **Bottom bar (`BottomNav`):** `nav` background, Today and Goals as icon + label, Scan as a raised `btn-primary` square in the middle.
- **Coach card:** `accent-soft` background, a short verdict in `text-lg font-semibold`, then at most 2 numbered suggestions. Each suggestion shows its macro change as colored chips (`+7g protein`, `−60 kcal`).
- **Dish rows:** English name, then the local name in `muted` (marked `lang="zh-Hant"` so screen readers pronounce it in Mandarin), then portion, then the macro line, then a confidence pill (high = `accent-soft` fill, medium = outlined, low = `warn-soft` fill).
- **Banners:** `warn-soft` background with `warn-ink` text, for errors, "No food spotted", and the demo result.
- **Tap targets:** at least 44×44px (`min-h-11`, `h-11 w-11`). When a control should look smaller, like the 28px portion stepper, keep the visual size and grow the touch area with `relative after:absolute after:-inset-2`.

## Motion

- Tiles fill over 500ms with a short stagger, and bars over 700ms, when values change. Onboarding slides slide over 300ms. That's the main moment of feedback, so keep it.
- Buttons press down slightly (`active:scale-[0.98]`).
- While analyzing: the photo pulses and a spinner shows with plain text ("Reading your plate…"). No skeleton screens or progress bars that pretend to know the time left.
- Respect `prefers-reduced-motion` with `motion-reduce:` classes: no pulse, no tile, bar or slide animation. The spinner stays, since it's the only sign that work is happening.

## Writing

- Short, plain, second person: "Nothing logged yet. Snap your breakfast, a 便當, or that bubble tea."
- Suggestions are concrete local swaps with a number, never general advice ("eat more vegetables").
- No hype ("AI-powered", "smart", "revolutionary"), no exclamation marks, and no health claims. The app says "estimate", not "accurate".
- No emoji in the UI. Food names in Chinese carry the local flavor; emoji would only decorate.

## Avoid

- Gradients, glassmorphism, glowing borders, sparkle or "AI" icons.
- Red for "bad" food or going over. Food isn't good or bad here.
- Invented social proof or stats ("10,000 meals scanned").
- Gamification: streaks, badges, confetti.
- Dense nutrition-label tables. Four numbers (kcal, P, C, F) are enough.
