// Pure helpers for the active workout session

// The day as it was when the session started (program edits don't change a running or past workout)
export const sessionDay = (session, program) => session.day || program.days.find(d => d.id === session.dayId);
import { ALTERNATIVES, DAYS } from '../data/plan.js';
import { WRIST, WRIST_FALLBACK } from '../data/wrist.js';
import { buildLibrary } from '../data/library.js';
import { estimateWeight } from './swap.js';
import { computeTarget, itemHistory, doneSets } from './targets.js';
import { stepsOf, allItems } from './seed.js';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// wrist mode: wrist-friendly stand-ins that keep their own history (like a manual swap)
const STAND_IN_FIELDS = ['name', 'kind', 'lo', 'hi', 'inc', 'load', 'equip', 'note', 'rx', 'dur', 'side', 'climb', 'cap', 'best', 'accessory'];
let LIB = null;
export function wristSubs(day) {
  LIB = LIB || Object.fromEntries(buildLibrary(DAYS).map(i => [i.id, i]));
  const subs = {};
  const taken = new Set(allItems(day).map(x => x.id)); // no doubles in one workout
  for (const it of allItems(day)) {
    const to = WRIST[it.id] || WRIST[it.cue];
    if (!to) continue;
    if (to === 'skip') { subs[it.id] = { none: true, wrist: true }; continue; }
    const pick = [to, ...(WRIST_FALLBACK[to] || [])].find(id => LIB[id] && !taken.has(id));
    if (!pick) { subs[it.id] = { none: true, wrist: true }; continue; }
    taken.add(pick);
    const alt = LIB[pick];
    subs[it.id] = { ...Object.fromEntries(STAND_IN_FIELDS.map(k => [k, alt[k]])), cue: alt.cue || alt.id, swapId: alt.id, ramp: false, wrist: true };
  }
  return subs;
}

export function substitutions(day, equip, wrist = false) {
  const w = wrist ? wristSubs(day) : {};
  if (!equip) return w;
  const have = new Set(equip);
  const subs = {};
  for (const it of allItems(day)) {
    if (w[it.id]) { subs[it.id] = w[it.id]; continue; }
    if (!it.equip || it.equip.every(e => have.has(e))) continue;
    const alt = ALTERNATIVES[it.id];
    if (alt && (!alt.needs || alt.needs.every(e => have.has(e)))) subs[it.id] = { ...alt };
    else subs[it.id] = { none: true };
  }
  return { ...subs, ...w };
}

// Item as used in this session (alternative merged in)
export function effItem(item, session) {
  const sub = session?.subs?.[item.id];
  if (!sub) return item;
  if (sub.none) return { ...item, unavailable: true, wristSkip: !!sub.wrist };
  const { needs, none, wrist, ...fields } = sub;
  return { ...item, load: undefined, inc: undefined, equip: undefined, ...fields, isAlt: true };
}

export function makeTargets(day, session, sessions) {
  const targets = {};
  for (const raw of allItems(day)) {
    const it = effItem(raw, session);
    const hist = it.swapId ? itemHistory(it.swapId, sessions) : it.isAlt ? [] : itemHistory(it.id, sessions);
    targets[it.id] = computeTarget(it, hist, { deload: !!session.deload });
    if (it.swapId && !hist.length && it.kind === 'weighted') { // stand-in never done → estimate from the original
      const est = estimateWeight(raw, computeTarget(raw, itemHistory(raw.id, sessions)), it);
      if (est) targets[it.id] = { ...targets[it.id], ...est, est: raw.name };
    }
  }
  return targets;
}

export function newSession(day, sessions, { deload = false, equip = null, wrist = false } = {}) {
  const s = {
    id: newId(), dayId: day.id, source: 'app', status: 'active', startedAt: Date.now(),
    deload, equip, wrist, timed: true, rests: [], subs: {}, log: {}, cursor: { step: 0, sub: 0 }, rest: null,
    day: { ...JSON.parse(JSON.stringify(day)), warmBlock: true }
  };
  s.subs = substitutions(day, equip, wrist);
  for (const [id, sub] of Object.entries(s.subs)) s.log[id] = sub.none ? { sets: [], skipped: true, noEquip: !sub.wrist, wristSkip: !!sub.wrist } : { sets: [], alt: sub.name };
  s.targets = makeTargets(day, s, sessions);
  return s;
}

export const entryOf = (session, id) => session.log?.[id] || { sets: [] };
export const targetSets = (item, session) => session.targets?.[item.id]?.sets ?? item.sets;

// Weight of the lift that already warmed the body up for this one (item.ramp.after): what was lifted today, else today's target
export function priorWeight(item, session) {
  const id = item.ramp?.after;
  if (!id) return null;
  const e = entryOf(session, id);
  if (e.skipped || e.alt) return null;
  const ws = doneSets(e).map(s => s.w).filter(w => w != null);
  return ws.length ? Math.max(...ws) : session.targets?.[id]?.w ?? null;
}

