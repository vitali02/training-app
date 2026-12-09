// Swap an exercise (machine busy, spot taken): alternatives that work the same muscles,
// for this workout only (logged as an alternative, the original's history stays clean) or for good (program edit)
import { buildLibrary } from '../data/library.js';
import { musclesOf } from '../data/muscles.js';
import { computeTarget, itemHistory } from './targets.js';
import { allItems } from './seed.js';

const FIELDS = ['name', 'kind', 'lo', 'hi', 'inc', 'load', 'equip', 'note', 'rx', 'dur', 'side', 'climb', 'cap', 'best', 'accessory', 'bring'];
const pick = (o) => Object.fromEntries(FIELDS.map(k => [k, o[k]]));
const STRENGTH = ['weighted', 'reps', 'time'];

function similarity(a, b) {
  if (!a || !b) return 0;
  let s = 0;
  for (const k of a.primary) s += b.primary.includes(k) ? 3 : b.secondary.includes(k) ? 1 : 0;
  for (const k of a.secondary) s += b.primary.includes(k) || b.secondary.includes(k) ? 0.5 : 0;
  for (const k of b.primary) if (!a.primary.includes(k) && !a.secondary.includes(k)) s -= 0.75;
  if (b.primary.every(k => a.primary.includes(k))) s += 1.5; // same focus, nothing extra
  return s;
}

export function swapOptions(item, day, program, equip, max = 6) {
  const m = musclesOf(item);
  if (!m) return [];
  const inDay = new Set(allItems(day).map(i => i.id));
  const have = equip ? new Set(equip) : null;
  const strength = STRENGTH.includes(item.kind);
  return buildLibrary(program.days)
    .filter(c => c.id !== item.id && c.id !== item.swapId && !inDay.has(c.id))
    .filter(c => (strength ? STRENGTH.includes(c.kind) : c.kind === item.kind))
    .filter(c => !have || !c.equip || c.equip.every(e => have.has(e)))
    .map(c => ({ c, s: similarity(m, musclesOf(c)) + (c.kind === item.kind ? 1 : 0) }))
    .filter(x => x.s >= 3)
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map(x => x.c);
}

// this workout only: the alternative rides on the original slot (same sets / rest / superset)
export function swapInSession(session, raw, alt, sessions) {
  const fields = { ...pick(alt), cue: alt.cue || alt.id, swapId: alt.id };
  const eff = { ...raw, load: undefined, inc: undefined, equip: undefined, ...fields, isAlt: true };
  const tg = computeTarget(eff, itemHistory(alt.id, sessions), { deload: !!session.deload });
  return {
    ...session,
    subs: { ...(session.subs || {}), [raw.id]: fields },
    log: { ...session.log, [raw.id]: { sets: [], alt: alt.name } },
    targets: { ...session.targets, [raw.id]: tg }
  };
}

export function unswap(session, raw, sessions) {
  const subs = { ...(session.subs || {}) };
  delete subs[raw.id];
  const tg = computeTarget(raw, itemHistory(raw.id, sessions), { deload: !!session.deload });
  return { ...session, subs, log: { ...session.log, [raw.id]: { sets: [] } }, targets: { ...session.targets, [raw.id]: tg } };
}

// for good: the slot in that day becomes the other exercise (its own history from now on)
export function swapInProgram(program, dayId, itemId, alt) {
  return {
    ...program,
    days: program.days.map(d => d.id !== dayId ? d : {
      ...d,
      blocks: d.blocks.map(b => ({
        ...b,
        items: b.items.map(it => {
          if (it.id !== itemId) return it;
          const next = { ...it, ...pick(alt), id: alt.id, cue: alt.cue };
          for (const k of [...FIELDS, 'cue', 'ramp']) if (next[k] === undefined) delete next[k];
          return next;
        })
      }))
    })
  };
}
