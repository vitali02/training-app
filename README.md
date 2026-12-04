# Training app

Personal workout tracker: a phone-first PWA that replaces the training Google Sheet.

- **Live:** https://vitali02.github.io/training-app/ (install from the browser menu → *Add to Home screen*)
- **Stack:** React + Vite PWA, Firebase Auth (Google) + Firestore (offline cache), GitHub Pages via Actions
- **Data:** `users/{uid}/meta/{program,settings}` (program = all workouts + `programs` [{id, name, dayIds}] + `activeProgram`; workouts in no program are single workouts), `users/{uid}/sessions/*`, `users/{uid}/feedback/*`
- **Improvements box:** mirrored to the Google Sheet *Training App – Improvements box* (created by the app on first sync, `drive.file` scope).
  Columns: ID · Date · Type · Text · Context · Version · Status · Claude note. Setting *Status* to `fixed` / `planned` / `wontfix` and a note syncs back to the app.

## Development

```bash
npm ci
npm test        # progression + session logic
npm run dev     # http://localhost:5173/training-app/?demo=1  (demo mode: no login, local data only)
npm run build
```

Pushing to `main` builds, tests and deploys.

## Where things live

| Path | What |
|---|---|
| `src/data/plan.js` | The 5-day program (A–E), sheet history (weeks 1–2), outdoor alternatives. Bump `PLAN_VERSION` after editing. |
| `src/screens/Plan.jsx`, `src/lib/programEdit.js`, `src/data/library.js` | Workout editor (drag & drop, supersets, library, manual add). Edits are stored in `meta/program` with `edited: true`; each session keeps a snapshot of its day. |
| `src/data/cues.js` | Execution cues (he/en) + YouTube search link |
| `src/lib/targets.js` | Double progression: top of range → +inc, two sessions below range → −5%, RIR 3+ → double jump, holds +5 s |
| `src/lib/session.js` | Active workout engine: supersets, rest, as-planned, skip, outdoor substitutions, deload |
| `src/lib/timerEngine.js` | EMOM / AMRAP / Tabata / For Time / Intervals / Stopwatch (timestamp based) |
| `src/lib/sheets.js` | Improvements box ⇄ Google Sheet sync |
| `src/screens/*` | UI |
