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
