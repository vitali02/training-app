// Records from Vitali's older programs (logged weights in the "משקל" / "תיעוד" columns).
// PPL = "תוכנית PPL סופית" (autumn 2026) · MAR26 = "New Training 06.03.26".
// reps = the prescribed reps he logged the weight at (bottom of the range when it was a range).
export const PAST_SOURCES = { PPL: { he: 'תוכנית PPL', en: 'PPL plan' }, MAR26: { he: 'תוכנית מרץ 26', en: 'March 26 plan' } };

export const PAST_RECORDS = [
  { id: 'bench', name: 'Bench Press', w: 72.5, reps: 4, repsTxt: '4–6', src: 'PPL' },
  { id: 'deadlift', name: 'Deadlift', w: 110, reps: 5, src: 'MAR26' },
  { id: 'ohp', name: 'Overhead Press', w: 45, reps: 6, src: 'MAR26' },
  { id: 'pullups', name: 'Weighted Pull-ups', w: 22.5, reps: 4, repsTxt: '4–6', added: true, src: 'PPL' },
  { id: 'pullups_bw', name: 'Pull-ups', reps: 20, bw: true, src: 'MAR26' },
  { id: 'incline_db', name: 'Incline DB Press', w: 27.5, reps: 8, repsTxt: '8–10', src: 'MAR26' },
  { id: 'landmine', name: 'Landmine Press', w: 15, reps: 10, src: 'MAR26' },
  { id: 'facepull', name: 'Face Pull', w: 24, reps: 15, src: 'MAR26' },
  { id: 'pullover', name: 'DB Pullover', w: 20, reps: 10, repsTxt: '10–12', src: 'PPL' },
  { id: 'hammer', name: 'Hammer Curl', w: 12, reps: 10, repsTxt: '10–12', src: 'PPL' },
  { id: 'bulgarian', name: 'Bulgarian Split Squat', w: 12, reps: 8, src: 'PPL' },
  { id: 'walking_lunge', name: 'Walking Lunges', w: 24, reps: 12, note: '2 × 24', src: 'MAR26' },
  { id: 'kb_swing', name: 'KB Swing', w: 20, reps: 15, src: 'MAR26' },
  { id: 'situp', name: 'Weighted Sit-up', w: 10, reps: 12, src: 'MAR26' },
  { id: 'csr', name: 'Chest Supported Row', w: 43.75, reps: 10, note: 'לכל יד · per arm', src: 'PPL' },
  { id: 'goblet', name: 'Goblet / KB Squat', w: 40, reps: 10, note: '2 × 20 KB', src: 'MAR26' },
  { id: 'arnold', name: 'Arnold Press', w: 10, reps: 8, repsTxt: '8–10', note: '8–10 kg', src: 'PPL' }
];
