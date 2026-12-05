import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAYS } from '../src/data/plan.js';
import { sheetSessions, stepsOf } from '../src/lib/seed.js';
import { newSession, finishSet, asPlanned, skipStep, goTo, effItem, anyLogged, substitutions } from '../src/lib/session.js';

const A = DAYS.find(d => d.id === 'A');
const hist = sheetSessions();

test('superset alternates 1a → 1b → rest → 1a', () => {
  const steps = stepsOf(A);
  const si = steps.findIndex(s => s.group === 'A1');
  let s = goTo(newSession(A, hist), A, si);
  const [a, b] = steps[si].items;
  s = finishSet(s, A, a, { w: 30, reps: 10 }, 1000);
  assert.equal(s.cursor.sub, 1);
  assert.equal(s.rest, null);
  s = finishSet(s, A, b, { w: 7, reps: 15 }, 2000);
  assert.equal(s.cursor.sub, 0);
  assert.equal(s.rest.total, 60);
});

test('single exercise: rest then next step after last set', () => {
  const steps = stepsOf(A);
  const bi = steps.findIndex(s => s.items[0].id === 'bench');
  let s = goTo(newSession(A, hist), A, bi);
  const bench = steps[bi].items[0];
  for (let k = 0; k < 3; k++) s = finishSet(s, A, bench, { w: 57.5, reps: 5 }, 1000 + k);
  assert.equal(s.cursor.step, bi + 1);
  assert.equal(s.rest.total, 180);
  assert.ok(anyLogged(s));
});

test('as planned + skip walk to the end', () => {
  let s = newSession(A, hist);
  s = asPlanned(s, A);
  assert.equal(s.log.a_bike.done, true);
  let guard = 0;
  while (!s.cursor.finished && guard++ < 50) s = skipStep(s, A);
  assert.ok(s.cursor.finished);
});

test('outdoor substitutions', () => {
  const subs = substitutions(A, ['bar', 'dipbars', 'bands']);
  assert.equal(subs.bench.name.startsWith('Push-ups'), true);
  assert.equal(subs.dips, undefined);
  const s = newSession(A, hist, { equip: ['bar', 'dipbars', 'bands'] });
  assert.equal(effItem(A.blocks[2].items[0], s).kind, 'reps');
});

test('alternatives are kept out of the real exercise history', async () => {
  const { itemHistory } = await import('../src/lib/targets.js');
  const D = DAYS.find(d => d.id === 'D');
  let s = newSession(D, hist, { equip: ['bar', 'dipbars', 'bands'] });
  s = asPlanned(goTo(s, D, stepsOf(D).findIndex(x => x.group === 'D1')), D);
  assert.equal(s.log.csr.alt, 'Australian Row');
  const h = itemHistory('csr', [...hist, { ...s, status: 'done' }]);
  assert.equal(h[0].session.source, 'sheet');
});

test('outdoor replaces cardio machines and the kettlebell EMOM', () => {
  const C = DAYS.find(d => d.id === 'C');
  const E = DAYS.find(d => d.id === 'E');
  const eq = ['bar', 'dipbars', 'bands'];
  const sc = newSession(C, hist, { equip: eq });
  const cardio = effItem(C.blocks[1].items[0], sc);
  assert.ok(cardio.options.every(o => !/חתירה|אופניים/.test(o.he)));
  const se = newSession(E, hist, { equip: eq });
  assert.equal(effItem(E.blocks[2].items[0], se).name, 'Run intervals');
  assert.match(effItem(E.blocks[2].items[1], se).timer.stations[0].en, /Burpees/);
  // full gym: nothing replaced
  assert.equal(Object.keys(newSession(C, hist).subs).length, 0);
});
