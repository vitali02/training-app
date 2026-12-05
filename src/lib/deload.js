// Deload week + automatic deload suggestion
import { computeTarget, itemHistory } from './targets.js';
import { activeProgramOf, activeDays } from './programs.js';
import { allItems } from './seed.js';

const WEEK = 7 * 864e5;
export const DELOAD_EVERY_WEEKS = 6;

// settings.deloadWeek = { programId, startedAt }. Active until every workout of the program
// was done as a deload after startedAt (or 14 days passed).
export function deloadWeekState(settings, program, sessions, now = Date.now()) {
  const dw = settings?.deloadWeek;
  if (!dw) return null;
  const pr = program.programs?.find(p => p.id === dw.programId);
  if (!pr || !pr.dayIds.length || now - dw.startedAt > 2 * WEEK) return null;
  const done = new Set(sessions.filter(s => s.status === 'done' && s.deload && s.startedAt >= dw.startedAt && pr.dayIds.includes(s.dayId)).map(s => s.dayId));
  const remaining = pr.dayIds.filter(id => !done.has(id));
  if (!remaining.length) return null;
  return { ...dw, program: pr, total: pr.dayIds.length, done: pr.dayIds.length - remaining.length, remaining };
}

export const autoDeload = (state, dayId) => !!state && state.remaining.includes(dayId);

// Suggest a deload week: 6+ weeks of training since the last deload, or 2+ main lifts whose next target went down
export function deloadSuggestion(settings, program, sessions, now = Date.now()) {
  if (deloadWeekState(settings, program, sessions, now)) return null;
  if ((settings?.deloadSnoozeUntil || 0) > now) return null;
  if (!activeProgramOf(program)) return null;
  const app = sessions.filter(s => s.status === 'done' && s.source !== 'sheet');
  if (!app.length) return null;
  const lastDeload = Math.max(0, ...app.filter(s => s.deload).map(s => s.startedAt));
  const since = lastDeload || Math.min(...app.map(s => s.startedAt));
  const weeks = Math.floor((now - since) / WEEK);
  if (weeks >= DELOAD_EVERY_WEEKS) return { reason: 'weeks', weeks };
  const downs = activeDays(program).flatMap(allItems)
    .filter(it => it.kind === 'weighted' && !it.warm)
    .filter(it => computeTarget(it, itemHistory(it.id, sessions)).dir === 'down')
    .map(it => it.name);
  if (downs.length >= 2) return { reason: 'stall', items: [...new Set(downs)] };
  return null;
}
