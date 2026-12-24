import test from 'node:test';
import assert from 'node:assert/strict';
import { autoFixes, tidyFeedback, textKey } from '../src/lib/feedback.js';
import { mergeSeedFields, seedProgram } from '../src/lib/seed.js';
import { priorWeight } from '../src/lib/session.js';

const now = 1e12, H = 36e5;
test('fixed notes leave the box a day after the fix, open ones never', () => {
  const items = [
    { id: 'open', status: 'open', createdAt: now - 99 * 24 * H },
    { id: 'plan', status: 'planned', fixedAt: now - 48 * H, synced: true },
    { id: 'new', status: 'fixed' },
    { id: 'fresh', status: 'fixed', fixedAt: now - 23 * H, synced: true },
    { id: 'old', status: 'fixed', fixedAt: now - 25 * H, synced: true },
    { id: 'dirty', status: 'fixed', fixedAt: now - 25 * H, synced: true, statusDirty: true }
  ];
  const s = tidyFeedback(items, { sheet: true, now });
  assert.deepEqual(s.stamp, ['new']);
  assert.deepEqual([...s.hide], ['old', 'dirty']);
  assert.deepEqual(s.remove, ['old']); // the Sheet doesn't have the final status of "dirty" yet
  assert.deepEqual(tidyFeedback(items, { now }).remove, ['old', 'dirty']); // no Sheet connected
});

test('notes this version fixed are marked, reopened ones are left alone', () => {
  const text = 'אפשר לעגל חימום לכפולות של 5 ';
  assert.equal(textKey(text), textKey('אפשר לעגל חימום לכפולות של 5.'));
  const r = autoFixes([{ id: 'a', status: 'open', text }, { id: 'b', status: 'open', text, reopened: true }, { id: 'c', status: 'open', text: 'something else' }]);
  assert.deepEqual(r.map(x => [x.id, x.patch.status, x.patch.statusDirty]), [['a', 'fixed', true]]);
});

test('an edited program gets the new Hip Thrust warm-up rule; a warm-up switched off stays off', () => {
  const p = JSON.parse(JSON.stringify(seedProgram())); p.version = 10;
  const ht = () => mergeSeedFields(p).days.flatMap(d => d.blocks.flatMap(b => b.items)).find(i => i.id === 'hipthrust');
  const it = p.days.flatMap(d => d.blocks.flatMap(b => b.items)).find(i => i.id === 'hipthrust');
  it.ramp = true; assert.deepEqual(ht().ramp, { after: 'rdl' });
  it.ramp = false; assert.equal(ht().ramp, false);
  assert.equal(priorWeight({ ramp: { after: 'rdl' } }, { targets: { rdl: { w: 60 } }, log: { rdl: { sets: [{ w: 55, reps: 8, done: true }] } } }), 55);
  assert.equal(priorWeight({ ramp: { after: 'rdl' } }, { targets: { rdl: { w: 60 } }, log: {} }), 60);
  assert.equal(priorWeight({ ramp: { after: 'rdl' } }, { targets: {}, log: { rdl: { skipped: true } } }), null);
});
