// Progression logic — same rules as the Google Sheet formulas:
//  • target = one rep more than the weakest set at the working weight (within the range), same weight
//  • all sets reached the top of the range → +inc, back to the bottom of the range
//  • two sessions in a row below the bottom of the range → −5% (rounded to inc, at least one step down)
//  • RIR 3+ on every set while reaching the top → double jump (+2×inc)
//  • time holds: target = top of range, +5 s once the top was held on every set
//  • deload sessions are ignored for progression

export const mround = (x, inc) => Math.round(x / inc) * inc;
export const fmtW = (w) => (w == null ? '—' : String(Math.round(w * 100) / 100));

export function parseSheetLog(str, kind) {
  const nums = String(str).trim().split(/\s+/).map(Number).filter(n => !Number.isNaN(n));
  if (!nums.length) return [];
  if (kind === 'weighted') {
    const [w, ...reps] = nums;
    if (!reps.length) return [{ w, reps: null, done: true }];
    return reps.map(r => ({ w, reps: r, done: true }));
  }
  if (kind === 'time') return nums.map(s => ({ sec: s, done: true }));
  return nums.map(r => ({ reps: r, done: true }));
}

const doneSets = (entry) => (entry?.sets || []).filter(s => s.done && !s.warmup);

// History of one item, newest first. Skips deload sessions, cancelled ones and alternatives.
// An exercise's own sessions – also the ones where it was swapped in for another slot (machine busy etc.)
const entryFor = (s, itemId) => {
  if (s.log?.[itemId] && !s.log[itemId].alt) return s.log[itemId];
  const slot = Object.keys(s.subs || {}).find(k => s.subs[k]?.swapId === itemId);
  return slot && s.log?.[slot]?.alt ? { ...s.log[slot], alt: undefined } : null;
};
export function itemHistory(itemId, sessions) {
  return sessions
    .filter(s => (s.status === 'done' || s.source === 'sheet') && !s.deload)
    .map(s => ({ at: s.startedAt, session: s, entry: entryFor(s, itemId) }))
    .filter(h => h.entry && doneSets(h.entry).length)
    .sort((a, b) => b.at - a.at)
    .map(h => ({ ...h, sets: doneSets(h.entry) }));
}

const workWeight = (sets) => {
  const ws = sets.map(s => s.w).filter(w => w != null);
  return ws.length ? Math.max(...ws) : null;
};
// Fixed-weight exercises (item.hold): one heavier set is not a new working weight. The weight moves only after
// every set of a session was done at it; otherwise the lower weight of the last sessions stays.
export function holdWeight(item, history, i = 0) {
  const ws = (history[i]?.sets || []).map(s => s.w).filter(w => w != null);
  if (!ws.length) return i + 1 < history.length ? holdWeight(item, history, i + 1) : null;
  const full = [...new Set(ws)].filter(w => ws.filter(x => x === w).length >= item.sets);
  if (full.length) return Math.max(...full);
  const low = Math.min(...ws);
  const before = i + 1 < history.length && i < 4 ? holdWeight(item, history, i + 1) : null;
  return before == null ? low : Math.min(low, before);
}
const minOf = (arr) => (arr.length ? Math.min(...arr) : null);

// Accessory / isolation lifts: small muscles, big relative jumps → the weight goes up only after
// the top of the range on every set in 2 sessions in a row, and never by a double step.
const ACCESSORY_IDS = ['lateral', 'facepull', 'pullover', 'hammer', 'curl', 'incline_curl', 'pushdown', 'skullcrusher', 'cable_fly',
  'rear_delt', 'leg_curl', 'leg_ext', 'calf', 'shrug', 'pec_deck', 'cable_y'];
export const isAccessory = (item) => item.kind === 'weighted' && (item.accessory ?? ACCESSORY_IDS.includes(item.cue || item.id));

