// Where the workout time goes. Built from what a session already records – the moment every set was finished –
// plus the rests as they really were (session.rests, added by trackRest).
import { effItem, entryOf, sessionDay, restFactor } from './session.js';
import { itemPlan, SWITCH, SETUP, PER_REP } from './estimate.js';
import { allItems } from './seed.js';

export const GOAL_MIN = 60;

// A rest that ended (time up, skipped or replaced) is written down with its real length
export function trackRest(before, next, now = Date.now()) {
  const r = before?.rest;
  if (!r || !next || next.rest?.startedAt === r.startedAt) return next;
  const used = Math.max(0, Math.round((Math.min(now, r.endsAt) - r.startedAt) / 1000));
  const rest = { id: r.after, at: r.startedAt, used, plan: r.plan ?? r.total, ...(r.warm ? { warm: true } : {}) };
  return { ...next, rests: [...(next.rests || []).filter(x => x.at !== r.startedAt), rest] };
}

const sum = (a) => a.reduce((x, y) => x + y, 0);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };

// Workouts from before v0.20 saved when every set ended but not how long the rests were: take the planned rest
// (shorter after an easy set, none inside a superset), and never more than the gap leaves after a short set.
function guessRests(marks) {
  const out = [];
  marks.forEach((m, i) => {
    const next = marks.slice(i + 1).find(x => x.at > m.at);
    if (!next || m.ramp || m.row.warm || m.done) return;
    const a = m.row.it, b = next.row.it;
    if (a.group && a.group === b.group && a.id !== b.id && next.row.order > m.row.order) return; // 1a → 1b
    const plan = Math.round(((a.rest || 0) * restFactor(m.rir)) / 5) * 5;
    const used = Math.min(plan, Math.max(0, (next.at - m.at) / 1000 - 25));
    if (used > 0) out.push({ id: a.id, at: m.at, used, plan });
  });
  return out;
}

// → { total, warm, work, rest, move, pause, est (rests are estimated), plan: {warm, work, rest, move}, items: [...] } in seconds
//   warm = warm-up block + warm-up sets · work = sets · move = getting to the next exercise and set up · pause = long breaks
export function breakdown(session, program) {
  if (!session || session.source === 'sheet') return null;
  const day = sessionDay(session, program);
  if (!day) return null;
  const items = [], marks = [];
  for (const raw of allItems(day)) {
    const it = effItem(raw, session), e = entryOf(session, it.id);
    if (it.unavailable || e.skipped) continue;
    const sets = (e.sets || []).filter(s => s.done && s.at);
    const row = { id: it.id, name: it.name, it, order: items.length, sets: sets.length, warm: !!it.warm, gaps: [], auto: sets.some(s => s.auto), ramp: 0, pause: 0, rampN: (e.ramp || []).length, rampReps: sum((e.ramp || []).map(x => x.reps || 0)) };
    for (const x of e.ramp || []) if (x.at) marks.push({ at: x.at, row, ramp: true });
    for (const s of sets) marks.push({ at: s.at, row, rir: s.rir });
    if (!sets.length && e.done && e.at) marks.push({ at: e.at, row, done: true });
    if (sets.length || (e.done && e.at)) items.push(row);
  }
  if (marks.length < 2) return null;
  marks.sort((a, b) => a.at - b.at);
  const real = session.timed ? session.rests || [] : guessRests(marks);
  const rests = real.map(r => [r.at, r.at + r.used * 1000]);
  const resting = (a, b) => sum(rests.map(([x, y]) => Math.max(0, Math.min(b, y) - Math.max(a, x))));
  const warmPlan = sum(items.filter(r => r.warm).map(r => itemPlan(r.it).work + itemPlan(r.it).rest));
  let prev = session.startedAt;
  for (const m of marks) {
    let sec = Math.max(0, (m.at - prev - resting(prev, m.at)) / 1000);
    const per = m.row.warm ? warmPlan : itemPlan(m.row.it).work / (m.row.it.sets || 1); // the warm-up block is one long stretch
    const limit = Math.max(600, per * 2.5); // much longer than any set → a break, not training
    if (sec > limit) { m.row.pause += sec - per; sec = per; }
    if (m.ramp) m.row.ramp += sec; else m.row.gaps.push(sec);
    prev = Math.max(prev, m.at);
  }
  const out = items.map(r => {
    const p = itemPlan(r.it);
    const done = Math.max(1, r.sets || r.it.sets || 1);
    const planWork = (p.work / (r.it.sets || 1)) * done;
    // the first set also holds the walk and the setup: whatever is above a usual set of this exercise
    const gaps = r.gaps.filter(g => g > 1);
    const usual = gaps.length > 1 && !r.auto ? median(gaps.slice(1)) : r.auto || r.it.kind === 'cardio' ? Infinity : p.work / (r.it.sets || 1);
    const move = r.warm || !gaps.length ? 0 : Math.max(0, gaps[0] - usual);
    const mine = real.filter(x => x.id === r.id);
    const work = sum(r.gaps) - move, rest = sum(mine.map(x => x.used)), restPlan = sum(mine.map(x => x.plan));
    const lastAt = Math.max(0, ...(entryOf(session, r.id).sets || []).map(s => s.at || 0));
    const endRest = sum(mine.filter(x => !x.warm && x.at >= lastAt).map(x => x.used)); // rest between this exercise and the next one
    return {
      id: r.id, name: r.name, kind: r.it.kind, main: !!r.it.ramp || (r.it.rest || 0) >= 150, warm: r.warm, sets: r.sets, work, move, ramp: r.ramp, pause: r.pause, rest,
      restPlan, endRest, planWork, planRamp: r.rampN * SETUP + r.rampReps * PER_REP,
      total: work + move + r.ramp + rest, plan: planWork + restPlan + r.rampN * SETUP + r.rampReps * PER_REP + (r.warm ? 0 : SWITCH)
    };
  });
  // old workouts: the summary could stay open for hours, so they end at the last set
  const end = session.timed ? session.endedAt || prev : Math.min(session.endedAt || prev, prev + 300e3);
  const warmRows = out.filter(r => r.warm), rows = out.filter(r => !r.warm);
  const total = Math.max(0, (end - session.startedAt) / 1000);
  const b = {
    warm: sum(warmRows.map(r => r.work)) + sum(rows.map(r => r.ramp)), work: sum(rows.map(r => r.work)),
    rest: sum(out.map(r => r.rest)), move: sum(rows.map(r => r.move))
  };
  return {
    total, est: !session.timed, ...b, pause: Math.max(0, total - b.warm - b.work - b.rest - b.move), items: rows, warmRows,
    plan: { warm: sum(warmRows.map(r => r.plan)) + sum(rows.map(r => r.planRamp)), work: sum(rows.map(r => r.planWork)), rest: sum(out.map(r => r.restPlan)), move: rows.length * SWITCH }
  };
}

