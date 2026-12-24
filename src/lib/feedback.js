// Improvements box housekeeping
import { FIXES } from '../data/fixes.js';

const DAY = 864e5;
export const isClosed = (f) => (f.status || 'open') !== 'open';

// letters and digits only, so punctuation and spaces don't matter
export const textKey = (text) => {
  let h = 2166136261;
  for (const c of String(text).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return h.toString(36);
};

// Notes that this version fixed: mark them "fixed" with a short explanation (goes to the Sheet on the next sync)
export function autoFixes(items) {
  return items.filter(f => !isClosed(f) && !f.reopened).map(f => {
    const fix = FIXES[textKey(f.text)];
    return fix && { id: f.id, patch: { status: 'fixed', claudeNote: fix, statusDirty: true } };
  }).filter(Boolean);
}

// Fixed notes leave the app a day after they were fixed. The Sheet keeps them as an archive, so when a Sheet
// is connected they are deleted only once their final state is there (until then just hidden).
// → { stamp: ids that need a fixedAt, hide: Set of ids, remove: ids }
export function tidyFeedback(items, { sheet = false, now = Date.now() } = {}) {
  const fixed = items.filter(f => f.status === 'fixed');
  const old = fixed.filter(f => f.fixedAt && now - f.fixedAt >= DAY);
  return {
    stamp: fixed.filter(f => !f.fixedAt).map(f => f.id),
    hide: new Set(old.map(f => f.id)),
    remove: old.filter(f => !sheet || (f.synced && !f.statusDirty)).map(f => f.id)
  };
}
