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
  assert.deepEqual([target('landmine').w, target('landmine').reps], [30, 10]);
  assert.deepEqual([target('dips').w, target('dips').reps], [0, 8]);
  assert.equal(target('lateral').dir, 'first');
  assert.deepEqual([target('rdl').w, target('rdl').reps, target('rdl').dir], [50, 10, 'hold']);
  assert.deepEqual([target('lunge').w, target('lunge').reps], [12, 10]);
  assert.deepEqual([target('hipthrust').w, target('hipthrust').reps, target('hipthrust').dir], [25, 8, 'up']);
  assert.deepEqual([target('nordic').reps, target('nordic').dir], [5, 'hold']);
  assert.deepEqual([target('pullups').w, target('pullups').reps], [7.5, 4]);
  assert.deepEqual([target('csr').w, target('csr').reps], [45, 8]);
  assert.deepEqual([target('pullover').w, target('pullover').reps], [14, 10]);
  assert.deepEqual([target('hammer').w, target('hammer').reps], [10, 10]);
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
  assert.equal(computeTarget(items.pike_hold, h).sec, 35);
  const h2 = [{ sets: [{ sec: 25, done: true }] }];
  assert.equal(computeTarget(items.pike_hold, h2).sec, 30);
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
  assert.equal(computeTarget(items.pike_hold, [], { deload: true }).sets, 2);
});
