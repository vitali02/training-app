import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTarget } from '../src/lib/targets.js';
import { stageReady, readySkills, setStage, snoozeSkill } from '../src/lib/skills.js';

const sess = (at, id, sets, extra = {}) => ({ id: 's' + at, status: 'done', startedAt: at, log: { [id]: { sets: sets.map(x => ({ ...x, done: true })) } }, ...extra });
const prog = (item) => ({ days: [{ id: 'A', blocks: [{ items: [item] }] }] });

test('climb: reps +1 per session up to the top', () => {
  const it = { id: 'pike_pu', kind: 'reps', sets: 3, lo: 5, hi: 8, climb: true };
  assert.equal(computeTarget(it, []).reps, 5);
  assert.equal(computeTarget(it, [{ sets: [{ reps: 6 }, { reps: 6 }, { reps: 5 }] }]).reps, 6);
  assert.equal(computeTarget(it, [{ sets: [{ reps: 8 }, { reps: 8 }, { reps: 8 }] }]).reps, 8);
});

test('hold cap and freestanding milestones', () => {
  const c2w = { kind: 'time', sets: 4, lo: 25, hi: 35, cap: 60 };
  assert.equal(computeTarget(c2w, [{ sets: [{ sec: 58 }, { sec: 58 }, { sec: 58 }, { sec: 58 }] }]).sec, 60);
  assert.equal(computeTarget(c2w, [{ sets: [{ sec: 60 }, { sec: 61 }, { sec: 60 }, { sec: 60 }] }]).dir, 'ready');
  const k = { kind: 'time', sets: 6, lo: 0, hi: 5, best: true };
  assert.equal(computeTarget(k, []).sec, 5);
  assert.equal(computeTarget(k, [{ sets: [{ sec: 2 }, { sec: 7 }] }, { sets: [{ sec: 4 }] }]).sec, 10);
});

test('next stage only after the goal twice in a row, and only on approval', () => {
  const it = { id: 'pike_pu', kind: 'reps', sets: 3, lo: 5, hi: 8, climb: true };
  const good = [{ reps: 8 }, { reps: 8 }, { reps: 8 }];
  assert.equal(stageReady(it, [sess(1, 'pike_pu', good)]), null);
  assert.equal(stageReady(it, [sess(1, 'pike_pu', [{ reps: 7 }, { reps: 8 }, { reps: 8 }]), sess(2, 'pike_pu', good)]), null);
  const ss = [sess(1, 'pike_pu', good), sess(2, 'pike_pu', good)];
  const r = stageReady(it, ss);
  assert.equal(r.next.id, 'pike_pu_elev');
  const p = prog(it);
  assert.equal(readySkills(p, ss).length, 1);
  assert.equal(readySkills(snoozeSkill(p, 'pike_pu', r.at), ss).length, 0);
  const moved = setStage(p, 'pike_pu', 1).days[0].blocks[0].items[0];
  assert.equal(moved.id, 'pike_pu_elev'); assert.equal(moved.sets, 3); assert.equal(moved.lo, 5);
  // last stage: nothing to suggest
  assert.equal(stageReady({ ...it, id: 'hspu_wall' }, ss.map(s => ({ ...s, log: { hspu_wall: s.log.pike_pu } }))), null);
});

import { mergeSeedFields } from '../src/lib/seed.js';
test('v8 migration: handstand hold ladder, dips swap, shorter handstand rests', () => {
  const old = { version: 7, edited: true, days: [{ id: 'A', blocks: [
    { items: [{ id: 'a_wallslide', kind: 'plain', rest: 20 }, { id: 'a_wrist', kind: 'plain', dur: 90 }] },
    { items: [{ id: 'my_hs', name: 'Handstand Hold', kind: 'time', sets: 4, lo: 20, hi: 30, rest: 90 }, { id: 'pike_pu', kind: 'reps', sets: 3, lo: 5, hi: 8, rest: 90 }] },
    { items: [{ id: 'dips', name: 'Dips', kind: 'weighted', load: 'added', sets: 3, lo: 6, hi: 8, rest: 0, group: 'A2', tag: '2a' }] }
  ] }, { id: 'E', blocks: [{ items: [{ id: 'kickups', kind: 'time', sets: 6, rest: 90 }] }] }] };
  const p = mergeSeedFields(old);
  const all = p.days.flatMap(d => d.blocks.flatMap(b => b.items));
  const by = (id) => all.find(i => i.id === id);
  assert.equal(by('hs_wall').sets, 4); assert.equal(by('hs_wall').rest, 60); assert.equal(by('hs_wall').cap, 45);
  assert.equal(by('pike_pu'), undefined); assert.equal(by('machine_shoulder'), undefined); // v13: one shoulder press on push day
  assert.equal(by('kickups').rest, 60);
  assert.equal(by('db_neutral').group, 'A2'); assert.equal(by('db_neutral').load, undefined); assert.equal(by('dips'), undefined);
  assert.equal(by('a_wallslide').rest, 0); assert.equal(by('a_wrist').dur, 120);
  assert.equal(mergeSeedFields(p).days[0].blocks[1].items[0].id, 'hs_wall');
});
