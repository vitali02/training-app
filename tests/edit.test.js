import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAYS } from '../src/data/plan.js';
import { toEditable, normalizeDay, moveItem, uniqueItemId } from '../src/lib/programEdit.js';
import { buildLibrary } from '../src/data/library.js';

const A = DAYS.find(d => d.id === 'A');

test('editable round-trip keeps supersets', () => {
  const back = normalizeDay(toEditable(A));
  const items = back.blocks[2].items;
  assert.deepEqual(items.map(i => i.tag || null), [null, '1a', '1b', '2a', '2b']);
  assert.equal(items[1].group, items[2].group);
  assert.notEqual(items[2].group, items[3].group);
});

test('moving an item and unlinking', () => {
  let d = toEditable(A);
  d = moveItem(d, { bi: 2, ii: 0 }, { bi: 2, ii: 5 }); // bench to the end
  assert.equal(d.blocks[2].items[4].id, 'bench');
  d.blocks[2].items[3].link = false; // break 2a/2b
  const n = normalizeDay(d);
  assert.deepEqual(n.blocks[2].items.map(i => i.tag || null), ['1a', '1b', null, null, null]);
});

test('move across blocks', () => {
  const d = moveItem(toEditable(A), { bi: 0, ii: 0 }, { bi: 3, ii: 0 });
  assert.equal(d.blocks[3].items[0].id, 'a_bike');
  assert.equal(d.blocks[0].items.length, 4);
});

test('library and ids', () => {
  const lib = buildLibrary();
  assert.ok(lib.find(x => x.id === 'bench'));
  assert.ok(lib.find(x => x.id === 'front_lever'));
  assert.equal(uniqueItemId('bench', DAYS), 'bench_2');
  assert.equal(uniqueItemId('leg_press', DAYS), 'leg_press');
});

test('moving 1a out of a superset unlinks 1b', () => {
  const B = DAYS.find(d => d.id === 'B');
  const d = moveItem(toEditable(B), { bi: 1, ii: 2 }, { bi: 1, ii: 0 }); // Hip Thrust (1a) to the top
  assert.equal(d.blocks[1].items.find(i => i.id === 'sideplank').link, false);
  assert.ok(normalizeDay(d).blocks[1].items.every(i => !i.tag));
});

test('equipment to bring + merge into an edited program', async () => {
  const { bringOf, mergeSeedFields } = await import('../src/lib/seed.js');
  assert.deepEqual(bringOf(DAYS.find(d => d.id === 'A')).sort(), ['band', 'foamroller']);
  assert.deepEqual(bringOf(DAYS.find(d => d.id === 'E')).sort(), ['abwheel', 'band', 'jumprope']);
  const edited = { version: 1, edited: true, days: JSON.parse(JSON.stringify(DAYS)).map(d => ({ ...d, blocks: d.blocks.map(b => ({ ...b, items: b.items.map(({ bring, ...i }) => i) })) })) };
  const m = mergeSeedFields(edited);
  assert.deepEqual(bringOf(m.days[0]).sort(), ['band', 'foamroller']);
});

test('estimated length is calculated and reacts to edits', async () => {
  const { estimateMinutes } = await import('../src/lib/estimate.js');
  for (const d of DAYS) { const m = estimateMinutes(d); assert.ok(m >= 45 && m <= 70, `${d.id} ${m}`); }
  const A = JSON.parse(JSON.stringify(DAYS[0]));
  const before = estimateMinutes(A);
  A.blocks[2].items[0].sets = 6;
  assert.ok(estimateMinutes(A) > before);
});
