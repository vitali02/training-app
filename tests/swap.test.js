import { test } from 'node:test';
import assert from 'node:assert/strict';
import { swapOptions, swapInSession, unswap, swapInProgram } from '../src/lib/swap.js';
import { effItem } from '../src/lib/session.js';
import { seedProgram } from '../src/lib/seed.js';

const program = seedProgram();
const dayB = program.days.find(d => d.id === 'B');
const nordic = dayB.blocks.flatMap(b => b.items).find(i => i.id === 'nordic');

test('alternatives for a busy spot work the same muscles', () => {
  const opts = swapOptions(nordic, dayB, program, null);
  assert.ok(opts.length >= 2);
  assert.ok(opts.some(o => o.id === 'leg_curl'));
  assert.ok(opts.every(o => o.id !== 'rdl')); // already in today's workout
});

test('swap for this workout only, then back; or for good', () => {
  const s0 = { id: 's', subs: {}, log: { nordic: { sets: [] } }, targets: {} };
  const legCurl = swapOptions(nordic, dayB, program, null).find(o => o.id === 'leg_curl');
  const s1 = swapInSession(s0, nordic, legCurl, []);
  const eff = effItem(nordic, s1);
  assert.equal(eff.name, legCurl.name); assert.equal(eff.kind, 'weighted'); assert.equal(eff.sets, nordic.sets); assert.ok(eff.isAlt);
  assert.equal(s1.log.nordic.alt, legCurl.name);
  assert.equal(effItem(nordic, unswap(s1, nordic, [])).name, nordic.name);
  const p = swapInProgram(program, 'B', 'nordic', legCurl);
  const moved = p.days.find(d => d.id === 'B').blocks.flatMap(b => b.items).find(i => i.id === 'leg_curl');
  assert.equal(moved.sets, nordic.sets); assert.equal(moved.rest, nordic.rest);
});

import { estimateWeight } from '../src/lib/swap.js';
test('a new alternative gets a starting weight from the original', () => {
  const bench = { id: 'bench', kind: 'weighted', lo: 5, hi: 6 };
  const dbn = { id: 'db_neutral', kind: 'weighted', lo: 8, hi: 10, inc: 2 };
  const est = estimateWeight(bench, { w: 60, reps: 5 }, dbn);
  assert.ok(est.w >= 18 && est.w <= 26, String(est.w)); // per dumbbell
  const legCurl = { id: 'leg_curl', kind: 'weighted', lo: 10, hi: 12, inc: 2.5 };
  const rdl = { id: 'rdl', kind: 'weighted', lo: 8, hi: 10 };
  assert.ok(estimateWeight(rdl, { w: 60, reps: 8 }, legCurl).w <= 25);
  assert.equal(estimateWeight({ id: 'pullups', kind: 'weighted', load: 'added' }, { w: 10, reps: 5 }, legCurl), null);
});

import { itemHistory, computeTarget } from '../src/lib/targets.js';
test('a swapped-in exercise builds its own history and gets a next target', () => {
  const raw = { id: 'csr', name: 'Chest Supported Row', kind: 'weighted', sets: 3, lo: 8, hi: 10, inc: 2 };
  const alt = { id: 'seated_row', name: 'Seated Cable Row', kind: 'weighted', lo: 8, hi: 12, inc: 2.5 };
  let s = swapInSession({ id: 's', status: 'done', startedAt: 5, subs: {}, log: { csr: { sets: [] } }, targets: {} }, raw, alt, []);
  s = { ...s, log: { csr: { ...s.log.csr, sets: [{ w: 47.5, reps: 8, done: true }, { w: 47.5, reps: 10, done: true }, { w: 47.5, reps: 8, done: true }] } } };
  const h = itemHistory('seated_row', [s]);
  assert.equal(h.length, 1);
  assert.equal(itemHistory('csr', [s]).length, 0); // the original stays clean
  assert.deepEqual([computeTarget({ ...raw, ...alt }, h).w, computeTarget({ ...raw, ...alt }, h).reps], [47.5, 9]);
});

import { newSession } from '../src/lib/session.js';
test('wrist mode: wrist-loading exercises get stand-ins with their own history, stretches on the hands drop out', () => {
  const p = seedProgram();
  const A = p.days.find(d => d.id === 'A');
  const hist = [{ id: 'h', status: 'done', startedAt: 1, dayId: 'A', log: { bench: { sets: [{ w: 60, reps: 5, done: true }] } } }];
  const s = newSession(A, hist, { wrist: true });
  const it = (id) => effItem(A.blocks.flatMap(b => b.items).find(i => i.id === id), s);
  assert.equal(it('bench').name, 'Pec Deck (forearm pads)'); assert.equal(it('bench').swapId, 'pec_deck');
  assert.ok(s.targets.bench.w > 0 && s.targets.bench.est); // estimated from the bench
  assert.equal(it('hs_wall').name, 'Hollow Hold');
  assert.ok(s.log.a_wrist.skipped && s.log.a_wrist.wristSkip);
  assert.equal(it('facepull').isAlt, undefined); // untouched
  const normal = newSession(A, hist, {});
  assert.equal(effItem(A.blocks.flatMap(b => b.items).find(i => i.id === 'bench'), normal).name, 'Bench Press');
});

test('wrist mode never doubles an exercise inside one workout', () => {
  const p = seedProgram();
  for (const d of p.days) {
    const s = newSession(d, [], { wrist: true });
    const names = d.blocks.flatMap(b => b.items).map(i => effItem(i, s)).filter(i => !i.unavailable).map(i => i.name);
    assert.equal(new Set(names).size, names.length, d.id + ': ' + names.join(', '));
  }
  const E = p.days.find(d => d.id === 'E');
  const sE = newSession(E, [], { wrist: true });
  const n = (id) => effItem(E.blocks.flatMap(b => b.items).find(i => i.id === id), sE).name;
  assert.notEqual(n('shoulder_taps'), 'Wall Shoulder Taps'); assert.notEqual(n('wall_walk'), 'Wall Walk');
  const A = p.days.find(d => d.id === 'A');
  const sA = newSession(A, [], { wrist: true });
  assert.equal(effItem(A.blocks.flatMap(b => b.items).find(i => i.id === 'db_neutral'), sA).name, 'Machine Chest Press (neutral)');
});
