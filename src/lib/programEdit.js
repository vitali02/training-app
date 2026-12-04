// Helpers for the workout editor
const clone = (x) => JSON.parse(JSON.stringify(x));

// Editor view: every item gets `link` = superset with the previous item
export function toEditable(day) {
  const d = clone(day);
  for (const b of d.blocks) {
    b.items.forEach((it, i) => {
      const prev = b.items[i - 1];
      it.link = !!(it.group && prev && prev.group === it.group);
    });
  }
  return d;
}

// Back to the stored form: groups + tags (1a/1b/2a…) from the links
export function normalizeDay(day) {
  const d = clone(day);
  let n = 0;
  for (const b of d.blocks) {
    let cur = null;
    b.items.forEach((it, i) => {
      const next = b.items[i + 1];
      const startsGroup = !it.link && next?.link;
      if (startsGroup) { n++; cur = { id: `${d.id}${n}`, k: 0 }; }
      if (it.link && cur) {
        it.group = cur.id; it.tag = `${n}${String.fromCharCode(97 + cur.k++)}`;
      } else if (startsGroup) {
        it.group = cur.id; it.tag = `${n}${String.fromCharCode(97 + cur.k++)}`;
      } else { delete it.group; delete it.tag; cur = null; }
      delete it.link;
    });
  }
  return d;
}

export function moveItem(day, from, to) {
  const d = clone(day);
  const src = d.blocks[from.bi].items;
  // leaving a superset: the item that followed is no longer linked to it
  if (src[from.ii + 1]?.link) src[from.ii + 1].link = false;
  const [it] = src.splice(from.ii, 1);
  it.link = false;
  let ii = to.ii;
  if (from.bi === to.bi && from.ii < to.ii) ii -= 1;
  d.blocks[to.bi].items.splice(Math.max(0, ii), 0, it);
  // the first item of a block can't be linked to a previous one
  for (const b of d.blocks) if (b.items[0]) b.items[0].link = false;
  return d;
}

export function uniqueItemId(base, days) {
  const used = new Set(days.flatMap(d => d.blocks.flatMap(b => b.items.map(i => i.id))));
  if (!used.has(base)) return base;
  let k = 2;
  while (used.has(`${base}_${k}`)) k++;
  return `${base}_${k}`;
}

export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'ex';

export function nextDayId(days) {
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if (!days.some(d => d.id === c)) return c;
  return 'X' + days.length;
}

const COLORS = ['#FFA24C', '#6BB8FF', '#4CD6A4', '#C49BFF', '#FF6B9A', '#FFD84C', '#7DE0E6', '#B8F36B'];
export const colorFor = (i) => COLORS[i % COLORS.length];
