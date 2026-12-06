// Skill ladders: each slot in the program moves through these stages.
// The app suggests the next stage once the goal was met in 2 sessions in a row; the stage changes only after approval.
// climb: reps go up by 1 per session (lo → hi). cap: holds stop growing at this many seconds.
const note = (he, en) => ({ he, en });

export const LADDERS = {
  hspu: {
    title: note('דחיפה מעל הראש', 'Overhead push'),
    stages: [
      { id: 'pike_pu', name: 'Pike Push-up', kind: 'reps', lo: 5, hi: 8, climb: true, goal: { reps: 8 } },
      { id: 'pike_pu_elev', name: 'Elevated Pike Push-up', kind: 'reps', lo: 5, hi: 8, climb: true, goal: { reps: 8 }, note: note('רגליים על ספסל', 'feet on a bench') },
      { id: 'hspu_neg', name: 'Wall HSPU Negative', kind: 'reps', lo: 3, hi: 5, climb: true, goal: { reps: 5 }, note: note('ירידה של 5 שנ׳', '5 s lowering') },
      { id: 'hspu_wall', name: 'Wall HSPU', kind: 'reps', lo: 1, hi: 5, climb: true, goal: { reps: 5 } }
    ]
  },
  hstaps: {
    title: note('שליטה ליד הקיר', 'Wall control'),
    stages: [
      { id: 'shoulder_taps', name: 'Wall Shoulder Taps', kind: 'reps', lo: 10, hi: 20, climb: true, goal: { reps: 20 }, note: note('נגיעות', 'taps') },
      { id: 'toe_pulls', name: 'Wall Toe Pulls', kind: 'time', lo: 3, hi: 5, cap: 20, goal: { sec: 20 }, note: note('שניות באיזון בלי הקיר', 'seconds balanced off the wall') }
    ]
  },
  lsit: {
    title: note('L-Sit', 'L-Sit'),
    stages: [
      { id: 'lsit', name: 'L-Sit', kind: 'time', lo: 10, hi: 15, cap: 30, goal: { sec: 30 }, note: note('מקבילים', 'parallel bars') },
      { id: 'lsit_floor', name: 'L-Sit (floor)', kind: 'time', lo: 5, hi: 10, cap: 30, goal: { sec: 30 }, note: note('על הרצפה / פרלטס', 'floor / parallettes') },
      { id: 'vsit_tuck', name: 'Tuck V-Sit', kind: 'time', lo: 5, hi: 10, cap: 20, goal: { sec: 20 }, note: note('ברכיים לחזה, ישבן גבוה', 'knees to chest, hips high') }
    ]
  }
};

// Freestanding handstand: one goal at a time, moves on by itself when reached (a record, nothing to approve)
export const HOLD_MILESTONES = [5, 10, 20, 30, 45, 60];

// Fields a stage sets on the program item (the rest – sets, rest, group, equipment – stay as they were)
export const STAGE_FIELDS = ['id', 'name', 'kind', 'lo', 'hi', 'climb', 'cap', 'note', 'cue'];

export function ladderOf(id) {
  for (const [key, ladder] of Object.entries(LADDERS)) {
    const idx = ladder.stages.findIndex(s => s.id === id);
    if (idx >= 0) return { key, ladder, idx, stage: ladder.stages[idx], next: ladder.stages[idx + 1] || null };
  }
  return null;
}
