// Skill progress: is a ladder stage done, and moving a slot to another stage
import { ladderOf, STAGE_FIELDS } from '../data/skills.js';
import { itemHistory } from './targets.js';

const metGoal = (item, goal, sets) =>
  sets.length >= (item.sets || 1) && sets.every(s => (goal.reps != null ? (s.reps ?? 0) >= goal.reps : (s.sec ?? 0) >= goal.sec));

// Goal met in the last 2 sessions of this exercise (deloads don't count)
export function stageReady(item, sessions) {
  const L = ladderOf(item.id);
  if (!L || !L.next) return null;
  const h = itemHistory(item.id, sessions).slice(0, 2);
  if (h.length < 2 || !h.every(x => metGoal(item, L.stage.goal, x.sets))) return null;
  return { ...L, at: h[0].at };
}

// Every slot that is ready for its next stage and wasn't put off since the last qualifying session
export function readySkills(program, sessions) {
  const seen = new Set();
  const out = [];
  for (const d of program?.days || []) for (const b of d.blocks) for (const it of b.items) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    const r = stageReady(it, sessions);
    if (r && !((program.skillSnooze?.[it.id] || 0) >= r.at)) out.push({ ...r, item: it, dayId: d.id });
  }
  return out;
}

// Move every copy of an exercise (any day) to stage idx of its ladder
export function setStage(program, itemId, idx) {
  const L = ladderOf(itemId);
  const st = L?.ladder.stages[idx];
  if (!st) return program;
  const fields = Object.fromEntries(STAGE_FIELDS.map(k => [k, st[k]]));
  const days = program.days.map(d => ({
    ...d,
    blocks: d.blocks.map(b => ({
      ...b,
      items: b.items.map(it => {
        if (it.id !== itemId) return it;
        const next = { ...it, ...fields };
        for (const k of STAGE_FIELDS) if (next[k] === undefined) delete next[k];
        delete next.rx;
        return next;
      })
    }))
  }));
  const skillSnooze = { ...(program.skillSnooze || {}) };
  delete skillSnooze[itemId];
  return { ...program, days, skillSnooze };
}

export const snoozeSkill = (program, itemId, at) => ({ ...program, skillSnooze: { ...(program.skillSnooze || {}), [itemId]: at } });
