// Numbers for the Stats tab: muscle volume, weekly load, strength trend, consistency, skills
import { allItems } from './seed.js';
import { effItem, sessionDay } from './session.js';
import { doneSets, itemHistory } from './targets.js';
import { musclesOf } from '../data/muscles.js';
import { weekStart, DAY } from './motivation.js';

export const e1rm = (w, reps) => (w == null || !reps ? 0 : w * (1 + reps / 30));
const real = (sessions) => sessions.filter(s => s.status === 'done' && s.source !== 'sheet');

// every working item of a session with its done sets (warm-up / mobility left out)
function workItems(s, program) {
  const day = sessionDay(s, program);
  if (!day) return [];
  return allItems(day)
    .map(raw => effItem(raw, s))
    .filter(it => !it.warm && ['weighted', 'reps', 'time'].includes(it.kind))
    .map(it => ({ it, sets: doneSets(s.log?.[it.id]) }))
    .filter(x => x.sets.length);
}

// hard sets per muscle: a set counts 1 for the main muscles, ½ for the helpers
export function muscleSets(program, sessions, from, to) {
  const out = {};
  for (const s of real(sessions)) {
    if (s.startedAt < from || s.startedAt >= to) continue;
    for (const { it, sets } of workItems(s, program)) {
      const m = musclesOf(it);
      if (!m) continue;
      for (const k of m.primary) out[k] = (out[k] || 0) + sets.length;
      for (const k of m.secondary) out[k] = (out[k] || 0) + sets.length / 2;
    }
  }
  return out;
}

// per week (oldest → newest): workouts, minutes, working sets, kg moved (weight × reps, bodyweight not counted)
export function weeklyLoad(program, sessions, weeks = 12, now = Date.now()) {
  const w0 = weekStart(now);
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = weekStart(w0 - i * 7 * DAY + 3 * DAY);
    const ss = real(sessions).filter(s => s.startedAt >= start && s.startedAt < start + 7 * DAY);
    let sets = 0, kg = 0;
    for (const s of ss) for (const { it, sets: st } of workItems(s, program)) {
      sets += st.length;
      if (it.kind === 'weighted' && it.load !== 'added') kg += st.reduce((a, x) => a + (x.w || 0) * (x.reps || 0), 0);
    }
    out.push({ start, workouts: ss.length, minutes: Math.round(ss.reduce((a, s) => a + (s.durationSec || 0), 0) / 60), sets, kg: Math.round(kg) });
  }
  return out;
}

// estimated 1-rep max per session for one exercise (sheet weeks included), oldest → newest, PRs marked
export function strengthSeries(itemId, sessions) {
  const pts = itemHistory(itemId, sessions)
    .map(({ session: s, entry }) => {
      const sets = doneSets(entry);
      if (!sets.length) return null;
      const best = sets.reduce((a, x) => (e1rm(x.w, x.reps) > e1rm(a.w, a.reps) ? x : a), sets[0]);
      const v = e1rm(best.w, best.reps);
      return v ? { at: s.startedAt, sheet: s.source === 'sheet', week: s.week, v: Math.round(v * 10) / 10, set: best } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.at - b.at);
  let top = 0;
  for (const p of pts) { p.pr = p.v > top; if (p.pr) top = p.v; }
  return pts;
}

// exercises worth a strength chart: weighted, with at least 2 sessions
export function strengthItems(program, sessions) {
  const seen = new Map();
  const add = (it) => { if (it.kind === 'weighted' && !seen.has(it.id) && strengthSeries(it.id, sessions).length >= 2) seen.set(it.id, it); };
  for (const d of program.days) for (const it of allItems(d)) add(it);
  // exercises that were swapped in (busy machine, wrist mode) have a history of their own
  for (const s of sessions) for (const sub of Object.values(s.subs || {})) if (sub?.swapId) add({ id: sub.swapId, name: sub.name, kind: sub.kind });
  return [...seen.values()];
}

// training days of the last n weeks: [{ start, days: [{ date, sessions: [{dayId, color}] }] }]
export function calendar(program, sessions, weeks = 12, now = Date.now()) {
  const w0 = weekStart(now);
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = weekStart(w0 - i * 7 * DAY + 3 * DAY);
    const days = [];
    for (let k = 0; k < 7; k++) {
      const d0 = new Date(start); d0.setDate(d0.getDate() + k);
      const a = d0.getTime(), b = a + DAY;
      days.push({
        date: a,
        future: a > now,
        sessions: real(sessions).filter(s => s.startedAt >= a && s.startedAt < b).map(s => {
          const day = sessionDay(s, program);
          return { dayId: s.dayId, color: day?.color || '#8A939E', title: day?.title };
        })
      });
    }
    out.push({ start, days });
  }
  return out;
}

// best freestanding hold per session (kick-up attempts / freestanding stage)
export function holdSeries(sessions, ids = ['kickups', 'hs_free']) {
  return real(sessions)
    .map(s => {
      const secs = ids.flatMap(id => doneSets(s.log?.[id]).map(x => x.sec || 0));
      return secs.length ? { at: s.startedAt, v: Math.max(...secs) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.at - b.at);
}

export function scoreSeries(sessions, n = 20) {
  return real(sessions).filter(s => s.score != null).sort((a, b) => a.startedAt - b.startedAt).slice(-n).map(s => ({ at: s.startedAt, v: s.score, dayId: s.dayId }));
}

// Old records vs today: the best estimated 1RM (or reps for bodyweight) since then
import { PAST_RECORDS } from '../data/pastRecords.js';
export function pastVsNow(sessions) {
  return PAST_RECORDS.map(r => {
    const then = r.bw ? r.reps : e1rm(r.w, r.reps);
    let now = null, best = null;
    if (r.bw) {
      for (const s of sessions) for (const x of doneSets(s.log?.[r.id])) if (!s.log[r.id].alt && (x.reps || 0) > (now || 0)) { now = x.reps; best = x; }
    } else {
      const pts = strengthSeries(r.id, sessions);
      for (const p of pts) if (p.v > (now || 0)) { now = p.v; best = p.set; }
    }
    return { ...r, then: Math.round(then * 10) / 10, now, best, pct: now ? Math.round((now / then) * 100) : null };
  });
}
export const pastE1rm = (id) => { const r = PAST_RECORDS.find(x => x.id === id && !x.bw); return r ? Math.round(e1rm(r.w, r.reps) * 10) / 10 : null; };
