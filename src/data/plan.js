// Seed program, taken from the Google Sheet "תוכנית אימונים – כוח · שליטה · כושר".
// Bump PLAN_VERSION when this file changes so the stored program is refreshed
// (only if the user has not edited the program in the app).
export const PLAN_VERSION = 11;

// Things to bring from home (shown as a reminder on the Home screen)
export const BRING = ['band', 'jumprope', 'foamroller', 'abwheel'];

// kind:
//   weighted – weight + reps, auto target (double progression)
//   reps     – reps only (bodyweight), target = top of range
//   time     – hold in seconds, target = top of range (+5 s when reached)
//   plain    – mark each set as done (warm-up / mobility). dur = seconds → shows a countdown
//   cardio   – pick an option, run a timer or log manually
//   timer    – EMOM / intervals block
// group: superset id (items with the same group alternate), tag: "1a" / "1b"
// load: 'kg' (default) or 'added' (bodyweight + added weight)

const W = (id, name, sets, lo, hi, inc, rest, o = {}) => ({ id, name, kind: 'weighted', sets, lo, hi, inc, rest, ...o });
const R = (id, name, sets, lo, hi, rest, o = {}) => ({ id, name, kind: 'reps', sets, lo, hi, rest, ...o });
const T = (id, name, sets, lo, hi, rest, o = {}) => ({ id, name, kind: 'time', sets, lo, hi, rest, ...o });
const P = (id, name, he, en, o = {}) => ({ id, name, kind: 'plain', sets: 1, rest: 0, rx: { he, en }, ...o });
const B = (he, en, min, items) => ({ title: { he, en }, min, items });