export function computeTarget(item, history, opts = {}) {
  const { deload = false } = opts;
  // deload: one set less on the working exercises (warm-up / mobility stay as they are)
  const working = ['weighted', 'reps', 'time'].includes(item.kind) && !item.warm;
  const sets = deload && working ? Math.max(1, item.sets - 1) : item.sets;
  const base = { sets, lo: item.lo, hi: item.hi };

  if (item.kind === 'weighted') {
    // a known starting weight (item.start): used until a session with a weight exists
    if (item.start != null) history = history.filter(h => h.sets.some(s => s.w != null));
    if (!history.length && item.start != null) return { ...base, w: item.start, reps: item.lo, dir: 'hold' };
    if (!history.length) return { ...base, w: null, reps: item.lo, dir: 'first' };
    const cur = history[0].sets;
    const w = workWeight(cur) ?? 0;
    const reps = cur.map(s => s.reps).filter(r => r != null);
    let t;
    if (!reps.length) t = { w, reps: item.lo, dir: 'hold' };
    else if (item.hold) t = { w: holdWeight(item, history) ?? w, reps: item.hi, dir: 'hold' };
    else {
      // only the sets done at the working (heaviest) weight count: a set finished after dropping the weight
      // doesn't earn a weight increase
      const top = cur.filter(s => s.w == null || s.w === w);
      const allTop = top.length >= item.sets;
      const mn = allTop ? minOf(top.map(s => s.reps).filter(r => r != null)) : minOf(reps);
      const prev = history[1] ? minOf(history[1].sets.map(s => s.reps).filter(r => r != null)) : null;
      const acc = isAccessory(item);
      const allRir3 = !acc && top.length > 0 && top.every(s => s.rir != null && s.rir >= 3);
      const topOf = (sets) => { const tt = sets.filter(x => x.w == null || x.w === w); return tt.length >= item.sets && minOf(tt.map(x => x.reps ?? 0)) >= item.hi; };
      const confirmed = !acc || (history[1] && topOf(history[1].sets));
      if (allTop && mn >= item.hi && !confirmed) t = { w, reps: item.hi, dir: 'hold', confirm: true };
      else if (allTop && mn >= item.hi) t = { w: w + item.inc * (allRir3 ? 2 : 1), reps: item.lo, dir: 'up', double: allRir3 };
      else if (mn < item.lo && prev != null && prev < item.lo) t = { w: Math.max(0, Math.min(w - item.inc, mround(w * 0.95, item.inc))), reps: item.lo, dir: 'down' };
      else {
        // step by step: the weakest set at the working weight + 1 rep (not below the bottom of the range)
        const base = minOf(top.map(s => s.reps).filter(r => r != null)) ?? mn;
        t = { w, reps: Math.max(item.lo, Math.min(item.hi, base + 1)), dir: 'hold' };
      }
    }
    if (deload && t.w != null) t = { ...t, w: Math.max(0, mround(t.w * 0.9, item.inc)), reps: item.lo, dir: 'deload' };
    return { ...base, ...t, last: { w, reps } };
  }

  if (item.kind === 'reps' && item.climb) {
    // skill stages: +1 rep per session from the bottom of the range up to the top
    if (!history.length) return { ...base, reps: item.lo, dir: 'first' };
    const mn = minOf(history[0].sets.map(s => s.reps).filter(r => r != null));
    if (mn == null) return { ...base, reps: item.lo, dir: 'hold' };
    const reps = Math.min(item.hi, Math.max(item.lo, mn + 1));
    return { ...base, reps, dir: mn >= item.hi ? 'ready' : reps > mn ? 'up' : 'hold', last: { reps: [mn] } };
  }

  if (item.kind === 'reps') {
    if (!history.length) return { ...base, reps: item.hi, dir: 'first' };
    const reps = history[0].sets.map(s => s.reps).filter(r => r != null);
    const mn = minOf(reps);
    return { ...base, reps: item.hi, dir: mn != null && mn >= item.hi ? 'ready' : 'hold', last: { reps } };
  }

  if (item.kind === 'time' && item.best) {
    // freestanding attempts: the goal is the next milestone above the best hold so far
    const all = history.flatMap(h => h.sets.map(s => s.sec ?? 0));
    const best = all.length ? Math.max(...all) : 0;
    const ms = item.milestones || [5, 10, 20, 30, 45, 60];
    return { ...base, sets: item.sets, sec: ms.find(m => m > best) ?? best + 10, best, dir: best ? 'goal' : 'first' };
  }

  if (item.kind === 'time') {
    if (!history.length) return { ...base, sec: item.hi, dir: 'first' };
    const secs = history[0].sets.map(s => s.sec).filter(x => x != null);
    const mn = minOf(secs);
    // weakest set held the top of the range → +5 s over the weakest set
    if (item.cap && mn != null && mn >= item.cap) return { ...base, sec: item.cap, dir: 'ready', last: { secs } };
    if (mn != null && mn >= item.hi) return { ...base, sec: Math.min(item.cap ?? Infinity, mn + 5), dir: 'up', last: { secs } };
    return { ...base, sec: item.hi, dir: 'hold', last: { secs } };
  }

  return { ...base, dir: 'none' };
}