export function itemDone(item, session) {
  const e = entryOf(session, item.id);
  if (e.done || e.skipped) return true;
  if (item.kind === 'cardio' || item.kind === 'timer') return false;
  return (e.sets || []).filter(x => x.done).length >= targetSets(item, session);
}

export const stepDone = (step, session) => step.items.every(it => itemDone(it, session));
export const stepStarted = (step, session) => step.items.some(it => (entryOf(session, it.id).sets || []).some(x => x.done) || entryOf(session, it.id).done);
export const anyLogged = (session) => Object.values(session.log || {}).some(e => (e.sets || []).some(x => x.done) || (e.done && !e.skipped));

function nextOpenStep(steps, session, from) {
  for (let i = from + 1; i < steps.length; i++) if (!stepDone(steps[i], session)) return i;
  for (let i = 0; i <= from && i < steps.length; i++) if (!stepDone(steps[i], session)) return i;
  return -1;
}

const withLog = (session, id, fn) => ({ ...session, log: { ...session.log, [id]: fn(entryOf(session, id)) } });

const markDoneIfComplete = (session, item) => {
  if (itemDone(item, session)) return withLog(session, item.id, e => ({ ...e, done: true }));
  return session;
};

// Log one set and work out where to go next (superset alternation, rest timer, next step)
export function finishSet(session, day, item, set, now = Date.now()) {
  const steps = stepsOf(day);
  const ci = session.cursor.step;
  const step = steps[ci];
  let s = withLog(session, item.id, e => ({ ...e, sets: [...(e.sets || []), { ...set, done: true, at: now }] }));
  s = markDoneIfComplete(s, item);
  return advanceAfter(s, steps, ci, step, item, now, restFactor(set.rir));
}

// an easy set (RIR 3+) needs less rest: RIR 3+ → 60 %, RIR 2 → 80 %, RIR 0–1 / not marked → full
export const restFactor = (rir) => (rir == null ? 1 : rir >= 3 ? 0.6 : rir === 2 ? 0.8 : 1);

function advanceAfter(s, steps, ci, step, item, now, factor = 1) {
  const sub = step.items.findIndex(i => i.id === item.id);
  const eff = (it) => effItem(it, s);
  let restSec = Math.round(((item.rest || 0) * factor) / 5) * 5;
  let cursor = { ...s.cursor };

  if (stepDone(step, s)) {
    const ni = nextOpenStep(steps, s, ci);
    if (ni === -1) cursor = { step: ci, sub, finished: true };
    else cursor = { step: ni, sub: firstOpenSub(steps[ni], s) };
  } else if (step.items.length > 1) {
    // superset: go to the next item in the group that still has sets
    const n = step.items.length;
    let next = sub;
    for (let k = 1; k <= n; k++) { const j = (sub + k) % n; if (!itemDone(eff(step.items[j]), s)) { next = j; break; } }
    cursor = { step: ci, sub: next };
    if (next > sub) restSec = 0; // 1a → 1b straight away
  }
  const rest = restSec > 0 ? { startedAt: now, endsAt: now + restSec * 1000, total: restSec, plan: restSec, after: item.id } : null;
  return { ...s, cursor, rest };
}

// Warm-up sets: logged apart from the working sets (no history / targets / score), short rest after each
export function finishRamp(session, item, set, total, now = Date.now()) {
  const s = withLog(session, item.id, e => ({ ...e, ramp: [...(e.ramp || []), { ...set, at: now }] }));
  // straight on through the warm-up; a short rest only before the first heavy set
  if (s.log[item.id].ramp.length < total) return s;
  return { ...s, rest: { startedAt: now, endsAt: now + 75000, total: 75, plan: 75, after: item.id, warm: true } };
}
export const skipRamp = (session, item) => withLog(session, item.id, e => ({ ...e, rampSkip: true }));

export const firstOpenSub = (step, s) => {
  const i = step.items.findIndex(it => !itemDone(effItem(it, s), s));
  return i < 0 ? 0 : i;
};

// Mark an item complete (cardio / timer / plain "done")
// "Warm-up done": every warm-up exercise of the block counts as done, on to the workout
export function completeWarm(session, day, now = Date.now()) {
  const steps = stepsOf(day);
  const ci = session.cursor.step;
  let s = session;
  for (const it of steps[ci].items) s = withLog(s, it.id, e => (e.done || e.skipped ? e : { ...e, done: true, at: now }));
  let next = steps.findIndex((st, i) => i > ci && !stepDone(st, s));
  if (next < 0) next = Math.min(ci + 1, steps.length - 1);
  return { ...s, rest: null, cursor: { step: next, sub: 0 } };
}

