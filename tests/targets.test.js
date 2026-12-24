import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTarget, itemHistory, parseSheetLog, hitTarget, warmupLadder, findPR } from '../src/lib/targets.js';
import { DAYS, SHEET_HISTORY } from '../src/data/plan.js';
import { sheetSessions } from '../src/lib/seed.js';

const items = Object.fromEntries(DAYS.flatMap(d => d.blocks.flatMap(b => b.items)).map(i => [i.id, i]));
const sessions = sheetSessions(SHEET_HISTORY);
const target = (id, extra = []) => computeTarget(items[id], itemHistory(id, [...extra, ...sessions]));

test('targets match the Google Sheet', () => {
  assert.deepEqual([target('bench').w, target('bench').reps, target('bench').dir], [57.5, 5, 'up']);
  assert.deepEqual([target('landmine').w, target('landmine').reps], [30, 8]);
  assert.equal(target('lateral').dir, 'first');
  assert.deepEqual([target('rdl').w, target('rdl').reps, target('rdl').dir], [50, 9, 'hold']);
  assert.deepEqual([target('lunge').w, target('lunge').reps], [12, 9]);
  assert.deepEqual([target('hipthrust').w, target('hipthrust').reps, target('hipthrust').dir], [25, 8, 'up']);
  assert.deepEqual([target('nordic').reps, target('nordic').dir], [5, 'hold']);
  assert.deepEqual([target('pullups').w, target('pullups').reps], [7.5, 4]);
  assert.deepEqual([target('csr').w, target('csr').reps], [45, 8]);
  assert.deepEqual([target('pullover').w, target('pullover').reps], [12, 12]); // accessory: needs a 2nd session at the top
  assert.deepEqual([target('hammer').w, target('hammer').reps], [8, 12]); // accessory
});

test('deload after two sessions below range', () => {
  const s = (t, log) => ({ status: 'done', startedAt: t, log: { rdl: { sets: parseSheetLog(log, 'weighted') } } });
  const h = itemHistory('rdl', [s(3e12, '60 7 6 6'), s(2e12, '60 7 7 7')]);
  const t = computeTarget(items.rdl, h);
  assert.deepEqual([t.w, t.reps, t.dir], [55, 8, 'down']);
  const h2 = itemHistory('rdl', [s(3e12, '60 7 6 6'), s(2e12, '60 8 8 8')]);
  assert.equal(computeTarget(items.rdl, h2).dir, 'hold');
});

test('RIR 3+ on every set gives a double jump', () => {
  const sets = [10, 10, 10].map(r => ({ w: 50, reps: r, rir: 3, done: true }));
  const t = computeTarget(items.rdl, [{ sets }]);
  assert.equal(t.w, 60);
});

test('deload session option', () => {
  const t = computeTarget(items.bench, itemHistory('bench', sessions), { deload: true });
  assert.equal(t.w, 52.5);
  assert.equal(t.sets, 2);
});

test('time holds progress by 5 s', () => {
  const h = [{ sets: [{ sec: 30, done: true }, { sec: 31, done: true }, { sec: 30, done: true }] }];
  assert.equal(computeTarget(items.hs_wall, h).sec, 35);
  const h2 = [{ sets: [{ sec: 25, done: true }] }];
  assert.equal(computeTarget(items.hs_wall, h2).sec, 30);
});

test('deload sessions are ignored for history', () => {
  const d = { status: 'done', deload: true, startedAt: 9e12, log: { bench: { sets: parseSheetLog('40 5 5', 'weighted') } } };
  assert.equal(target('bench', [d]).w, 57.5);
});

test('hit target and PR', () => {
  const t = target('bench');
  const entry = { sets: [57.5, 57.5, 57.5].map(w => ({ w, reps: 5, done: true })) };
  assert.equal(hitTarget(items.bench, t, entry), true);
  assert.ok(findPR(items.bench, entry, itemHistory('bench', sessions)));
});

test('warm-up ladder', () => {
  const l = warmupLadder(items.bench, 57.5);
  assert.equal(l[0].w, 20);
  assert.ok(l.every(x => x.w < 57.5));
  assert.deepEqual(warmupLadder(items.lateral, 10), []);
});

test('deload keeps warm-up sets', () => {
  assert.equal(computeTarget(items.a_wallslide, [], { deload: true }).sets, 2);
  assert.equal(computeTarget(items.hs_wall, [], { deload: true }).sets, 2);
});

test('warm-up ladder: bench 57.5 → bar, then ~60/80 %', () => {
  const it = { kind: 'weighted', rest: 180 };
  assert.deepEqual(warmupLadder(it, 57.5), [{ w: 20, reps: 10 }, { w: 35, reps: 5 }, { w: 45, reps: 3 }]);
  assert.deepEqual(warmupLadder({ ...it, group: 'X' }, 60), []);
  assert.deepEqual(warmupLadder({ ...it, ramp: false }, 60), []);
  assert.deepEqual(warmupLadder({ kind: 'weighted', rest: 0, group: 'B1', ramp: true }, 30), [{ w: 20, reps: 8 }, { w: 25, reps: 4 }]);
  assert.deepEqual(warmupLadder({ ...it, load: 'added' }, 10), [{ w: 0, reps: 5 }, { w: 5, reps: 3 }]);
  const heavy = warmupLadder(it, 100);
  assert.equal(heavy.length, 5); assert.ok(heavy.every((x, i) => i === 0 || x.w > heavy[i - 1].w)); assert.ok(heavy.at(-1).w < 100);
});