// Did the logged sets meet the target?
export function hitTarget(item, target, entry) {
  const sets = doneSets(entry);
  if (!target || !sets.length || entry?.alt) return null;
  if (item.kind === 'weighted') {
    if (target.w == null) return null;
    return sets.length >= target.sets && sets.every(s => (s.w ?? 0) >= target.w && (s.reps ?? 0) >= target.reps);
  }
  if (item.kind === 'reps') return sets.length >= target.sets && sets.every(s => (s.reps ?? 0) >= target.reps);
  if (item.kind === 'time' && item.best) return sets.some(s => (s.sec ?? 0) >= target.sec);
  if (item.kind === 'time') return sets.length >= target.sets && sets.every(s => (s.sec ?? 0) >= target.sec);
  return null;
}

export const e1rm = (w, reps) => (w > 0 && reps > 0 ? w * (1 + reps / 30) : 0);

// Personal record: best estimated 1RM (or best reps / seconds) beating all history
export function findPR(item, entry, history) {
  const sets = doneSets(entry);
  if (!sets.length || entry?.alt) return null;
  if (item.kind === 'weighted') {
    const score = (s) => (item.load === 'added' ? e1rm((s.w || 0) + 70, s.reps) : e1rm(s.w, s.reps));
    const best = sets.reduce((a, s) => (score(s) > score(a) ? s : a), sets[0]);
    const prevBest = Math.max(0, ...history.flatMap(h => h.sets.map(score)));
    if (history.length && score(best) > prevBest + 0.01) return best;
    return null;
  }
  const key = item.kind === 'time' ? 'sec' : 'reps';
  const best = sets.reduce((a, s) => ((s[key] || 0) > (a[key] || 0) ? s : a), sets[0]);
  const prevBest = Math.max(0, ...history.flatMap(h => h.sets.map(s => s[key] || 0)));
  if (history.length && (best[key] || 0) > prevBest) return best;
  return null;
}

// Warm-up ladder before the working sets of the main heavy lifts: light → close to the target, fewer reps each step,
// in round 5 kg weights (quick to load). Below 80 kg three sets are enough; from 80 kg the full five-step ladder.
// On by default for heavy barbell lifts (long rest, not in a superset); item.ramp = true / false overrides.
// item.ramp = { after: id }: the body is already warm from that lift → one warm-up set, and only when this lift is heavier.
export const rampOn = (item) => item.kind === 'weighted' && !!(item.ramp ?? (item.rest >= 150 && !item.group));
export function warmupLadder(item, w, { prior = null } = {}) {
  if (!rampOn(item) || w == null || w <= 0) return [];
  if (item.ramp?.after) {
    const one = mround(w * 0.7, 5);
    return prior != null && w <= prior ? [] : one > 0 && one < w ? [{ w: one, reps: 5 }] : [];
  }
  if (item.load === 'added') { const half = mround(w * 0.5, 5); return [{ w: 0, reps: 5 }, ...(half > 0 && half < w ? [{ w: half, reps: 3 }] : [])]; }
  const bar = 20;
  const out = [];
  const push = (x, reps) => { if (x < w && (!out.length || x > out[out.length - 1].w)) out.push({ w: x, reps }); };
  if (w < 40) { push(Math.max(bar, mround(w * 0.5, 5)), 8); push(mround(w * 0.75, 5), 4); return out; }
  push(bar, 10);
  const steps = w >= 80 ? [[0.4, 6], [0.6, 4], [0.75, 3], [0.9, 1]] : [[0.6, 5], [0.8, 3]];
  for (const [p, r] of steps) push(mround(w * p, 5), r);
  return out;
}

export const volumeOf = (entry) => doneSets(entry).reduce((a, s) => a + (s.w || 0) * (s.reps || 0), 0);
export { doneSets };
