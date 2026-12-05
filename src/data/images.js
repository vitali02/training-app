// Exercise pictures (two frames, shown as a short loop) from Free Exercise DB by yuhonas,
// released into the public domain (Unlicense): https://github.com/yuhonas/free-exercise-db
// Only exercises with a close match have a picture; the rest keep the cues + video link.
const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

const MAP = {
  bench: 'Barbell_Bench_Press_-_Medium_Grip', facepull: 'Face_Pull', dips: 'Dips_-_Chest_Version', lateral: 'Side_Lateral_Raise',
  rdl: 'Romanian_Deadlift', lunge: 'Dumbbell_Rear_Lunge', hipthrust: 'Barbell_Hip_Thrust', sideplank: 'Side_Bridge',
  nordic: 'Natural_Glute_Ham_Raise', pullups: 'Pullups', csr: 'Dumbbell_Incline_Row', pullover: 'Bent-Arm_Dumbbell_Pullover',
  hammer: 'Hammer_Curls', tgu: 'Kettlebell_Turkish_Get-Up_Squat_style', dead_bug: 'Dead_Bug', pallof: 'Pallof_Press',
  ab_wheel: 'Ab_Roller', emom8: 'One-Arm_Kettlebell_Swings', a_ext_rot: 'External_Rotation_with_Band', d_ext_rot: 'External_Rotation_with_Band',
  pull_apart: 'Band_Pull_Apart', cat_cow: 'Cat_Stretch', pancake: 'The_Straddle', b_bridge: 'Butt_Lift_Bridge',
  b_wgs: "Worlds_Greatest_Stretch", ham_band: 'Hamstring_Stretch', a_cars: 'Shoulder_Circles',
  // library
  squat: 'Barbell_Squat', front_squat: 'Front_Squat_Clean_Grip', deadlift: 'Barbell_Deadlift', leg_press: 'Leg_Press',
  bulgarian: 'Split_Squat_with_Dumbbells', step_up: 'Dumbbell_Step_Ups', goblet: 'Goblet_Squat', calf: 'Rocking_Standing_Calf_Raise',
  ohp: 'Standing_Military_Press', cable_fly: 'Flat_Bench_Cable_Flyes', pushdown: 'Triceps_Pushdown', skullcrusher: 'EZ-Bar_Skullcrusher',
  lat_pulldown: 'Full_Range-Of-Motion_Lat_Pulldown', seated_row: 'Seated_Cable_Rows', one_arm_row: 'One-Arm_Dumbbell_Row',
  barbell_row: 'Bent_Over_Barbell_Row', chinups: 'Chin-Up', curl: 'Barbell_Curl', shrug: 'Dumbbell_Shrug', pullups_bw: 'Pullups',
  aus_row: 'Inverted_Row', farmers: 'Farmers_Walk', plank: 'Plank', hanging_knee: 'Hanging_Leg_Raise', toes_bar: 'Hanging_Leg_Raise',
  muscle_up: 'Muscle_Up', kb_swing: 'One-Arm_Kettlebell_Swings', box_jump: 'Front_Box_Jump', pushups: 'Incline_Push-Up'
};

// Alternatives used outdoors
const ALT = { 'Australian Row': 'Inverted_Row', 'Band Face Pull': 'Face_Pull', 'Band Pallof Press': 'Pallof_Press' };

export function exerciseImages(item) {
  const folder = MAP[item.cue] || MAP[item.id] || ALT[item.name];
  if (!folder || (item.isAlt && !ALT[item.name])) return null;
  return [0, 1].map(i => `${BASE}${encodeURIComponent(folder)}/${i}.jpg`);
}
