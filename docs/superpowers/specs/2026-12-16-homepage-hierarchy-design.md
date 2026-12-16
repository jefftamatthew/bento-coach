# Homepage hierarchy (short design)

## Why
The homepage feels flat: the ring, the grey Add button, the profile card, the filter tabs and the meal cards all carry about the same visual weight, so nothing draws the eye first. The fix is to make two things loud and quiet everything else.

## What changes (chosen in the mockups: B1)
- **Hero = what's left.** The center of the orange tile fan shows "You can still eat / **760** / kcal · 1,240 of 2,000 eaten". Today it shows kcal eaten. The fan itself stays, since it's the app's signature shape.
- **Over the goal:** the fan's tiles already turn the warn color. The center reads "You're over by / **120** / kcal · 2,120 of 2,000 eaten", with the number in the warn color.
- **Protein/carbs/fat bars** stay under the fan, unchanged.
- **Dark top, edge to edge (chosen in the mockups: option 3).** The header, date strip, fan and macro bars sit in one dark block that runs from the top edge of the screen and ends in a rounded bottom (about 30px radius), curving into the light page. On the dark block:
  - empty tiles are dark brown and filled tiles stay orange;
  - the text is light, and the "of 2,000 eaten" line uses the light orange;
  - the date strip has a dark track, and the selected day is orange with dark text;
  - the macro bars use their brighter dark-mode colors.
  - In light mode the block uses the bottom bar's dark (#262422). In the app's dark mode the page is already near-black, so the block uses a slightly lighter brown so it still reads as a separate area. This means two new color tokens: the hero background and the hero's empty tiles.
- **"Add a meal"** becomes the one solid orange button on the page (accent background, dark text), instead of pale grey.
- **Meals grouped by time.** The All/Breakfast/Lunch/Dinner filter tabs are removed. Meals show under small uppercase headings such as "BREAKFAST · 450", in time order. Only meal types that have meals get a heading.
- **Quieter meal cards.** Each card's kcal drops from 2xl bold to a normal-size semibold number, so the cards stop competing with the hero. Photo, name, macros and the ⋯ menu (move/delete with Undo) stay.
- **Unchanged (apart from the dark styling above):** header, date strip, calendar, the "Personalize your targets" card, the empty-day message, the bottom bar, and past days (the same layout with that day's numbers).

## Approaches
1. **Restyle in place (chosen).** Edit `CalorieArc` (center text, plus an on-dark look the homepage turns on), `DateStrip` (on-dark look), `app/page.tsx` (dark top block, button, grouping, remove filter), `MealCard` (smaller kcal) and `globals.css` (two hero tokens). Small, and keeps every existing behavior.
2. New homepage components from scratch: more freedom, but it rebuilds working code (Undo, menus, day navigation) for no gain.

## My calls (correct me if any are wrong)
- The welcome page's demo fan also switches to "kcal left", so both screens tell the same story.
- The `?meal=` link parameter goes away along with the filter tabs. Old links still open the homepage and just ignore it.
- Apart from the two hero tokens, dark mode reuses the existing color tokens.
- The welcome page's fan stays on its light background. Only the homepage gets the dark top.
- The dark block's text and controls must meet contrast rules: 4.5:1 for text and 3:1 for the date strip and the tiles.

## Done when
The homepage matches B1 with the edge-to-edge dark top at phone size in light and dark mode, including the over-goal state and an empty day. Type-check, lint, tests and the production build pass.
