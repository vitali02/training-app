// Motivation features: personal records timeline, "a month ago vs today", weekly goal + streak, workout score
import { e1rm, doneSets, itemHistory, hitTarget } from './targets.js';
import { allItems } from './seed.js';
import { effItem, entryOf, targetSets } from './session.js';

export const DAY = 864e5;
const TRACKED = ['weighted', 'reps', 'time'];

// One comparable number per set: estimated 1RM (weighted), reps, or seconds
export function setScore(item, s) {
  if (item.kind === 'weighted') return item.load === 'added' ? e1rm((s.w || 0) + 70, s.reps) : e1rm(s.w, s.reps);
  if (item.kind === 'time') return s.sec || 0;
  return s.reps || 0;
}
const bestSet = (item, sets) => sets.reduce((a, s) => (setScore(item, s) > setScore(item, a) ? s : a), sets[0]);

// Every time an exercise beat its previous best. The first time an exercise is logged is the baseline, not a record.
export function prEvents(program, sessions) {
  const seen = new Map();
  for (const d of program.days) for (const it of allItems(d)) if (TRACKED.includes(it.kind) && !seen.has(it.id)) seen.set(it.id, it);
  const events = [];
  for (const it of seen.values()) {
    const hist = [...itemHistory(it.id, sessions)].reverse(); // oldest first
    let best = null;
    for (const h of hist) {
      const b = bestSet(it, h.sets);
      const sc = setScore(it, b);
      if (best != null && sc > best.score + 0.01) {
        events.push({ item: it, set: b, at: h.at, session: h.session, prev: best.set, gain: best.score ? (sc - best.score) / best.score : 0 });
      }
      if (best == null || sc > best.score) best = { score: sc, set: b };
    }
  }
  return events.sort((a, b) => b.at - a.at);
}

// "Then vs now" for the main weighted lifts: the latest session against the one closest to 4 weeks earlier (at least 2 weeks)
export function thenVsNow(program, sessions, { max = 2, now = Date.now() } = {}) {
  const out = [];
  const seen = new Set();
  for (const d of program.days) for (const it of allItems(d)) {
    if (it.kind !== 'weighted' || it.warm || seen.has(it.id)) continue;
    seen.add(it.id);
    const hist = itemHistory(it.id, sessions); // newest first
    if (hist.length < 2 || now - hist[0].at > 21 * DAY) continue;
    const latest = hist[0];
    const older = hist.filter(h => latest.at - h.at >= 14 * DAY);
    if (!older.length) continue;
    const then = older.reduce((a, h) => (Math.abs(latest.at - h.at - 28 * DAY) < Math.abs(latest.at - a.at - 28 * DAY) ? h : a));
    const a = bestSet(it, then.sets), b = bestSet(it, latest.sets);
    const sa = setScore(it, a), sb = setScore(it, b);
    if (!sa || sb <= sa) continue;
    out.push({ item: it, then, now: latest, thenSet: a, nowSet: b, gain: (sb - sa) / sa, weeks: Math.round((latest.at - then.at) / (7 * DAY)) });
  }
  return out.sort((x, y) => y.gain - x.gain).slice(0, max);
}

// Week = Sunday..Saturday. Streak = consecutive weeks that met the goal (this week counts once it's met).
export const weekStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
export function weekStats(sessions, goal = 4, now = Date.now()) {
  const done = sessions.filter(s => s.status === 'done' && s.source !== 'sheet');
  const count = (start) => done.filter(s => s.startedAt >= start && s.startedAt < start + 7 * DAY).length;
  const thisWeek = weekStart(now);
  const doneThisWeek = count(thisWeek);
  let streak = doneThisWeek >= goal ? 1 : 0;
  const first = done.length ? Math.min(...done.map(s => s.startedAt)) : now;
  for (let w = thisWeek - 7 * DAY; w >= weekStart(first); w -= 7 * DAY) {
    // a week of the past can also be shifted by an hour of DST; recompute its start from a mid-week time
    const ws = weekStart(w + 3 * DAY);
    if (count(ws) >= goal) streak++; else break;
  }
  return { done: doneThisWeek, goal, streak };
}

// Workout score 1–100: targets hit (per set) 55 · completion of the working exercises 35 · records up to 10.
// Without exercises that have targets (e.g. cardio day) completion carries 90.
export function sessionScore(session, day, sessions) {
  const others = sessions.filter(s => s.id !== session.id);
  let tSum = 0, tN = 0, cSum = 0, cN = 0, prs = 0;
  for (const raw of allItems(day)) {
    if (raw.warm) continue;
    const it = effItem(raw, session);
    if (it.unavailable) continue;
    const e = entryOf(session, it.id);
    const sets = doneSets(e);
    const need = targetSets(it, session);
    cN++;
    if (it.kind === 'cardio' || it.kind === 'timer') cSum += e.done && !e.skipped ? 1 : 0;
    else cSum += Math.min(1, sets.length / Math.max(1, need));
    const tg = session.targets?.[it.id];
    if (TRACKED.includes(it.kind) && !it.isAlt && tg && hitTarget(it, tg, e) != null) {
      const ok = sets.filter(s => (it.kind === 'weighted' ? (s.w ?? 0) >= tg.w && (s.reps ?? 0) >= tg.reps
        : it.kind === 'reps' ? (s.reps ?? 0) >= tg.reps : (s.sec ?? 0) >= tg.sec)).length;
      tSum += Math.min(1, ok / Math.max(1, tg.sets)); tN++;
      const hist = itemHistory(it.id, others);
      if (hist.length && sets.length) {
        const prev = Math.max(...hist.flatMap(h => h.sets.map(s => setScore(it, s))));
        if (setScore(it, bestSet(it, sets)) > prev + 0.01) prs++;
      }
    }
  }
  const completion = cN ? cSum / cN : 0;
  const targets = tN ? tSum / tN : null;
  const base = targets == null ? completion * 90 : targets * 55 + completion * 35;
  const score = Math.round(Math.max(1, Math.min(100, base + Math.min(10, prs * 5))));
  return { score, targets, completion, prs };
}
