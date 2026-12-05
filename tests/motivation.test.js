import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAYS } from '../src/data/plan.js';
import { seedProgram, sheetSessions } from '../src/lib/seed.js';
import { newSession, asPlanned, skipStep, finishSet, goTo } from '../src/lib/session.js';
import { stepsOf } from '../src/lib/seed.js';
import { prEvents, thenVsNow, weekStats, sessionScore } from '../src/lib/motivation.js';

const program = seedProgram();
const hist = sheetSessions();
const D = 864e5;

test('records timeline from the sheet history', () => {
  const ev = prEvents(program, hist);
  const bench = ev.find(e => e.item.id === 'bench');
  assert.equal(bench.set.w, 55);
  assert.equal(bench.prev.w, 45);
  assert.ok(!ev.find(e => e.item.id === 'hipthrust')); // same both weeks: no record
});

test('then vs now needs two weeks between sessions', () => {
  const now = Date.UTC(2026, 11, 20);
  const s = (t, w, reps) => ({ status: 'done', startedAt: t, log: { bench: { sets: [{ w, reps, done: true }] } } });
  const sessions = [s(now - 30 * D, 50, 6), s(now - 2 * D, 60, 5)];
  const r = thenVsNow(program, sessions, { now });
  assert.equal(r[0].item.id, 'bench');
  assert.ok(r[0].gain > 0.1);
  assert.equal(thenVsNow(program, [s(now - 5 * D, 50, 6), s(now - 2 * D, 60, 5)], { now }).length, 0);
});

test('weekly goal and streak', () => {
  const now = new Date(2026, 11, 10, 9).getTime(); // Thursday
  const mk = (daysAgo) => ({ status: 'done', startedAt: now - daysAgo * D });
  const sessions = [0, 1, 2, 3, 7, 8, 9, 10, 14, 15].map(mk);
  const w = weekStats(sessions, 4, now);
  assert.equal(w.done, 4);
  assert.equal(w.streak, 2); // this week + last week; the week before had only 2
  assert.equal(weekStats([mk(0)], 4, now).streak, 0);
});

test('workout score', () => {
  const A = DAYS.find(d => d.id === 'A');
  let s = newSession(A, hist);
  let guard = 0;
  s = asPlanned(s, A);
  while (!s.cursor.finished && guard++ < 40) s = asPlanned(s, A);
  const full = sessionScore(s, A, hist);
  assert.ok(full.score >= 85, `full ${full.score}`);
  let half = newSession(A, hist);
  guard = 0;
  while (!half.cursor.finished && guard++ < 40) half = skipStep(half, A);
  assert.ok(sessionScore(half, A, hist).score <= 5);
  // bench under target lowers the score
  const bi = stepsOf(A).findIndex(x => x.items[0].id === 'bench');
  let low = goTo(newSession(A, hist), A, bi);
  for (let k = 0; k < 3; k++) low = finishSet(low, A, A.blocks[2].items[0], { w: 50, reps: 4 });
  assert.equal(sessionScore(low, A, hist).targets, 0);
});
