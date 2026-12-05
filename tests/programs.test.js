import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAYS } from '../src/data/plan.js';
import { seedProgram } from '../src/lib/seed.js';
import { normalizeProgram, singleDays, activeDays, assignDay, programOfDay } from '../src/lib/programs.js';
import { nextDayId, queueOrder } from '../src/lib/programs.js';

test('old program without programs becomes one main program', () => {
  const p = normalizeProgram({ version: 2, days: DAYS });
  assert.equal(p.programs.length, 1);
  assert.deepEqual(activeDays(p).map(d => d.id), ['A', 'B', 'C', 'D', 'E']);
  assert.equal(singleDays(p).length, 0);
});

test('single workouts are outside the queue', () => {
  let p = seedProgram();
  p = normalizeProgram({ ...p, days: [...p.days, { id: 'F', title: { en: 'Metcon' }, blocks: [] }] });
  assert.deepEqual(singleDays(p).map(d => d.id), ['F']);
  const sessions = [{ status: 'done', dayId: 'B', startedAt: 1 }, { status: 'done', dayId: 'F', startedAt: 2 }];
  assert.equal(nextDayId(sessions, queueOrder(p)), 'C'); // the metcon doesn't move the queue
  p = assignDay(p, 'F', 'main');
  assert.equal(programOfDay(p, 'F').id, 'main');
  p = assignDay(p, 'F', null);
  assert.equal(programOfDay(p, 'F'), null);
});

test('deload week runs one full cycle of the active program', async () => {
  const { deloadWeekState, deloadSuggestion, autoDeload } = await import('../src/lib/deload.js');
  const p = seedProgram();
  const start = Date.UTC(2026, 11, 5);
  const settings = { deloadWeek: { programId: 'main', startedAt: start } };
  let sessions = [];
  let st = deloadWeekState(settings, p, sessions, start + 1000);
  assert.equal(st.remaining.length, 5);
  assert.ok(autoDeload(st, 'C'));
  sessions = ['A', 'B', 'C', 'D'].map((d, i) => ({ status: 'done', deload: true, dayId: d, startedAt: start + (i + 1) * 864e5 }));
  st = deloadWeekState(settings, p, sessions, start + 5 * 864e5);
  assert.deepEqual(st.remaining, ['E']);
  sessions.push({ status: 'done', deload: true, dayId: 'E', startedAt: start + 6 * 864e5 });
  assert.equal(deloadWeekState(settings, p, sessions, start + 7 * 864e5), null);
  // suggestion after 6 weeks without a deload
  const old = [{ status: 'done', dayId: 'A', startedAt: start - 43 * 864e5 }];
  assert.equal(deloadSuggestion({}, p, old, start).reason, 'weeks');
  assert.equal(deloadSuggestion({ deloadSnoozeUntil: start + 1 }, p, old, start), null);
});
