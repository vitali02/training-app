// Which muscles each exercise works: [primary, secondary] — drawn on the body map
// Keys: chest delts biceps triceps forearms abs obliques traps lats upper lower glutes quads hams calves adductors
const M = (p, s = '') => [p.split(' ').filter(Boolean), s.split(' ').filter(Boolean)];

const BY_ID = {
  // A – push
  a_bike: M('quads glutes', 'hams calves'), a_cars: M('delts', 'traps'), dislocates: M('delts upper', 'chest'),
  wallslide: M('upper delts', 'traps'), a_wrist: M('forearms'), pike_hold: M('delts triceps', 'abs traps'),
  pike_pu: M('delts triceps', 'traps chest'), bench: M('chest triceps', 'delts'), landmine: M('delts chest', 'triceps obliques'),
  facepull: M('upper delts', 'traps'), dips: M('chest triceps', 'delts'), lateral: M('delts', 'traps'),
  ext_rot: M('delts', 'upper'), a_pec: M('chest', 'delts'), a_thoracic: M('upper', 'lower'),
  // B – lower
  b_bike: M('quads', 'glutes calves'), b_9090: M('glutes adductors'), b_wgs: M('hams glutes', 'adductors upper'),
  spanish: M('quads', 'glutes'), b_bridge: M('glutes', 'hams'), b_swings: M('hams adductors', 'glutes'),
  rdl: M('hams glutes', 'lower forearms'), lunge: M('quads glutes', 'hams adductors'), hipthrust: M('glutes', 'hams'),
  sideplank: M('obliques', 'abs delts'), nordic: M('hams', 'calves glutes'), cossack: M('adductors quads', 'glutes'),
  deep_squat: M('quads glutes', 'adductors'), couch: M('quads'), pigeon: M('glutes'),
  // C – aerobic + mobility
  c_walk: M('quads calves', 'glutes'), cardio: M('quads calves', 'glutes hams'), cat_cow: M('lower abs'),
  thread: M('upper', 'delts'), lean9090: M('glutes adductors'), pancake: M('adductors hams', 'lower'),
  ham_band: M('hams', 'calves'), dead_hang: M('forearms lats', 'delts'), bridge: M('delts lower', 'glutes triceps'),
  // D – pull
  d_row: M('lats quads', 'upper biceps hams'), scap_pullups: M('lats traps', 'upper'), pull_apart: M('upper delts'),
  active_hang: M('lats forearms', 'traps'), pullups: M('lats biceps', 'upper forearms'), csr: M('upper lats', 'biceps delts'),
  pullover: M('lats chest', 'triceps'), hammer: M('biceps forearms'), tgu: M('delts abs', 'glutes obliques'),
  lsit: M('abs', 'triceps quads'), bear_crawl: M('abs delts', 'quads'), lat_stretch: M('lats'), thor_rot: M('upper', 'obliques chest'),
  // E – skill & conditioning
  rope_easy: M('calves', 'quads delts'), wrist_full: M('forearms'), e_cars: M('delts', 'upper'), wall_walk: M('delts triceps', 'abs traps'),
  kickups: M('delts triceps', 'abs'), c2w: M('delts triceps', 'abs traps'), shoulder_taps: M('delts abs', 'triceps obliques'),
  row_int: M('lats quads', 'upper hams glutes'), emom8: M('lats chest', 'quads biceps abs'), dead_bug: M('abs', 'obliques'),
  pallof: M('obliques abs'), ab_wheel: M('abs', 'lats delts'),
  pec_deck: M('chest', 'delts'), machine_chest: M('chest triceps', 'delts'), machine_shoulder: M('delts triceps', 'traps'), cable_y: M('delts traps', 'upper'),
  hs_wall: M('delts triceps', 'abs traps'), db_neutral: M('chest triceps', 'delts'),
  pike_pu_elev: M('delts triceps', 'traps chest'), hspu_neg: M('delts triceps', 'traps'), hspu_wall: M('delts triceps', 'traps chest'),
  toe_pulls: M('delts forearms', 'abs'), lsit_floor: M('abs triceps', 'quads'), vsit_tuck: M('abs triceps', 'delts'),
  // library
  squat: M('quads glutes', 'adductors lower'), front_squat: M('quads', 'glutes abs'), deadlift: M('hams glutes lower', 'traps forearms quads'),
  trap_bar: M('quads glutes', 'hams traps'), leg_press: M('quads', 'glutes'), bulgarian: M('quads glutes', 'adductors'),
  step_up: M('quads glutes'), goblet: M('quads glutes', 'abs'), leg_curl: M('hams'), leg_ext: M('quads'), calf: M('calves'),
  sled_push: M('quads glutes', 'calves'), pistol: M('quads glutes'), box_jump: M('quads glutes', 'calves'), wall_sit: M('quads'),
  ohp: M('delts triceps', 'traps abs'), incline_db: M('chest delts', 'triceps'), db_bench: M('chest', 'triceps delts'),
  cable_fly: M('chest', 'delts'), pushdown: M('triceps'), skullcrusher: M('triceps'), pushups: M('chest triceps', 'delts abs'),
  hspu: M('delts triceps', 'traps'), lat_pulldown: M('lats', 'biceps upper'), seated_row: M('upper lats', 'biceps'),
  one_arm_row: M('lats upper', 'biceps'), barbell_row: M('upper lats', 'lower biceps'), chinups: M('lats biceps', 'upper'),
  rear_delt: M('upper delts'), curl: M('biceps', 'forearms'), incline_curl: M('biceps'), shrug: M('traps'),
  pullups_bw: M('lats biceps', 'upper'), aus_row: M('upper lats', 'biceps'), farmers: M('forearms traps', 'abs'),
  plank: M('abs', 'delts'), hollow: M('abs'), hanging_knee: M('abs', 'forearms'), toes_bar: M('abs', 'lats forearms'),
  copenhagen: M('adductors obliques'), front_lever: M('lats abs', 'upper'), handstand_free: M('delts', 'triceps abs'),
  muscle_up: M('lats chest triceps', 'biceps'), kb_swing: M('glutes hams', 'lower delts'), burpees: M('chest quads', 'delts abs'),
  foam_roll: M(''), hip_flexor: M('quads', 'abs'), jefferson: M('hams lower'), run_easy: M('quads calves', 'hams glutes'),
  row_easy: M('lats quads', 'upper hams'), rope: M('calves', 'quads')
};

