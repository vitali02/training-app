import test from 'node:test';
import assert from 'node:assert/strict';
import { trackRest, breakdown, cutsToGoal, timeRows, hasTimes, TIMES_HEADER } from '../src/lib/timing.js';
import { newSession, finishSet, completeWarm, asPlanned, completeItem, sessionDay, effItem, finishRamp } from '../src/lib/session.js';
import { DAYS } from '../src/data/plan.js';
import { stepsOf, seedProgram, sheetSessions } from '../src/lib/seed.js';

const program = seedProgram();
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// a whole workout on a made-up clock. work = seconds per set, walk = extra before the first set, warm = warm-up block
function train(dayId, { work = 45, walk = 60, warm = 600, restUsed = 1 } = {}) {
  const day0 = DAYS.find(d => d.id === dayId);
  let s = newSession(day0, sheetSessions()), now = 1e12;
  s = { ...s, startedAt: now };
  const save = (n, at) => { s = trackRest(s, n, at); };
  const day = sessionDay(s, program), steps = stepsOf(day);
  const sum = { rest: 0, work: 0, walk: 0 };
  let last = null, guard = 0;
  while (!s.cursor.finished && guard++ < 300) {
    const step = steps[s.cursor.step];
    if (step.warm) { now += warm * 1000; save(completeWarm(s, day, now), now); continue; }
    const it = effItem(step.items[s.cursor.sub || 0], s);
    if (s.rest) { const u = s.rest.total * restUsed; now += u * 1000; sum.rest += u; save({ ...s, rest: null }, now); }
    if (it.id !== last && !(s.log[it.id]?.sets || []).length) { now += walk * 1000; sum.walk += walk; }
    last = it.id;
    now += work * 1000; sum.work += work;
    if (['cardio', 'timer'].includes(it.kind)) save(completeItem(s, day, it, {}, now), now);
    else save(finishSet(s, day, it, { w: 20, reps: 8, sec: 30 }, now), now);
  }
  return { s: { ...s, status: 'done', endedAt: now }, sum, warm };
}

test('every second of the workout is in exactly one group, and rests are the real ones', () => {
  for (const id of ['A', 'B', 'D', 'E']) {
    const { s, sum, warm } = train(id);
    const b = breakdown(s, program);
    near(b.warm + b.work + b.rest + b.move + b.pause, b.total, 1, id + ' total');
    near(b.warm, warm, 1, id + ' warm-up'); near(b.rest, sum.rest, 1, id + ' rest');
    near(b.work + b.move, sum.work + sum.walk, 1, id + ' sets + transitions');
    assert.ok(b.move > 0 && b.move <= sum.walk + 1, id + ' transitions ' + b.move + ' of ' + sum.walk);
  }
});

test('a rest that was cut short counts as it really was', () => {
  const full = breakdown(train('A').s, program), half = breakdown(train('A', { restUsed: 0.5 }).s, program);
  near(half.rest, full.rest / 2, 2, 'half');
  near(half.plan.rest, full.plan.rest, 1, 'the plan stays');
});

test('trackRest: once per rest, capped at its end, untouched while it runs', () => {
  const r = { startedAt: 1000, endsAt: 61000, total: 60, plan: 60, after: 'x' };
  assert.equal(trackRest({ rest: r }, { rest: { ...r, endsAt: 91000 } }).rests, undefined); // +30 s, still running
  assert.deepEqual(trackRest({ rest: r }, { rest: null }, 31000).rests, [{ id: 'x', at: 1000, used: 30, plan: 60 }]);
  assert.equal(trackRest({ rest: r }, { rest: null }, 999000).rests[0].used, 60); // the phone slept
  const once = trackRest({ rest: r }, { rest: null }, 31000);
  assert.equal(trackRest({ rest: r }, { ...once, rest: null }, 32000).rests.length, 1);
});

test('warm-up sets, long breaks and "as planned"', () => {
  const day = DAYS.find(d => d.id === 'A');
  let s = { ...newSession(day, sheetSessions()), startedAt: 0 };
  const d = sessionDay(s, program), steps = stepsOf(d);
  const bi = steps.findIndex(x => x.items.some(i => i.id === 'bench')), bench = steps[bi].items[0];
  s = completeWarm(s, d, 300e3);
  s = { ...s, cursor: { step: bi, sub: 0 } };
  s = trackRest(s, finishRamp(s, bench, { w: 20, reps: 10 }, 1, 360e3), 360e3);
  s = trackRest(s, { ...s, rest: null }, 435e3);
  s = finishSet(s, d, bench, { w: 50, reps: 6 }, 480e3); s = trackRest(s, { ...s, rest: null }, 480e3 + 60e3);
  s = finishSet(s, d, bench, { w: 50, reps: 6 }, 540e3 + 1800e3); // half an hour on the phone
  s = trackRest(s, asPlanned(s, d, 2400e3), 2400e3);
  const b = breakdown({ ...s, endedAt: 2400e3 }, program);
  near(b.warm, 300 + 60, 1, 'warm-up block + warm-up set');
  assert.ok(b.pause > 1700 && b.pause < 1800, 'break ' + b.pause);
  near(b.warm + b.work + b.rest + b.move + b.pause, b.total, 1, 'total');
  assert.equal(cutsToGoal({ ...b, total: 4000 }).cuts[0].k, 'pause');
});

test('cuts: nothing within the hour; over it, enough ideas to get close, biggest losses first', () => {
  const fit = breakdown(train('A', { work: 25, walk: 20, warm: 300, restUsed: 0.5 }).s, program);
  assert.ok(fit.total < 3600); assert.deepEqual(cutsToGoal(fit).cuts, []);
  const long = breakdown(train('A', { work: 70, walk: 200, warm: 900 }).s, program);
  const c = cutsToGoal(long);
  assert.ok(c.over > 600 && c.cuts.length >= 2 && c.cuts.length <= 4, JSON.stringify(c));
  assert.ok(c.cuts.every(x => x.sec >= 45)); assert.equal(c.cuts[0].k, 'move');
});

test('workouts from before v0.20: rests are estimated close to the real ones', () => {
  for (const id of ['A', 'B', 'D', 'E']) for (const restUsed of [1, 0.6]) {
    const { s } = train(id, { restUsed });
    const real = breakdown(s, program), est = breakdown({ ...s, timed: undefined, rests: undefined, endedAt: s.endedAt + 7200e3 }, program);
    assert.equal(est.est, true);
    near(est.warm + est.work + est.rest + est.move + est.pause, est.total, 1, id + ' total');
    assert.ok(est.pause < 301, 'the summary left open is not training time');
    if (restUsed === 1) near(est.rest, real.rest, real.rest * 0.05, id + ' rests');
  }
  assert.equal(breakdown(sheetSessions()[0], program), null);
  assert.equal(hasTimes(sheetSessions()[0]), false); assert.equal(hasTimes(train('A').s), true);
});

test('sheet rows match the header', () => {
  const { s } = train('B');
  const rows = timeRows(s, program, '2026-12-24');
  assert.ok(rows.length > 5 && rows.every(r => r.length === TIMES_HEADER.length && r.every(v => v != null && !Number.isNaN(v))));
  assert.equal(rows.at(-1)[3], 'TOTAL');
});