export function completeItem(session, day, item, data = {}, now = Date.now()) {
  const steps = stepsOf(day);
  const ci = session.cursor.step;
  let s = withLog(session, item.id, e => ({ ...e, ...data, done: true, at: now }));
  const step = steps[ci];
  return { ...advanceAfter(s, steps, ci, step, { ...item, rest: 0 }, now), rest: null };
}

// "As planned": fill the remaining sets of every item in the step with the target values
export function asPlanned(session, day, now = Date.now()) {
  const steps = stepsOf(day);
  const ci = session.cursor.step;
  const step = steps[ci];
  let s = session;
  for (const raw of step.items) {
    const it = effItem(raw, s);
    if (it.unavailable) continue;
    const tg = s.targets?.[it.id] || {};
    const e = entryOf(s, it.id);
    if (e.done || e.skipped) continue;
    if (it.kind === 'cardio' || it.kind === 'timer') { s = withLog(s, it.id, x => ({ ...x, done: true, at: now })); continue; }
    const have = (e.sets || []).filter(x => x.done).length;
    const last = (e.sets || []).filter(x => x.done).slice(-1)[0];
    // first time with no weight known: don't invent a weight, just move on
    if (it.kind === 'weighted' && last?.w == null && tg.w == null) { s = withLog(s, it.id, x => ({ ...x, done: true, partial: true })); continue; }
    const add = [];
    for (let k = have; k < (tg.sets ?? it.sets); k++) {
      if (it.kind === 'weighted') add.push({ w: last?.w ?? tg.w ?? 0, reps: tg.reps ?? it.hi, done: true, at: now, auto: true });
      else if (it.kind === 'reps') add.push({ reps: tg.reps ?? it.hi, done: true, at: now, auto: true });
      else if (it.kind === 'time') add.push({ sec: tg.sec ?? it.hi, done: true, at: now, auto: true });
      else add.push({ done: true, at: now, auto: true });
    }
    s = withLog(s, it.id, x => ({ ...x, sets: [...(x.sets || []), ...add], done: true }));
  }
  const ni = nextOpenStep(steps, s, ci);
  return { ...s, rest: null, cursor: ni === -1 ? { step: ci, sub: 0, finished: true } : { step: ni, sub: firstOpenSub(steps[ni], s) } };
}

// "Next" without logging: unstarted items are marked skipped
export function skipStep(session, day) {
  const steps = stepsOf(day);
  const ci = session.cursor.step;
  let s = session;
  for (const it of steps[ci].items) {
    const e = entryOf(s, it.id);
    if (!e.done && !(e.sets || []).some(x => x.done)) s = withLog(s, it.id, x => ({ ...x, skipped: true }));
    else if (!e.done) s = withLog(s, it.id, x => ({ ...x, done: true, partial: true }));
  }
  const ni = nextOpenStep(steps, s, ci);
  return { ...s, rest: null, cursor: ni === -1 ? { step: ci, sub: 0, finished: true } : { step: ni, sub: firstOpenSub(steps[ni], s) } };
}

export function goTo(session, day, stepIndex, sub) {
  const steps = stepsOf(day);
  const st = steps[stepIndex];
  let s = session;
  // leaving an exercise that was only opened to look at: closed again, as it was
  if (stepIndex !== s.cursor.step) for (const it of steps[s.cursor.step]?.items || []) {
    const e = entryOf(s, it.id);
    if (e.reopened != null && !e.done && (e.sets || []).length === e.reopened) s = withLog(s, it.id, x => ({ ...x, done: true, partial: true, reopened: null }));
  }
  // coming back: a skipped exercise, or one closed before all its sets were done, is open again
  for (const it of st.items) {
    const e = entryOf(s, it.id);
    if (e.skipped && !e.noEquip) s = withLog(s, it.id, x => ({ ...x, skipped: false }));
    else if (e.done && e.partial) s = withLog(s, it.id, x => ({ ...x, done: false, partial: false, reopened: (x.sets || []).length }));
  }
  return { ...s, cursor: { step: stepIndex, sub: sub ?? firstOpenSub(st, s) } };
}

export function undoLastSet(session, item) {
  const e = entryOf(session, item.id);
  const sets = [...(e.sets || [])];
  sets.pop();
  return { ...withLog(session, item.id, x => ({ ...x, sets, done: false, partial: false })), rest: null };
}

export function editSet(session, item, idx, patch) {
  return withLog(session, item.id, e => ({ ...e, sets: e.sets.map((x, i) => (i === idx ? { ...x, ...patch } : x)) }));
}

export function setDeload(session, day, sessions, on) {
  const s = { ...session, deload: on };
  s.targets = makeTargets(day, s, sessions);
  return s;
}

export function sessionStats(session, day) {
  let sets = 0, volume = 0;
  for (const it of allItems(day)) {
    const ds = doneSets(entryOf(session, it.id));
    sets += ds.length;
    volume += ds.reduce((a, x) => a + (x.w || 0) * (x.reps || 0), 0);
  }
  return { sets, volume: Math.round(volume) };
}
