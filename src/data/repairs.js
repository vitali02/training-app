// One-time corrections of saved workouts that Vitali asked for. Pure: returns the corrected session, or null when there is nothing to do.
import { entryOf } from '../lib/session.js';

// 30 Dec 2026: "exercise done" was tapped by mistake after one set of the Pec Deck + Lateral Raise superset
const FILL = { my9mgftq74c9s3: ['pec_deck', 'lateral'] };

export function repairSession(s) {
  const ids = FILL[s.id];
  if (!ids || s.repaired || s.status !== 'done') return null;
  const log = { ...s.log };
  let changed = false;
  for (const id of ids) {
    const slot = log[id] ? id : Object.keys(s.subs || {}).find(k => s.subs[k]?.swapId === id);
    const e = slot && entryOf(s, slot);
    const sets = (e?.sets || []).filter(x => x.done);
    if (sets.length !== 1) continue;
    const { w, reps, at } = sets[0];
    log[slot] = { ...e, sets: [sets[0], { w, reps, at, done: true }, { w, reps, at, done: true }], done: true, partial: false };
    changed = true;
  }
  return changed ? { ...s, log, repaired: true } : null;
}
