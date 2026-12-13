// "Wrist mode": while the wrist is sore in extension (weight on the hands, pressing with a bent-back wrist),
// each loading exercise is replaced by a wrist-friendly one from the library (it builds its own history),
// or left out. Grip work stays (straps are fine) – only extension hurts.
const HS = 'hollow', PIKE = 'cable_y';
export const WRIST = {
  // push
  a_wrist: 'skip', wrist_full: 'skip',
  // chest: one fly with no grip at all, one press on a machine with a neutral grip
  bench: 'pec_deck', db_neutral: 'machine_chest', dips: 'machine_chest', db_bench: 'machine_chest', incline_db: 'machine_chest', pushups: 'machine_chest',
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

// when the first choice is already in that workout
const CORE = ['dead_bug', 'hollow', 'copenhagen', 'pallof', 'hanging_knee', 'plank', 'sideplank'];
const PRESS = ['machine_chest', 'pec_deck', 'cable_fly', 'machine_shoulder'];
export const WRIST_FALLBACK = {
  hollow: CORE, dead_bug: CORE, copenhagen: CORE, pallof: CORE, hanging_knee: CORE,
  pec_deck: PRESS, machine_chest: PRESS, cable_fly: PRESS, machine_shoulder: ['cable_y', 'lateral', ...PRESS], cable_y: ['machine_shoulder', 'lateral'],
  thor_rot: ['lat_stretch', 'foam_roll']
};