export const DAYS = [
  {
    id: 'A', icon: 'barbell', title: { he: 'PUSH + עמידת ידיים', en: 'PUSH + Handstand' }, color: '#FFA24C',
    focus: { he: 'חזה · כתפיים · עמידת ידיים', en: 'Chest · shoulders · handstand' },
    blocks: [
      B('חימום', 'Warm-up', 10, [
        P('a_bike', 'Bike / Row', '3 דק׳ קל', '3 min easy', { dur: 180, warm: true, equip: ['bike'] }),
        P('a_cars', 'Shoulder CARs', '1 × 5 לכל צד', '1 × 5 / side', { warm: true }),
        P('a_dislocates', 'Band Dislocates', '2 × 10', '2 × 10', { sets: 2, warm: true, cue: 'dislocates', bring: ['band'] }),
        P('a_wallslide', 'Wall Slide', '2 × 10', '2 × 10', { sets: 2, rest: 0, warm: true, cue: 'wallslide' }),
        P('a_wrist', 'Wrist Prep', '2 דק׳', '2 min', { dur: 120, warm: true })
      ]),
      B('עמידת ידיים', 'Handstand', 12, [
        T('hs_wall', 'Wall Handstand Hold', 3, 20, 30, 60, { cap: 45, note: { he: 'גב לקיר', en: 'back to the wall' } }),
        R('pike_pu', 'Pike Push-up', 3, 5, 8, 60, { climb: true, note: { he: 'על פרלטס / ידיות / אגרופים – שורש ישר', en: 'on parallettes / handles / fists – straight wrist' } })
      ]),
      B('כוח + סופר-סטים', 'Strength + supersets', 28, [
        W('bench', 'Bench Press', 3, 5, 6, 2.5, 180, { equip: ['barbell', 'bench'] }),
        W('landmine', 'Half-kneeling Landmine Press', 3, 8, 10, 2.5, 0, { side: true, group: 'A1', tag: '1a', equip: ['barbell'] }),
        W('facepull', 'Face Pull', 3, 15, 15, 1.25, 60, { group: 'A1', tag: '1b', hold: true, equip: ['cable'] }),
        W('db_neutral', 'Neutral-grip DB Press', 3, 8, 10, 2, 0, { group: 'A2', tag: '2a', equip: ['dumbbells', 'bench'], note: { he: 'במקום דיפס – שורש ישר', en: 'instead of dips – straight wrist' } }),
        W('lateral', 'Cable Lateral Raise', 3, 12, 15, 1.25, 90, { group: 'A2', tag: '2b', equip: ['cable'] })
      ]),
      B('בריאות כתף + ניידות', 'Shoulder health + mobility', 5, [
        P('a_ext_rot', 'Band External Rotation', '2 × 15 לכל צד', '2 × 15 / side', { sets: 2, rest: 20, cue: 'ext_rot', bring: ['band'] }),
        P('a_pec', 'Doorway Pec Stretch', '30 שנ׳ לכל צד', '30 s / side', { dur: 30, side: true }),
        P('a_thoracic', 'Thoracic Extension (foam roller)', '60 שנ׳', '60 s', { dur: 60, bring: ['foamroller'] })
      ])
    ]
  },
  {
    id: 'B', icon: 'legs', title: { he: 'LOWER – ידידותי לברך', en: 'LOWER – knee friendly' }, color: '#6BB8FF',
    focus: { he: 'ירך אחורית · ישבן · ניידות ירך', en: 'Hamstrings · glutes · hip mobility' },
    blocks: [
      B('חימום', 'Warm-up', 10, [
        P('b_bike', 'Bike', '3 דק׳ קל', '3 min easy', { dur: 180, warm: true, equip: ['bike'] }),
        P('b_9090', '90/90 Hip Switch', '1 × 8 לכל צד', '1 × 8 / side', { warm: true }),
        P('b_wgs', "World's Greatest Stretch", '1 × 5 לכל צד', '1 × 5 / side', { warm: true }),
        P('b_wallsit', 'Wall Sit', '2 × 30 שנ׳', '2 × 30 s', { sets: 2, dur: 30, rest: 20, warm: true, cue: 'wall_sit', note: { he: 'ירכיים מקבילות לרצפה, גב צמוד לקיר', en: 'thighs parallel to the floor, back flat on the wall' } }),
        P('b_bridge', 'Glute Bridge', '2 × 10', '2 × 10', { sets: 2, rest: 20, warm: true }),
        P('b_swings', 'Leg Swings', '10 קדימה-אחורה + 10 לצדדים', '10 front-back + 10 sideways', { warm: true })
      ]),
      B('כוח + סופר-סט', 'Strength + superset', 32, [
        W('rdl', 'Romanian Deadlift', 3, 8, 10, 5, 150, { equip: ['barbell'], note: { he: 'מוט', en: 'barbell' } }),
        W('lunge', 'Reverse Lunge', 3, 8, 10, 2, 120, { side: true, equip: ['dumbbells'], note: { he: 'משקולות יד', en: 'dumbbells' } }),
        W('hipthrust', 'Hip Thrust', 3, 8, 10, 5, 0, { ramp: { after: 'rdl' }, group: 'B1', tag: '1a', equip: ['barbell', 'bench'] }),
        T('sideplank', 'Side Plank', 3, 25, 30, 60, { side: true, group: 'B1', tag: '1b' }),
        R('nordic', 'Nordic Curl (negative)', 2, 3, 5, 90)
      ]),
      B('ניידות ירך', 'Hip mobility', 6, [
        P('cossack', 'Cossack Squat', '2 × 6 לכל צד', '2 × 6 / side', { sets: 2, rest: 20, cue: 'cossack' }),
        P('deep_squat', 'Deep Squat Hold', '45 שנ׳', '45 s', { dur: 45 }),
        P('couch', 'Couch Stretch', '45 שנ׳ לכל צד', '45 s / side', { dur: 45, side: true }),
        P('pigeon', 'Pigeon Stretch', '45 שנ׳ לכל צד', '45 s / side', { dur: 45, side: true })
      ])
    ]
  },
  {
    id: 'C', icon: 'pulse', title: { he: 'אירובי + גמישות', en: 'Aerobic + flexibility' }, color: '#4CD6A4',
    focus: { he: 'סיבולת לב-ריאה · גמישות', en: 'Aerobic base · flexibility' },
    blocks: [
      B('חימום', 'Warm-up', 5, [
        P('c_walk', 'Brisk walk / easy bike', '5 דק׳', '5 min', { dur: 300, warm: true })
      ]),
      B('אירובי – אופציה אחת', 'Aerobic – pick one', 35, [
        {
          id: 'cardio', name: 'Aerobic', kind: 'cardio', sets: 1, rest: 0, equip: ['rower', 'bike'],
          options: [
            { id: 'z2', he: 'Zone 2 – ריצה / אופניים / חתירה', en: 'Zone 2 – run / bike / row', rx: { he: '30-40 דק׳ רצוף', en: '30-40 min continuous' }, timer: { mode: 'stopwatch', cap: 2400 } },
            { id: 'n4x4', he: 'Norwegian 4×4 (אופניים / חתירה)', en: 'Norwegian 4×4 (bike / row)', rx: { he: '4 × 4 דק׳ · 3 דק׳ קל ביניהם', en: '4 × 4 min · 3 min easy between' }, timer: { mode: 'intervals', work: 240, rest: 180, rounds: 4 } },
            { id: 'rope', he: 'דלגית + חתירה', en: 'Jump rope + row', rx: { he: '6 סבבים · 60 שנ׳ מנוחה', en: '6 rounds · 60 s rest' }, timer: { mode: 'stopwatch' } }
          ]
        }
      ]),
      B('Flow גמישות', 'Flexibility flow', 15, [
        P('cat_cow', 'Cat-Cow', '1 × 10', '1 × 10'),
        P('thread', 'Thread the Needle', '1 × 8 לכל צד', '1 × 8 / side'),
        P('lean9090', '90/90 Lean', '60 שנ׳ לכל צד', '60 s / side', { dur: 60, side: true }),
        P('pancake', 'Pancake Stretch', '2 × 45 שנ׳', '2 × 45 s', { sets: 2, dur: 45 }),
        P('ham_band', 'Hamstring Stretch (band)', '60 שנ׳ לכל צד', '60 s / side', { dur: 60, side: true, bring: ['band'] }),
        P('dead_hang', 'Dead Hang', '2 × 30 שנ׳', '2 × 30 s', { sets: 2, dur: 30, rest: 30 }),
        P('bridge', 'Bridge (full)', '3 × 10 שנ׳', '3 × 10 s', { sets: 3, dur: 10, rest: 30 })
      ])
    ]
  },
  {
    id: 'D', icon: 'pullbar', title: { he: 'PULL + שליטה גופנית', en: 'PULL + Body control' }, color: '#C49BFF',
    focus: { he: 'גב · ביצפס · שליטה גופנית', en: 'Back · biceps · body control' },
    blocks: [
      B('חימום', 'Warm-up', 10, [
        P('d_row', 'Row', '3 דק׳ קל', '3 min easy', { dur: 180, warm: true, equip: ['rower'] }),
        P('scap_pullups', 'Scapular Pull-ups', '2 × 8', '2 × 8', { sets: 2, rest: 20, warm: true }),
        P('pull_apart', 'Band Pull-Apart', '2 × 15', '2 × 15', { sets: 2, rest: 20, warm: true, bring: ['band'] }),
        P('active_hang', 'Active Hang', '2 × 20 שנ׳', '2 × 20 s', { sets: 2, dur: 20, rest: 30, warm: true })
      ]),
      B('כוח + סופר-סטים', 'Strength + supersets', 28, [
        W('pullups', 'Weighted Pull-ups', 3, 4, 6, 2.5, 180, { load: 'added', equip: ['bar'] }),
        W('csr', 'Chest Supported Row', 3, 8, 10, 2.5, 0, { group: 'D1', tag: '1a', equip: ['bench', 'dumbbells'] }),
        P('d_ext_rot', 'Band External Rotation', '3 × 15 לכל צד', '3 × 15 / side', { sets: 3, rest: 90, group: 'D1', tag: '1b', cue: 'ext_rot', bring: ['band'] }),
        W('pullover', 'DB Pullover', 2, 10, 12, 2, 0, { group: 'D2', tag: '2a', equip: ['dumbbells', 'bench'] }),
        W('hammer', 'Hammer Curl', 2, 10, 12, 2, 60, { group: 'D2', tag: '2b', equip: ['dumbbells'] })
      ]),
      B('שליטה גופנית', 'Body control', 10, [
        P('tgu', 'Turkish Get-up', '2 × 1 לכל צד', '2 × 1 / side', { sets: 2, rest: 45, cue: 'tgu', equip: ['kettlebell'] }),
        T('lsit', 'L-Sit', 3, 10, 15, 60, { cap: 30, note: { he: 'מקבילים', en: 'parallel bars' } }),
        P('bear_crawl', 'Bear Crawl in place', '2 × 30 שנ׳', '2 × 30 s', { sets: 2, dur: 30, rest: 45, cue: 'bear_crawl', note: { he: '4 קדימה + 4 אחורה', en: '4 forward + 4 back' } })
      ]),
      B('ניידות', 'Mobility', 5, [
        P('lat_stretch', 'Overhead Lat Stretch', '2 × 30 שנ׳', '2 × 30 s', { sets: 2, dur: 30, note: { he: 'מרפקים על ספסל', en: 'elbows on a bench' } }),
        P('thor_rot', 'Side-lying Thoracic Rotation', '1 × 8 לכל צד', '1 × 8 / side')
      ])
    ]
  },
  {
    id: 'E', icon: 'handstand', title: { he: 'SKILL & CONDITIONING', en: 'SKILL & CONDITIONING' }, color: '#FF6B9A',
    focus: { he: 'עמידת ידיים · קונדישנינג · ליבה', en: 'Handstand · conditioning · core' },
    blocks: [
      B('חימום', 'Warm-up', 8, [
        P('rope_easy', 'Jump Rope', '2 דק׳ קל', '2 min easy', { dur: 120, warm: true, bring: ['jumprope'] }),
        P('wrist_full', 'Wrist Prep (full)', '90 שנ׳', '90 s', { dur: 90, warm: true }),
        P('e_cars', 'Shoulder CARs + Band ER', '5 לכל צד + 15', '5 / side + 15', { warm: true, bring: ['band'] }),
        P('wall_walk', 'Wall Walk', '2 עליות', '2 climbs', { sets: 2, rest: 30, warm: true, cue: 'wall_walk' })
      ]),
      B('עמידת ידיים', 'Handstand', 20, [
        T('kickups', 'Freestanding Kick-ups', 6, 0, 5, 60, { best: true, note: { he: 'ניסיונות · שנ׳ באוויר', en: 'attempts · seconds up' } }),
        T('c2w', 'Chest-to-Wall Hold', 4, 25, 35, 60, { cap: 60 }),
        R('shoulder_taps', 'Wall Shoulder Taps', 3, 10, 20, 60, { climb: true, note: { he: 'נגיעות', en: 'taps' } })
      ]),
      B('קונדישנינג – 2 בלוקים', 'Conditioning – 2 blocks', 16, [
        { id: 'row_int', name: 'Row intervals', kind: 'timer', sets: 1, rest: 0, equip: ['rower'], rx: { he: '8 × (30 שנ׳ חזק + 30 שנ׳ קל)', en: '8 × (30 s hard + 30 s easy)' }, timer: { mode: 'intervals', work: 30, rest: 30, rounds: 8 } },
        {
          id: 'emom8', name: 'EMOM 8 (at the pull-up bar)', kind: 'timer', sets: 1, rest: 0, cue: 'emom8', equip: ['kettlebell', 'bar'],
          rx: { he: 'דקה 1: KB Swing ×15 · דקה 2: מתח ×5 / Australian Row ×10', en: 'Min 1: KB Swing ×15 · Min 2: Pull-ups ×5 / Australian Row ×10' },
          timer: { mode: 'emom', minutes: 8, stations: [{ he: 'KB Swing ×15', en: 'KB Swing ×15' }, { he: 'מתח ×5 / Australian Row ×10', en: 'Pull-ups ×5 / Aus. Row ×10' }] }
        }
      ]),
      B('ליבה', 'Core', 10, [
        P('dead_bug', 'Dead Bug', '3 × 8 לכל צד', '3 × 8 / side', { sets: 3, rest: 45, cue: 'dead_bug' }),
        P('pallof', 'Pallof Press', '2 × 10 לכל צד', '2 × 10 / side', { sets: 2, rest: 45, cue: 'pallof', equip: ['cable'] }),
        R('ab_wheel', 'Ab Wheel Rollout', 3, 8, 8, 60, { cue: 'ab_wheel', bring: ['abwheel'] })
      ])
    ]
  }
];

