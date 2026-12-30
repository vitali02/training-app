import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, PLAN_VERSION } from '../src/data/plan.js';
import { mergeSeedFields, allItems, stepsOf } from '../src/lib/seed.js';
import { computeTarget } from '../src/lib/targets.js';
import { swapOptions } from '../src/lib/swap.js';
import { newSession, goTo, skipStep, finishSet, entryOf, stepDone } from '../src/lib/session.js';
import { repairSession } from '../src/data/repairs.js';
import { FIXES } from '../src/data/fixes.js';
import { textKey } from '../src/lib/feedback.js';

const dayA = DAYS.find(d => d.id === 'A');
const program = { version: PLAN_VERSION, days: DAYS };

test('an exercise closed midway opens again when he comes back, and closes again if he only looked', () => {
  const steps = stepsOf(dayA);
  const i = steps.findIndex(s => s.items.length === 2 && s.items.every(x => x.sets === 3));
  const [a] = steps[i].items;
  let s = goTo(newSession(dayA, []), dayA, i);
  s = finishSet(s, dayA, a, { w: 37.5, reps: 12 });
  s = skipStep({ ...s, rest: null }, dayA);
  assert.ok(stepDone(steps[i], s)); assert.notEqual(s.cursor.step, i);
  const back = goTo(s, dayA, i);
  assert.equal(stepDone(steps[i], back), false);
  assert.equal(entryOf(back, a.id).sets.length, 1);
  const away = goTo(back, dayA, i + 1);
  assert.equal(entryOf(away, a.id).done, true); assert.equal(entryOf(away, a.id).partial, true);
  const more = goTo(finishSet(back, dayA, a, { w: 37.5, reps: 12 }), dayA, i + 1);
  assert.equal(entryOf(more, a.id).sets.length, 2); assert.ok(!entryOf(more, a.id).done);
});

test('v13: overhead press / pike / machine shoulder press leave push day, once; get-up gets a weight', () => {
  const mk = (id, version = 11) => ({ version, days: [{ id: 'A', blocks: [
    { items: [{ id: 'hs_wall', kind: 'time', sets: 3 }, { id, kind: 'weighted', sets: 3, rest: 60, lo: 5, hi: 8 }] },
    { items: [{ id: 'landmine', kind: 'weighted', sets: 3, group: 'A1', tag: '1a' }] }] },
    { id: 'D', blocks: [{ items: [{ id: 'tgu', kind: 'plain', sets: 2, rest: 45, rx: { he: 'x', en: 'x' } }] }] }] });
  const ids = (p) => p.days[0].blocks.flatMap(b => b.items.map(i => i.id));
  for (const [id, v] of [['ohp', 11], ['pike_pu', 11], ['machine_shoulder', 12]]) assert.deepEqual(ids(mergeSeedFields(mk(id, v))), ['hs_wall', 'landmine']);
  const tgu = mergeSeedFields(mk('ohp')).days[1].blocks[0].items[0];
  assert.equal(tgu.kind, 'weighted'); assert.equal(tgu.rx, undefined);
  assert.deepEqual(ids(mergeSeedFields(mk('machine_shoulder', 13))), ['hs_wall', 'machine_shoulder', 'landmine']); // his own later choice stays
  assert.ok(!allItems(dayA).some(i => i.id === 'machine_shoulder'));
});

test('Turkish Get-up: 12 kg × 1 to start, also after old sessions without a weight, and it never climbs by itself', () => {
  const tgu = DAYS.flatMap(allItems).find(i => i.id === 'tgu');
  const h = (...sets) => ({ sets });
  assert.deepEqual([computeTarget(tgu, []).w, computeTarget(tgu, []).reps], [12, 1]);
  assert.equal(computeTarget(tgu, [h({ done: true }, { done: true })]).w, 12);
  const t = computeTarget(tgu, [h({ w: 12, reps: 1 }, { w: 12, reps: 1 })]); assert.deepEqual([t.w, t.reps], [12, 1]);
  assert.equal(computeTarget(tgu, [h({ w: 16, reps: 1 }, { w: 16, reps: 1 })]).w, 16);
});

test('dips: not in the plan, first in the swap list of the chest exercises', () => {
  assert.ok(!DAYS.flatMap(allItems).some(i => i.id === 'dips'));
  const slot = allItems(dayA).find(i => i.id === 'db_neutral');
  assert.equal(swapOptions(slot, dayA, program, null)[0].id, 'dips');
  assert.equal(swapOptions({ id: 'pec_deck', name: 'Pec Deck (forearm pads)', kind: 'weighted' }, dayA, program, null)[0].id, 'dips');
});

test('30 Dec workout: sets 2 and 3 are filled in like set 1, once, and only there', () => {
  const s = { id: 'my9mgftq74c9s3', status: 'done', log: {
    pec_deck: { sets: [{ w: 37.5, reps: 12, rir: 2, at: 5, done: true }], done: true, partial: true },
    lateral: { sets: [{ w: 3.88, reps: 14, at: 6, done: true }], done: true, partial: true }, bench: { sets: [{ w: 50, reps: 5, done: true }] } } };
  const r = repairSession(s);
  assert.deepEqual(r.log.pec_deck.sets.map(x => [x.w, x.reps]), [[37.5, 12], [37.5, 12], [37.5, 12]]);
  assert.deepEqual(r.log.lateral.sets.map(x => [x.w, x.reps]), [[3.88, 14], [3.88, 14], [3.88, 14]]);
  assert.equal(r.log.pec_deck.partial, false); assert.equal(r.log.bench.sets.length, 1);
  assert.equal(repairSession(r), null); assert.equal(repairSession({ ...s, id: 'x' }), null);
  const sub = repairSession({ ...s, subs: { db_neutral: { swapId: 'pec_deck' } }, log: { db_neutral: { ...s.log.pec_deck, alt: 'Pec Deck' }, lateral: s.log.lateral } });
  assert.equal(sub.log.db_neutral.sets.length, 3); assert.equal(sub.log.db_neutral.alt, 'Pec Deck');
});

test('the notes this version answers are found by their text', () => {
  for (const x of ['למה ירד הdips? אני רק שואל אל תשנה', 'להוסיף פה משקל kb 12 kg']) assert.ok(FIXES[textKey(x)]);
});
