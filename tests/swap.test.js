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