// What to shorten to get to the hour: lost time first, then the rests between exercises and in the smaller lifts, then one set
// → { over, cuts: [{ k, name?, sec }] }
export function cutsToGoal(b, goalMin = GOAL_MIN) {
  const over = b.total - goalMin * 60;
  if (over <= 90) return { over: Math.max(0, over), cuts: [] };
  const cand = [];
  const add = (k, sec, name) => { if (sec >= 45) cand.push({ k, sec: Math.round(sec), ...(name ? { name } : {}) }); };
  add('pause', b.pause);
  const lost = [];
  const push = (k, sec, name) => { if (sec >= 60) lost.push({ k, sec: Math.round(sec), ...(name ? { name } : {}) }); };
  push('move', b.move - b.plan.move);
  push('warm', b.warm - b.plan.warm);
  for (const r of b.items) if (r.kind !== 'cardio') push('slow', r.work - r.planWork, r.name);
  cand.push(...lost.sort((x, y) => y.sec - x.sec).slice(0, 3));
  add('endRest', sum(b.items.map(r => Math.max(0, r.endRest - 60))));
  const small = b.items.filter(r => !r.main && r.rest > 0);
  add('rest', sum(small.map(r => r.rest - r.endRest)) * 0.25);
  const setOf = (r) => r.work / r.sets + r.rest / Math.max(1, r.sets - 1);
  const big = small.filter(r => r.sets >= 3).sort((x, y) => setOf(y) - setOf(x))[0];
  if (big) add('set', setOf(big), big.name);
  const cuts = [];
  let left = over;
  for (const c of cand) { if (left <= 0 || cuts.length >= 4) break; cuts.push(c); left -= c.sec; }
  return { over, cuts };
}

// Workouts the times are known for (everything done in the app; sheet imports have no clock)
export const hasTimes = (s) => s.status === 'done' && s.source !== 'sheet' && Object.values(s.log || {}).some(e => e.at || (e.sets || []).some(x => x.at));

// Rows for the "Workout times" tab of the Sheet (one per exercise + a total row)
export const TIMES_HEADER = ['ID', 'Date', 'Workout', 'Exercise', 'Sets', 'Sets s', 'Rest s', 'Rest planned s', 'Transition s', 'Warm-up s', 'Total s', 'Planned s', 'Rests'];
export function timeRows(session, program, date) {
  const b = breakdown(session, program);
  if (!b) return [];
  const R = Math.round, head = [session.id, date, session.dayId];
  const how = b.est ? 'estimated' : 'measured', w = R(sum(b.warmRows.map(r => r.work)));
  const warm = b.warmRows.length ? [[...head, 'Warm-up', b.warmRows.length, 0, 0, 0, 0, w, w, R(sum(b.warmRows.map(r => r.plan))), how]] : [];
  const P = b.plan;
  return [
    ...warm,
    ...b.items.map(r => [...head, r.name, r.sets, R(r.work), R(r.rest), R(r.restPlan), R(r.move), R(r.ramp), R(r.total), R(r.plan), how]),
    [...head, 'TOTAL', sum(b.items.map(r => r.sets)), R(b.work), R(b.rest), R(P.rest), R(b.move), R(b.warm), R(b.total), R(P.warm + P.work + P.rest + P.move), how]
  ];
}
