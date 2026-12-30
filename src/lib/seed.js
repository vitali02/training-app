import { LADDERS, STAGE_FIELDS } from '../data/skills.js';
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
      // the whole warm-up as one step (one screen) – only for sessions that started with this layout
      if (day.warmBlock && item.warm && !item.group) {
        const last = steps[steps.length - 1];
        if (last && last.warm) { last.items.push(item); continue; }
        steps.push({ group: null, warm: true, items: [item], block });
        continue;
      }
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
    if ((p.version || 0) < 7 && SKILL_SEED.includes(it.id) && src) {
      for (const k of ['name', 'kind', 'lo', 'hi', 'climb', 'cap', 'best', 'note']) if (src[k] !== undefined) it[k] = src[k];
      if (it.kind !== 'plain') { delete it.rx; delete it.dur; }
    }
  }
  if ((p.version || 0) < 8) migrate8(out);
  if ((p.version || 0) < 10) for (const d of out.days) for (const b of d.blocks) b.items = b.items.map(it => it.id !== 'b_spanish' ? it : // no band at the gym → Wall Sit
    { ...it, id: 'b_wallsit', name: 'Wall Sit', cue: 'wall_sit', bring: undefined, rx: { he: '2 × 30 שנ׳', en: '2 × 30 s' }, note: { he: 'ירכיים מקבילות לרצפה, גב צמוד לקיר', en: 'thighs parallel to the floor, back flat on the wall' } });
  if ((p.version || 0) < 9) for (const d of out.days) for (const b of d.blocks) for (const it of b.items) if (it.id === 'lateral' && it.inc === 1) it.inc = 1.25; // cable stack steps
  // v11: Hip Thrust comes after RDL + lunges → no full warm-up ladder any more
  if ((p.version || 0) < 11) for (const d of out.days) for (const b of d.blocks) for (const it of b.items) if (it.id === 'hipthrust' && it.ramp === true) it.ramp = { after: 'rdl' };
  if ((p.version || 0) < 12) migrate12(out);
  // v13: too much shoulder work on push day → the landmine press stays as its only shoulder press
  // (before v12 the slot held pike push-ups or Overhead Press)
  const pressIds = (p.version || 0) < 12 ? ['machine_shoulder', 'ohp', 'pike_pu', 'pike_pu_elev'] : ['machine_shoulder'];
  if ((p.version || 0) < 13) for (const d of out.days) if (d.id === 'A') {
    for (const b of d.blocks) b.items = b.items.filter(it => !pressIds.includes(it.id) || it.group);
    d.blocks = d.blocks.filter(b => b.items.length);
  }
  out.version = PLAN_VERSION;
  return out;
}

// v8 (improvements box, Dec 2026): sore wrists, shorter handstand rests, handstand-hold ladder
const HS_IDS = ['pike_hold', 'hs_wall', 'hs_c2w', 'hs_toe_pulls', 'hs_free', 'pike_pu', 'pike_pu_elev', 'hspu_neg', 'hspu_wall', 'kickups', 'c2w', 'shoulder_taps', 'toe_pulls'];
function migrate8(p) {
  const dayA = p.days.find(d => d.id === 'A');
  const aItems = dayA ? dayA.blocks.flatMap(b => b.items) : [];
  const hs = aItems.find(i => /handstand hold/i.test(i.name || '')) || aItems.find(i => i.id === 'pike_hold');
  const st = LADDERS.hshold.stages[0];
  for (const d of p.days) for (const b of d.blocks) {
    b.items = b.items.map(it => {
      let x = it;
      if (x === hs) { x = { ...x, ...Object.fromEntries(STAGE_FIELDS.filter(k => st[k] !== undefined).map(k => [k, st[k]])) }; delete x.cue; delete x.rx; delete x.dur; }
      if (x.id === 'dips' && d.id === 'A') {
        x = { ...x, id: 'db_neutral', name: 'Neutral-grip DB Press', kind: 'weighted', lo: 8, hi: 10, inc: 2, equip: ['dumbbells', 'bench'], note: { he: 'במקום דיפס – שורש ישר', en: 'instead of dips – straight wrist' } };
        delete x.load; delete x.cue;
      }
      if (HS_IDS.includes(x.id) || x === hs || x.id === 'hs_wall') x = { ...x, rest: Math.min(x.rest ?? 60, 60) };
      if (x.id === 'pike_pu') x = { ...x, note: { he: 'על פרלטס / ידיות / אגרופים – שורש ישר', en: 'on parallettes / handles / fists – straight wrist' } };
      if (x.id === 'a_wallslide') x = { ...x, rest: 0 };
      if (x.id === 'a_wrist') x = { ...x, dur: Math.max(x.dur || 0, 120), rx: { he: '2 דק׳', en: '2 min' } };
      return x;
    });
  }
}

// v12 (30 Dec 2026): Turkish Get-up gets a weight (12 kg kettlebell)
function migrate12(p) {
  const tgu = DAYS.flatMap(d => d.blocks.flatMap(b => b.items)).find(i => i.id === 'tgu');
  for (const d of p.days) for (const b of d.blocks) b.items = b.items.map(it => (it.id === 'tgu' && it.kind === 'plain'
    ? { ...tgu, sets: it.sets || tgu.sets, rest: it.rest ?? tgu.rest } : it));
}

export const bringOf = (day) => [...new Set(allItems(day).flatMap(i => i.bring || []))];