test('no weight increase when the weight was dropped during the exercise', () => {
  const lat = { id: 'lateral', kind: 'weighted', sets: 3, lo: 12, hi: 15, inc: 1 };
  const dropped = [{ sets: [{ w: 14, reps: 15 }, { w: 12, reps: 15 }, { w: 12, reps: 15 }] }];
  assert.deepEqual([computeTarget(lat, dropped).w, computeTarget(lat, dropped).reps, computeTarget(lat, dropped).dir], [14, 15, 'hold']);
  const clean = { sets: [{ w: 14, reps: 15 }, { w: 14, reps: 15 }, { w: 14, reps: 15 }] };
  assert.equal(computeTarget(lat, [clean, clean]).w, 15);
});

test('accessory lifts: weight up only after 2 sessions at the top, single step', () => {
  const lat = { id: 'lateral', kind: 'weighted', sets: 3, lo: 12, hi: 15, inc: 1 };
  const top = { sets: [1, 2, 3].map(() => ({ w: 12, reps: 15, rir: 3 })) };
  const low = { sets: [{ w: 12, reps: 15 }, { w: 12, reps: 13 }, { w: 12, reps: 12 }] };
  assert.deepEqual([computeTarget(lat, [top, low]).w, computeTarget(lat, [top, low]).confirm], [12, true]);
  assert.equal(computeTarget(lat, [top, top]).w, 13);
  assert.equal(computeTarget({ ...lat, accessory: false }, [top, low]).w, 14); // main-lift rule: +2 steps with RIR 3+
});

test('reps target climbs one rep at a time; a drop is at least one step down', () => {
  const lat = { id: 'lateral', kind: 'weighted', sets: 3, lo: 12, hi: 15, inc: 1.25 };
  const today = [{ sets: [{ w: 3.75, reps: 12 }, { w: 3.75, reps: 10 }, { w: 1.25, reps: 12 }] }];
  assert.deepEqual([computeTarget(lat, today).w, computeTarget(lat, today).reps], [3.75, 12]);
  assert.equal(computeTarget(lat, [{ sets: [{ w: 5, reps: 13 }, { w: 5, reps: 13 }, { w: 5, reps: 14 }] }]).reps, 14);
  const low = { sets: [{ w: 3.75, reps: 9 }, { w: 3.75, reps: 8 }, { w: 3.75, reps: 8 }] };
  assert.equal(computeTarget({ ...lat, inc: 1 }, [low, low]).w, 2.75);
});

test('warm-up weights are round 5 kg steps, always climbing and below the working weight', () => {
  const it = { kind: 'weighted', rest: 180 };
  assert.deepEqual(warmupLadder(it, 55).map(x => x.w), [20, 35, 45]);
  for (let w = 40; w < 80; w += 1.25) assert.equal(warmupLadder(it, w).length, 3, `${w} kg: three sets`);
  assert.equal(warmupLadder(it, 80).length, 5);
  for (let w = 20; w <= 140; w += 1.25) for (const load of [undefined, 'added']) {
    const l = warmupLadder({ ...it, load }, w);
    assert.ok(l.every((x, i) => x.w % 5 === 0 && x.w < w && (i === 0 || x.w > l[i - 1].w)), `${w} ${load}: ${JSON.stringify(l)}`);
  }
  assert.deepEqual(warmupLadder({ ...it, load: 'added' }, 5), [{ w: 0, reps: 5 }]);
});

test('Hip Thrust after RDL: no warm-up unless it is heavier, then one set', () => {
  const ht = items.hipthrust;
  assert.deepEqual(warmupLadder(ht, 60, { prior: 60 }), []);
  assert.deepEqual(warmupLadder(ht, 40, { prior: 60 }), []);
  assert.deepEqual(warmupLadder(ht, 80, { prior: 60 }), [{ w: 55, reps: 5 }]);
  assert.equal(warmupLadder(ht, 80).length, 1); // RDL was skipped
});

test('Face Pull (fixed weight): one heavier set does not move the weight', () => {
  const fp = items.facepull, S = (...ws) => ({ sets: ws.map(w => ({ w, reps: 15, done: true })) });
  const w = (...h) => computeTarget(fp, h).w;
  assert.equal(w(S(6.75, 6.75, 8), S(6.75, 6.75, 6.75)), 6.75);
  assert.equal(w(S(8, 6.75, 6.75)), 6.75);
  assert.equal(w(S(8, 8), S(6.75, 6.75, 6.75)), 6.75);      // a set is missing
  assert.equal(w(S(8, 8, 8), S(6.75, 6.75, 6.75)), 8);       // all sets → the new weight
  assert.equal(w(S(5, 6.75, 6.75, 6.75)), 6.75);             // extra light set first
  assert.equal(w(S(5, 5, 5), S(6.75, 6.75, 6.75)), 5);       // went lighter on purpose
  assert.equal(computeTarget(fp, [S(8, 8, 6.75)]).reps, 15);
});
