import { DAYS, PLAN_VERSION, SHEET_HISTORY } from '../data/plan.js';
import { parseSheetLog } from './targets.js';

// Sessions imported from the sheet (weeks 1, 2). The date is only used for ordering;
// the UI shows "Sheet · week N" instead of a date.
export function sheetSessions(history = SHEET_HISTORY, days = DAYS) {
  const out = [];
  const base = Date.UTC(2026, 10, 9);
  for (const [dayId, weeks] of Object.entries(history)) {
    const day = days.find(d => d.id === dayId);
    const di = days.indexOf(day);
    for (const [week, logs] of Object.entries(weeks)) {
      const log = {};
      for (const [itemId, str] of Object.entries(logs)) {
        const item = day.blocks.flatMap(b => b.items).find(i => i.id === itemId);
        if (item) log[itemId] = { sets: parseSheetLog(str, item.kind), done: true };
      }
      out.push({
        id: `sheet-${dayId}-${week}`, dayId, source: 'sheet', week: Number(week), status: 'done',
        startedAt: base + (Number(week) - 1) * 7 * 864e5 + di * 864e5, log
      });
    }
  }
  return out;
}

export const seedProgram = () => ({
  version: PLAN_VERSION, edited: false, days: DAYS,
  programs: [{ id: 'main', name: { he: 'כוח · שליטה · כושר', en: 'Strength · Control · Fitness' }, dayIds: DAYS.map(d => d.id) }],
  activeProgram: 'main'
});

export const allItems = (day) => day.blocks.flatMap(b => b.items);

// Turn a day into ordered "steps": a single item, or a superset group of items
export function stepsOf(day) {
  const steps = [];
  for (const block of day.blocks) {
    for (const item of block.items) {
      if (item.group) {
        const last = steps[steps.length - 1];
        if (last && last.group === item.group) { last.items.push(item); continue; }
        steps.push({ group: item.group, items: [item], block });
      } else steps.push({ group: null, items: [item], block });
    }
  }
  return steps;
}

// Add fields introduced in newer plan versions to an edited program, matching exercises by id
const SKILL_SEED = ['pike_pu', 'lsit', 'kickups', 'c2w', 'shoulder_taps'];
export function mergeSeedFields(p, days = DAYS) {
  const byId = new Map(days.flatMap(d => d.blocks.flatMap(b => b.items)).map(i => [i.id, i]));
  const out = JSON.parse(JSON.stringify(p));
  for (const d of out.days) { const src = days.find(x => x.id === d.id); if (src?.icon && !d.icon) d.icon = src.icon; }
  for (const d of out.days) for (const b of d.blocks) for (const it of b.items) {
    const src = byId.get(it.id);
    if (src?.bring && !it.bring) it.bring = src.bring;
    if (src?.equip && !it.equip) it.equip = src.equip;
    if (src?.ramp != null && it.ramp == null) it.ramp = src.ramp;
    // skill items (v7): the new progression rules replace the old fixed numbers
    if (SKILL_SEED.includes(it.id) && src) {
      for (const k of ['name', 'kind', 'lo', 'hi', 'climb', 'cap', 'best', 'note']) if (src[k] !== undefined) it[k] = src[k];
      if (it.kind !== 'plain') { delete it.rx; delete it.dur; }
    }
  }
  out.version = PLAN_VERSION;
  return out;
}

export const bringOf = (day) => [...new Set(allItems(day).flatMap(i => i.bring || []))];
