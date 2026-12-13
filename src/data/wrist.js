// "Wrist mode": while the wrist is sore in extension (weight on the hands, pressing with a bent-back wrist),
// each loading exercise is replaced by a wrist-friendly one from the library (it builds its own history),
// or left out. Grip work stays (straps are fine) – only extension hurts.
const HS = 'hollow', PIKE = 'cable_y';
export const WRIST = {
  // push
  a_wrist: 'skip', wrist_full: 'skip',
  bench: 'pec_deck', db_neutral: 'cable_fly', dips: 'cable_fly', db_bench: 'pec_deck', incline_db: 'pec_deck', pushups: 'pec_deck',
  landmine: 'machine_shoulder', ohp: 'machine_shoulder', hspu: 'machine_shoulder',
  // handstand / pike work
  pike_hold: HS, hs_wall: HS, hs_c2w: HS, hs_toe_pulls: HS, hs_free: HS, kickups: HS, handstand_free: HS,
  pike_pu: PIKE, pike_pu_elev: PIKE, hspu_neg: PIKE, hspu_wall: PIKE,
  c2w: 'copenhagen', shoulder_taps: 'dead_bug', toe_pulls: 'dead_bug', wall_walk: 'pallof',
  // weight on the hands
  bridge: 'skip', cat_cow: 'skip', thread: 'thor_rot', bear_crawl: 'dead_bug', tgu: 'pallof', burpees: 'dead_bug',
  lsit: 'hanging_knee', lsit_floor: 'hanging_knee', vsit_tuck: 'hanging_knee'
};

export const WRIST_WEEKS = 3;
export const wristOn = (settings, now = Date.now()) => !!settings?.wrist && settings.wrist.until > now;
