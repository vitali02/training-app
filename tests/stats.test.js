import { test } from 'node:test';
import assert from 'node:assert/strict';
import { muscleSets, weeklyLoad, strengthSeries, calendar, holdSeries } from '../src/lib/stats.js';

const day = { id: 'A', color: '#FFA24C', blocks: [{ items: [
  { id: 'a_bike', kind: 'plain', warm: true },
  { id: 'bench', kind: 'weighted', sets: 3 },
  { id: 'lateral', kind: 'weighted', sets: 3 }
] }] };
const program = { days: [day] };
const now = new Date(2026, 11, 9, 12).getTime(); // Wed
const s = (daysAgo, log, extra = {}) => ({ id: 'x' + daysAgo, dayId: 'A', status: 'done', startedAt: now - daysAgo * 864e5, durationSec: 3600, log, ...extra });
const sessions = [
  s(1, { a_bike: { sets: [{ done: true }] }, bench: { sets: [{ w: 60, reps: 5, done: true }, { w: 60, reps: 5, done: true }] }, lateral: { sets: [{ w: 5, reps: 12, done: true }] } }),
  s(9, { bench: { sets: [{ w: 57.5, reps: 5, done: true }] } }),
  s(16, { bench: { sets: [{ w: 55, reps: 6, done: true }] }, kickups: { sets: [{ sec: 4, done: true }, { sec: 7, done: true }] } }, { day: { ...day, blocks: [{ items: [...day.blocks[0].items, { id: 'kickups', kind: 'time', best: true, sets: 2 }] }] } })
];

test('muscle sets: main muscles count 1, helpers ½, warm-up not counted', () => {
  const m = muscleSets(program, sessions, now - 3 * 864e5, now + 864e5);
  assert.equal(m.chest, 2); assert.equal(m.triceps, 2); assert.equal(m.delts, 1 + 1); // bench helper ½×2 + lateral 1
  assert.equal(m.quads, undefined);
});

test('weekly load, strength trend, calendar, hold record', () => {
  const wl = weeklyLoad(program, sessions, 4, now);
  assert.equal(wl.length, 4);
  assert.deepEqual(wl.map(w => w.workouts), [0, 1, 1, 1]);
  assert.equal(wl[3].kg, 60 * 5 * 2 + 5 * 12);
  const st = strengthSeries('bench', sessions);
  assert.deepEqual(st.map(p => p.pr), [true, true, true]);
  assert.ok(st[2].v > st[0].v);
  const cal = calendar(program, sessions, 3, now);
  assert.equal(cal.flatMap(w => w.days).filter(d => d.sessions.length).length, 3);
  assert.deepEqual(holdSeries(sessions).map(p => p.v), [7]);
});

import { HOWTO } from '../src/data/howto/index.js';
import { DAYS } from '../src/data/plan.js';
import { buildLibrary } from '../src/data/library.js';
import { LADDERS } from '../src/data/skills.js';
test('every exercise in the plan, the library and the skill ladders has a full how-to', () => {
  const keys = new Set();
  for (const it of buildLibrary(DAYS)) keys.add(it.cue || it.id);
  for (const L of Object.values(LADDERS)) for (const s of L.stages) keys.add(s.cue || s.id);
  for (const d of DAYS) for (const b of d.blocks) for (const it of b.items) keys.add(it.cue || it.id);
  const missing = [...keys].filter(k => !HOWTO[k]);
  assert.deepEqual(missing, []);
  for (const [k, v] of Object.entries(HOWTO)) for (const l of ['he', 'en']) {
    assert.ok(v[l].steps.length >= 2, `${k}.${l} steps`);
    assert.ok(v[l].cues.length >= 1 && v[l].breath, `${k}.${l} cues/breath`);
  }
});

import { pastVsNow } from '../src/lib/stats.js';
test('old records vs today', () => {
  const rows = pastVsNow([{ id: 'x', status: 'done', startedAt: 1, log: { bench: { sets: [{ w: 60, reps: 5, done: true }] } } }]);
  const b = rows.find(r => r.id === 'bench');
  assert.equal(b.pct, Math.round((60 * (1 + 5 / 30)) / (72.5 * (1 + 4 / 30)) * 100));
  assert.equal(rows.find(r => r.id === 'deadlift').now, null);
});
