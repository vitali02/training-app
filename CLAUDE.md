# Notes for Claude

- Owner: Vitali. Uses the app on his phone during morning gym sessions. UI languages: English (default) and Hebrew (RTL).
- Top priority is a clear, glanceable active-workout screen: big numbers, no text overflow, one obvious primary action.
- Improvements workflow: Vitali logs bugs / improvements / conclusions / plan requests in the app; they sync to the Google Sheet
  "Training App – Improvements box". Read it, propose fixes, and only apply after he approves. When fixed, set Status = `fixed`
  and write a short note in "Claude note" (it syncs back into the app).
- His phone shows 360 × 704 CSS px. After any change to the workout screen run `python3 scripts/fit-check.py he` (dev server on 5199):
  the main button of every set screen must stay above the fold.
- Before every deploy also run `node scripts/lint-undef.cjs` (undefined names crash the screen only at runtime).
- Program changes go in `src/data/plan.js` (bump `PLAN_VERSION`). Keep `tests/` green: `npm test`.
- Exercise names stay in English in both languages; wrap numbers shown inside Hebrew text in `<bdi dir="ltr">`.
