# Notes for Claude

- Owner: Vitali. Uses the app on his phone during morning gym sessions. UI languages: English (default) and Hebrew (RTL).
- Top priority is a clear, glanceable active-workout screen: big numbers, no text overflow, one obvious primary action.
- Improvements workflow: Vitali logs bugs / improvements / conclusions / plan requests in the app; they sync to the Google Sheet
  "Training App – Improvements box". Read it, propose fixes, and only apply after he approves. When fixed, set Status = `fixed`
  and write a short note in "Claude note" (it syncs back into the app).
- Notes fixed by a version go in `src/data/fixes.js` (`textKey(note)` → short Hebrew note): the app then marks them `fixed` by itself and writes it
  to the Sheet on the next sync. Fixed notes leave the app after a day; the Sheet keeps them.
- Logs: the Sheet also has `Workout times` (one row per exercise, seconds; from src/lib/timing.js) and `App log` (taps, screens, errors, screen-lock and
  rest-sound events; 30 days; src/lib/log.js, never typed text). Goal: a workout fits in 60 minutes. No Sheet link → he can paste the log from the Improvements screen.
- No explanatory captions on the workout screens (he asked to remove them).
- His phone shows 360 × 704 CSS px. After any change to the workout screen run `python3 scripts/fit-check.py he` (dev server on 5199):
  the main button of every set screen must stay above the fold.
- Before every deploy also run `node scripts/lint-undef.cjs` (undefined names crash the screen only at runtime).
- Program changes go in `src/data/plan.js` (bump `PLAN_VERSION`). Keep `tests/` green: `npm test`.
- Exercise names stay in English in both languages; wrap numbers shown inside Hebrew text in `<bdi dir="ltr">`.
- Design language ("plates on black rubber", v0.18): each workout is a solid plate color with black print (`.slab`, colors via `plate()` in
  `src/lib/color.js`); color never means anything but the workout (exception: yellow heat on the muscle map, green/red for good/bad).
  Chalk white = what you press. Lists are rows with a divider, not boxes. Big text = Barlow Condensed + Noto Sans Hebrew condensed (self-hosted, `src/fonts.css`).
  Show Hebrew text with numbers through `<Rx text>` so the order stays right. Keep the bottom-nav icons as they are.
