// Estimated workout length, computed from the exercises (sets, reps / seconds, rest, timers)
import { phasesOf, totalOf } from './timerEngine.js';

export const SETUP = 20;      // seconds to get into position per set
export const PER_REP = 3.5;   // seconds per rep
export const SWITCH = 40;     // moving to the next exercise / station

function itemSeconds(it) {
  const sides = it.side ? 2 : 1;
  const sets = it.sets || 1;
  const rest = (it.rest || 0) * Math.max(0, sets - 1);
  switch (it.kind) {
    case 'weighted':
    case 'reps': {
      const reps = ((it.lo || 8) + (it.hi || it.lo || 8)) / 2;
      return sets * (SETUP + reps * (it.repSec || PER_REP) * sides) + rest;
    }
    case 'time':
      return sets * (SETUP + (it.hi || 30) * sides) + rest;
    case 'plain': {
      const work = it.dur ? it.dur * sides : 45 * sides;
      return sets * (work + (it.dur ? 10 : 0)) + rest;
    }
    case 'cardio':
      return 35 * 60;
    case 'timer':
      return it.timer ? Math.min(totalOf(phasesOf(it.timer)), 3600) : 600;
    default:
      return 60;
  }
}

// planned seconds of one exercise, split into sets and rests
export function itemPlan(it) {
  const rest = ['weighted', 'reps', 'time', 'plain'].includes(it.kind) ? (it.rest || 0) * Math.max(0, (it.sets || 1) - 1) : 0;
  return { work: itemSeconds(it) - rest, rest };
}

export function estimateMinutes(day) {
  let s = 0;
  for (const b of day.blocks) {
    for (const it of b.items) {
      s += itemSeconds(it);
      s += SWITCH;
    }
  }
  return Math.max(5, Math.round(s / 60 / 5) * 5);
}