// Logs that were already written in the sheet (columns ש1, ש2), so targets are right from day one.
// Format as in the sheet: "weight reps reps reps" (reps-only / time: just the numbers).
export const SHEET_HISTORY = {
  A: { 1: { bench: '45 6 6 6', landmine: '30', facepull: '6.75' }, 2: { bench: '55 6 6 6', landmine: '30 8 7 7', facepull: '6.75 15 15 15', dips: '0 6 6 6' } },
  B: { 1: { rdl: '40 10 10 10', lunge: '10 8 8 8', hipthrust: '20 10 10 10' }, 2: { rdl: '50 8 8 8', lunge: '12 8 8 8', hipthrust: '20 10 10 10', sideplank: '25', nordic: '3 3 3' } },
  D: { 1: { pullups: '0 6 6 6', csr: '40 10 10 10', pullover: '10 10 10 10', hammer: '8 10 10 10' }, 2: { pullups: '5 6 6 6', csr: '42.5 10 10 10', pullover: '12 12 12', hammer: '8 12 12 12' } }
};

export const EQUIPMENT = ['barbell', 'dumbbells', 'bench', 'cable', 'bar', 'dipbars', 'bands', 'kettlebell', 'rower', 'bike'];

// Outdoor / partial equipment alternatives
export const ALTERNATIVES = {
  // cardio machines → running / bodyweight
  a_bike: { name: 'Easy jog / brisk walk', kind: 'plain', rx: { he: '3 דק׳ קל', en: '3 min easy' }, dur: 180 },
  b_bike: { name: 'Easy jog / brisk walk', kind: 'plain', rx: { he: '3 דק׳ קל', en: '3 min easy' }, dur: 180 },
  d_row: { name: 'Easy jog / brisk walk', kind: 'plain', rx: { he: '3 דק׳ קל', en: '3 min easy' }, dur: 180 },
  cardio: {
    name: 'Aerobic (outdoor)', kind: 'cardio',
    options: [
      { id: 'z2', he: 'Zone 2 – ריצה', en: 'Zone 2 – run', rx: { he: '30-40 דק׳ רצוף', en: '30-40 min continuous' }, timer: { mode: 'stopwatch', cap: 2400 } },
      { id: 'n4x4', he: 'Norwegian 4×4 – ריצה / עלייה', en: 'Norwegian 4×4 – run / hill', rx: { he: '4 × 4 דק׳ · 3 דק׳ הליכה ביניהם', en: '4 × 4 min · 3 min walk between' }, timer: { mode: 'intervals', work: 240, rest: 180, rounds: 4 } },
      { id: 'rope', he: 'דלגית + ריצה', en: 'Jump rope + run', rx: { he: '6 סבבים · 60 שנ׳ מנוחה', en: '6 rounds · 60 s rest' }, timer: { mode: 'stopwatch' } }
    ]
  },
  row_int: { name: 'Run intervals', kind: 'timer', rx: { he: '8 × (30 שנ׳ ריצה מהירה + 30 שנ׳ הליכה)', en: '8 × (30 s fast run + 30 s walk)' }, timer: { mode: 'intervals', work: 30, rest: 30, rounds: 8 } },
  emom8: {
    name: 'EMOM 8 (at the bar)', kind: 'timer', needs: ['bar'],
    rx: { he: 'דקה 1: Burpees ×10 · דקה 2: מתח ×5 / Australian Row ×10', en: 'Min 1: Burpees ×10 · Min 2: Pull-ups ×5 / Australian Row ×10' },
    timer: { mode: 'emom', minutes: 8, stations: [{ he: 'Burpees ×10', en: 'Burpees ×10' }, { he: 'מתח ×5 / Australian Row ×10', en: 'Pull-ups ×5 / Aus. Row ×10' }] }
  },
  tgu: { name: 'Turkish Get-up (no weight / shoe on fist)', kind: 'plain', rx: { he: '2 × 1 לכל צד', en: '2 × 1 / side' }, sets: 2, rest: 45 },
  pallof: { name: 'Band Pallof Press', kind: 'plain', rx: { he: '2 × 10 לכל צד', en: '2 × 10 / side' }, sets: 2, rest: 45, needs: ['bands'] },
  bench: { name: 'Push-ups (weighted vest / feet raised)', kind: 'reps', lo: 10, hi: 20 },
  landmine: { name: 'Pike Push-up', kind: 'reps', lo: 8, hi: 12 },
  facepull: { name: 'Band Face Pull', kind: 'reps', lo: 15, hi: 20, needs: ['bands'] },
  dips: { name: 'Bench Dips / Push-ups', kind: 'reps', lo: 10, hi: 15 },
  lateral: { name: 'Band Lateral Raise', kind: 'reps', lo: 12, hi: 15, needs: ['bands'] },
  rdl: { name: 'Single-leg RDL (bodyweight / KB)', kind: 'reps', lo: 8, hi: 12 },
  lunge: { name: 'Reverse Lunge (bodyweight)', kind: 'reps', lo: 12, hi: 15 },
  hipthrust: { name: 'Single-leg Glute Bridge', kind: 'reps', lo: 10, hi: 15 },
  pullups: { name: 'Pull-ups (bodyweight)', kind: 'reps', lo: 5, hi: 10, needs: ['bar'] },
  csr: { name: 'Australian Row', kind: 'reps', lo: 8, hi: 12, needs: ['bar'] },
  pullover: { name: 'Hanging Knee Raise', kind: 'reps', lo: 8, hi: 12, needs: ['bar'] },
  hammer: { name: 'Chin-ups (slow negative)', kind: 'reps', lo: 5, hi: 8, needs: ['bar'] }
};

export const DAY_ORDER = DAYS.map(d => d.id);
