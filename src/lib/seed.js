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

export const seedProgram = () => ({ version: PLAN_VERSION, edited: false, days: DAYS });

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
