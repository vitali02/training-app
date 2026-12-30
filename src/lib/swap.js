// Swap an exercise (machine busy, spot taken): alternatives that work the same muscles,
// for this workout only (logged as an alternative, the original's history stays clean) or for good (program edit)
import { buildLibrary } from '../data/library.js';
import { musclesOf } from '../data/muscles.js';
import { computeTarget, itemHistory, isAccessory, mround } from './targets.js';
import { e1rm } from './stats.js';
import { allItems } from './seed.js';

const FIELDS = ['hold', 'start', 'repSec', 'name', 'kind', 'lo', 'hi', 'inc', 'load', 'equip', 'note', 'rx', 'dur', 'side', 'climb', 'cap', 'best', 'accessory', 'bring'];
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

// Dips left the plan because of his wrist, but he wants them offered (first) wherever a chest press or fly stands
const OFFER = Object.fromEntries(['pec_deck', 'db_neutral', 'machine_chest', 'db_bench', 'incline_db', 'cable_fly', 'pushups'].map(k => [k, ['dips']]));
export function swapOptions(item, day, program, equip, max = 6) {
  const m = musclesOf(item);
  if (!m) return [];
  const inDay = new Set(allItems(day).map(i => i.id));
  const have = equip ? new Set(equip) : null;
  const strength = STRENGTH.includes(item.kind);
  const offer = OFFER[item.swapId || item.id] || [];
  return buildLibrary(program.days)
    .filter(c => c.id !== item.id && c.id !== item.swapId && !inDay.has(c.id))
    .filter(c => (strength ? STRENGTH.includes(c.kind) : c.kind === item.kind))
    .filter(c => !have || !c.equip || c.equip.every(e => have.has(e)))
    .map(c => ({ c, s: similarity(m, musclesOf(c)) + (c.kind === item.kind ? 1 : 0) + (offer.includes(c.id) ? 100 : 0) }))
    .filter(x => x.s >= 3)
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map(x => x.c);
}

// How heavy an exercise is loaded compared to a barbell lift (dumbbells / kettlebells: per hand / per bell)
const CLASS = {
  barbell: ['bench', 'squat', 'front_squat', 'deadlift', 'trap_bar', 'rdl', 'ohp', 'barbell_row', 'hipthrust', 'curl', 'skullcrusher', 'landmine'],
  db: ['db_bench', 'incline_db', 'db_neutral', 'one_arm_row', 'csr', 'lunge', 'bulgarian', 'step_up', 'hammer', 'incline_curl', 'rear_delt', 'shrug', 'pullover', 'farmers'],
  kb: ['goblet', 'kb_swing'],
  machine: ['pec_deck', 'machine_chest', 'machine_shoulder', 'cable_y', 'leg_curl', 'leg_ext', 'lat_pulldown', 'seated_row', 'pushdown', 'cable_fly', 'lateral', 'facepull', 'calf', 'sled_push'],
  press: ['leg_press']
};
const FACTOR = { barbell: 1, db: 0.4, kb: 0.45, machine: 0.9, press: 1.8 };
const classOf = (id) => Object.keys(CLASS).find(k => CLASS[k].includes(id));

// A starting weight for an alternative never done before, from the original's current working weight
export function estimateWeight(orig, origTarget, alt) {
  const a = classOf(orig.cue || orig.id), b = classOf(alt.id);
  if (!a || !b || orig.load === 'added' || alt.load === 'added' || !origTarget?.w) return null;
  let f = FACTOR[b] / FACTOR[a];
  if (isAccessory(alt) && !isAccessory(orig)) f *= 0.35;  // big lift → small isolation lift
  if (!isAccessory(alt) && isAccessory(orig)) f /= 0.35;
  const reps = alt.lo || 8;
  const w = (e1rm(origTarget.w, origTarget.reps || orig.lo) * f) / (1 + reps / 30);
  return { w: Math.max(alt.inc || 2.5, mround(w, alt.inc || 2.5)), reps };
}

// this workout only: the alternative rides on the original slot (same sets / rest / superset)
export function swapInSession(session, raw, alt, sessions) {
  const fields = { ...pick(alt), cue: alt.cue || alt.id, swapId: alt.id };
  const eff = { ...raw, load: undefined, inc: undefined, equip: undefined, ...fields, isAlt: true };
  const own = itemHistory(alt.id, sessions);
  let tg = computeTarget(eff, own, { deload: !!session.deload });
  if (!own.length && eff.kind === 'weighted') { // never done → estimate from the original's working weight
    const est = estimateWeight(raw, session.targets?.[raw.id]?.w ? session.targets[raw.id] : computeTarget(raw, itemHistory(raw.id, sessions)), eff);
    if (est) tg = { ...tg, ...est, est: raw.name };
  }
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
