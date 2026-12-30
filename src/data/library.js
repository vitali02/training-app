// Exercise library for the workout editor. Items from the program are added automatically,
// so picking an exercise that already exists keeps its id (and its history).
import { DAYS } from './plan.js';

const W = (id, name, sets, lo, hi, inc, rest, o = {}) => ({ id, name, kind: 'weighted', sets, lo, hi, inc, rest, ...o });
const R = (id, name, sets, lo, hi, rest, o = {}) => ({ id, name, kind: 'reps', sets, lo, hi, rest, ...o });
const T = (id, name, sets, lo, hi, rest, o = {}) => ({ id, name, kind: 'time', sets, lo, hi, rest, ...o });
const P = (id, name, rx, o = {}) => ({ id, name, kind: 'plain', sets: 1, rest: 0, rx: { he: rx, en: rx }, ...o });

export const GROUPS = ['legs', 'push', 'pull', 'core', 'skill', 'mobility', 'cardio'];

const EXTRA = [
  // legs
  W('squat', 'Back Squat', 3, 5, 8, 2.5, 180, { g: 'legs', equip: ['barbell'] }),
  W('front_squat', 'Front Squat', 3, 5, 8, 2.5, 180, { g: 'legs', equip: ['barbell'] }),
  W('deadlift', 'Deadlift', 3, 3, 5, 5, 180, { g: 'legs', equip: ['barbell'] }),
  W('trap_bar', 'Trap Bar Deadlift', 3, 5, 8, 5, 180, { g: 'legs' }),
  W('leg_press', 'Leg Press', 3, 8, 12, 5, 120, { g: 'legs' }),
  W('bulgarian', 'Bulgarian Split Squat', 3, 8, 10, 2, 90, { g: 'legs', side: true, equip: ['dumbbells', 'bench'] }),
  W('step_up', 'Step-up', 3, 8, 10, 2, 90, { g: 'legs', side: true, equip: ['dumbbells', 'bench'] }),
  W('goblet', 'Goblet Squat', 3, 8, 12, 2, 90, { g: 'legs', equip: ['dumbbells'] }),
  W('leg_curl', 'Leg Curl', 3, 10, 12, 2.5, 60, { g: 'legs' }),
  W('leg_ext', 'Leg Extension', 3, 10, 15, 2.5, 60, { g: 'legs' }),
  W('calf', 'Standing Calf Raise', 3, 10, 15, 2.5, 60, { g: 'legs' }),
  P('sled_push', 'Sled Push', '4 × 20 m', { g: 'legs', sets: 4, rest: 90 }),
  R('pistol', 'Pistol Squat', 3, 5, 8, 90, { g: 'legs', side: true }),
  R('box_jump', 'Box Jump', 3, 5, 5, 90, { g: 'legs' }),
  T('wall_sit', 'Wall Sit', 3, 30, 60, 60, { g: 'legs' }),
  // push
  W('ohp', 'Overhead Press', 3, 5, 8, 2.5, 150, { g: 'push', equip: ['barbell'] }),
  W('dips', 'Dips', 3, 6, 8, 2.5, 120, { g: 'push', load: 'added', equip: ['dipbars'] }),
  R('pike_pu', 'Pike Push-up', 3, 5, 8, 60, { g: 'push', climb: true }),
  W('incline_db', 'Incline DB Press', 3, 8, 10, 2, 120, { g: 'push', equip: ['dumbbells', 'bench'] }),
  W('db_bench', 'DB Bench Press', 3, 8, 10, 2, 120, { g: 'push', equip: ['dumbbells', 'bench'] }),
  W('cable_fly', 'Cable Fly', 3, 12, 15, 2.5, 60, { g: 'push', equip: ['cable'] }),
  W('pec_deck', 'Pec Deck (forearm pads)', 3, 10, 12, 2.5, 90, { g: 'push', equip: ['machine'] }),
  W('machine_chest', 'Machine Chest Press (neutral)', 3, 8, 12, 2.5, 90, { g: 'push', equip: ['machine'] }),
  W('machine_shoulder', 'Machine Shoulder Press (neutral)', 3, 8, 12, 2.5, 90, { g: 'push', equip: ['machine'] }),
  W('cable_y', 'Cable Y-Raise', 3, 12, 15, 1.25, 60, { g: 'push', equip: ['cable'] }),
  W('pushdown', 'Triceps Pushdown', 3, 10, 15, 2.5, 60, { g: 'push', equip: ['cable'] }),
  W('skullcrusher', 'EZ Skull Crusher', 3, 8, 12, 2.5, 60, { g: 'push' }),
  R('pushups', 'Push-ups', 3, 10, 20, 60, { g: 'push' }),
  R('hspu', 'Handstand Push-up', 3, 3, 6, 120, { g: 'push' }),
  // pull
  W('lat_pulldown', 'Lat Pulldown', 3, 8, 12, 2.5, 90, { g: 'pull', equip: ['cable'] }),
  W('seated_row', 'Seated Cable Row', 3, 8, 12, 2.5, 90, { g: 'pull', equip: ['cable'] }),
  W('one_arm_row', 'One-arm DB Row', 3, 8, 12, 2, 90, { g: 'pull', side: true, equip: ['dumbbells', 'bench'] }),
  W('barbell_row', 'Barbell Row', 3, 6, 10, 2.5, 120, { g: 'pull', equip: ['barbell'] }),
  W('chinups', 'Weighted Chin-ups', 3, 4, 6, 2.5, 180, { g: 'pull', load: 'added', equip: ['bar'] }),
  W('rear_delt', 'Rear Delt Fly', 3, 12, 15, 1, 60, { g: 'pull', equip: ['dumbbells'] }),
  W('curl', 'Barbell Curl', 3, 8, 12, 2.5, 60, { g: 'pull' }),
  W('incline_curl', 'Incline DB Curl', 3, 10, 12, 1, 60, { g: 'pull', equip: ['dumbbells', 'bench'] }),
  W('shrug', 'DB Shrug', 3, 10, 15, 2, 60, { g: 'pull', equip: ['dumbbells'] }),
  R('pullups_bw', 'Pull-ups', 3, 5, 10, 120, { g: 'pull', equip: ['bar'] }),
  R('aus_row', 'Australian Row', 3, 8, 12, 90, { g: 'pull', equip: ['bar'] }),
  P('farmers', 'Farmer Carry', '3 × 30 m', { g: 'pull', sets: 3, rest: 60, equip: ['dumbbells'] }),
  // core
  T('plank', 'Plank', 3, 30, 60, 45, { g: 'core' }),
  T('hollow', 'Hollow Hold', 3, 20, 40, 45, { g: 'core' }),
  R('hanging_knee', 'Hanging Knee Raise', 3, 8, 12, 60, { g: 'core', equip: ['bar'] }),
  R('toes_bar', 'Toes-to-Bar', 3, 5, 10, 90, { g: 'core', equip: ['bar'] }),
  R('copenhagen', 'Copenhagen Plank', 2, 15, 30, 45, { g: 'core', side: true }),
  // skill
  T('front_lever', 'Front Lever (tuck / adv. tuck)', 4, 8, 15, 90, { g: 'skill', equip: ['bar'] }),
  T('handstand_free', 'Freestanding Handstand', 5, 10, 30, 90, { g: 'skill' }),
  R('muscle_up', 'Muscle-up', 3, 1, 3, 150, { g: 'skill', equip: ['bar'] }),
  R('kb_swing', 'KB Swing', 3, 15, 20, 60, { g: 'skill', equip: ['kettlebell'] }),
  R('burpees', 'Burpees', 3, 10, 15, 60, { g: 'cardio' }),
  // mobility / cardio
  P('foam_roll', 'Foam Rolling', '5 min', { g: 'mobility', dur: 300 }),
  P('hip_flexor', 'Half-kneeling Hip Flexor Stretch', '45 s / side', { g: 'mobility', dur: 45, side: true }),
  P('jefferson', 'Jefferson Curl (light)', '2 × 8', { g: 'mobility', sets: 2 }),
  P('run_easy', 'Easy run', '20 min', { g: 'cardio', dur: 1200 }),
  P('row_easy', 'Row', '10 min', { g: 'cardio', dur: 600 }),
  P('rope', 'Jump Rope', '5 × 1 min', { g: 'cardio', sets: 5, dur: 60, rest: 30, bring: ['jumprope'] })
];

const strip = ({ group, tag, warm, ...it }) => it;

export function buildLibrary(days = DAYS) {
  const map = new Map();
  for (const d of days) for (const b of d.blocks) for (const it of b.items) {
    if (it.kind === 'cardio' || it.kind === 'timer') continue;
    if (!map.has(it.id)) map.set(it.id, strip(it));
  }
  for (const it of EXTRA) if (!map.has(it.id)) map.set(it.id, it);
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}
