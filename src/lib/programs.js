// Programs (ordered sets of workouts with their own queue) and single workouts.
// Stored in meta/program: { days: [...all workouts], programs: [{ id, name, dayIds }], activeProgram }
// A workout that is in no program is a single workout (e.g. a one-off metcon).
export const MAIN_PROGRAM = { id: 'main', name: { he: 'כוח · שליטה · כושר', en: 'Strength · Control · Fitness' } };

export function normalizeProgram(p) {
  if (!p) return p;
  const days = p.days || [];
  let programs = p.programs;
  if (!Array.isArray(programs)) programs = [{ ...MAIN_PROGRAM, dayIds: days.map(d => d.id) }];
  const ids = new Set(days.map(d => d.id));
  programs = programs.map(pr => ({ ...pr, dayIds: (pr.dayIds || []).filter(id => ids.has(id)) }));
  const activeProgram = programs.some(pr => pr.id === p.activeProgram) ? p.activeProgram : programs[0]?.id || null;
  return { ...p, programs, activeProgram };
}

export const activeProgramOf = (p) => p.programs?.find(pr => pr.id === p.activeProgram) || null;
export const programDays = (p, pr) => (pr ? pr.dayIds.map(id => p.days.find(d => d.id === id)).filter(Boolean) : []);
export const activeDays = (p) => programDays(p, activeProgramOf(p));
export const programOfDay = (p, dayId) => p.programs?.find(pr => pr.dayIds.includes(dayId)) || null;
export const singleDays = (p) => p.days.filter(d => !programOfDay(p, d.id));

// Move a workout into a program (at the end) or out to the singles (programId = null)
export function assignDay(p, dayId, programId) {
  const programs = p.programs.map(pr => ({ ...pr, dayIds: pr.dayIds.filter(id => id !== dayId) }));
  if (programId) {
    const pr = programs.find(x => x.id === programId);
    if (pr) pr.dayIds.push(dayId);
  }
  return { ...p, programs };
}

// Next day in the queue: the one after the last completed workout (app sessions only)
export function nextDayId(sessions, order = []) {
  if (!order.length) return null;
  const last = sessions.filter(s => s.status === 'done' && s.source !== 'sheet' && order.includes(s.dayId)).sort((a, b) => b.startedAt - a.startedAt)[0];
  if (!last) return order[0];
  const i = order.indexOf(last.dayId);
  return order[(i + 1) % order.length];
}

export const queueOrder = (program) => activeProgramOf(program)?.dayIds || [];

export function lastDone(sessions, dayId) {
  return sessions.filter(s => s.status === 'done' && s.source !== 'sheet' && (!dayId || s.dayId === dayId)).sort((a, b) => b.startedAt - a.startedAt)[0] || null;
}