// Outdoor alternatives that train something else than the gym version
const BY_ALT = {
  'Easy jog / brisk walk': M('quads calves', 'glutes hams'), 'Hanging Knee Raise': M('abs', 'forearms'),
  'Chin-ups (slow negative)': M('lats biceps', 'upper'), 'Australian Row': M('upper lats', 'biceps'), 'Pike Push-up': M('delts triceps'),
  'Bench Dips / Push-ups': M('triceps chest', 'delts'), 'Run intervals': M('quads calves', 'hams glutes')
};

// Exercises added by name: a rough guess from words in the name
const WORDS = [
  [/squat|lunge|leg press|step/i, M('quads glutes')], [/deadlift|rdl|good morning/i, M('hams glutes', 'lower')],
  [/bench|push-?up|chest|fly|dip/i, M('chest triceps', 'delts')], [/press|raise|shoulder|handstand|pike/i, M('delts', 'triceps')],
  [/pull-?up|chin|pulldown|lat/i, M('lats biceps')], [/row/i, M('upper lats', 'biceps')], [/curl/i, M('biceps')],
  [/tricep|extension/i, M('triceps')], [/plank|crunch|ab|hollow|core/i, M('abs', 'obliques')], [/calf/i, M('calves')],
  [/bridge|thrust|glute/i, M('glutes', 'hams')], [/run|jog|bike|walk|rope/i, M('quads calves')]
];

export function musclesOf(item) {
  if (!item) return null;
  const hit = (item.isAlt && BY_ALT[item.name]) || BY_ID[item.cue] || BY_ID[item.id] || WORDS.find(([re]) => re.test(item.name || ''))?.[1];
  return hit && hit[0].length ? { primary: hit[0], secondary: hit[1] } : null;
}

export const MUSCLE_NAMES = {
  he: { chest: 'חזה', delts: 'כתפיים', biceps: 'יד קדמית', triceps: 'יד אחורית', forearms: 'אמות', abs: 'בטן', obliques: 'אלכסוניים',
    traps: 'טרפזים', lats: 'גב רחב', upper: 'גב עליון', lower: 'גב תחתון', glutes: 'ישבן', quads: 'ארבע ראשי', hams: 'המסטרינג',
    calves: 'תאומים', adductors: 'מקרבים' },
  en: { chest: 'Chest', delts: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques',
    traps: 'Traps', lats: 'Lats', upper: 'Upper back', lower: 'Lower back', glutes: 'Glutes', quads: 'Quads', hams: 'Hamstrings',
    calves: 'Calves', adductors: 'Adductors' }
};
