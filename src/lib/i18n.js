const S = {
  en: {
    todayPlan: 'In this workout', exClosed: 'Exercise closed', timeTitle: 'Where the time went', tm_work: 'Sets', tm_rest: 'Rest', tm_warm: 'Warm-up', tm_move: 'Moving and setup', tm_pause: 'Breaks', tmPlan: 'planned {n}', timeFits: 'Within the hour', timeCut: '{n} min over the hour. What to shorten:', cut_pause: 'fewer long breaks', cut_move: 'move faster between exercises', cut_warm: 'a shorter warm-up', cut_slow: 'start the set as soon as the rest ends', cut_endRest: 'rest one minute only between exercises', cut_rest: 'a quarter less rest in the smaller lifts', cut_set: 'one set less', copyLog: 'Copy the log for Claude', copySheetLink: 'Copy the Sheet link', logEmpty: 'The log is still empty', stWeeks: 'weeks', weekStreak1: '1 week on target', plan: 'Plan', back: 'Back', lastRecord: 'Latest record', side1Done: 'Side 1 done', startSide2: 'Start side 2 · {t}', now: 'now', setsShort: 'sets', warmBlock: 'warm-up', warmCount: '{n} exercises', warmFinish: 'Warm-up done → workout', cueTitle: 'Before you start – key cues', cueGot: 'Got it', cueHide: 'Don\'t show for this exercise', cuePopups: 'Key cues pop up when an exercise starts', wristBadge: 'Wrist', until: 'until', wristTitle: 'Wrist mode', wristSub: 'For a sore wrist (extension): handstands, pike, dips, bench, push-ups and work on the hands are replaced by wrist-friendly exercises; wrist stretches are left out. Targets, records and skill stages are kept – you come back where you left off. Grip work stays (use straps).', wristOn: 'Turn on for {n} weeks', wristMore: 'One more week', wristOff: 'Back to the normal plan', wristEndedTitle: 'Wrist mode has ended', wristEndedSub: 'How is the wrist? Give it another week, or go back to the normal plan.', wristBack: 'Back to normal', wristSkip: 'Left out in wrist mode', wristSkipShort: '– wrist mode', pastTitle: 'Old records vs today', pastSub: 'From your older programs · % = today\'s best estimated 1RM out of the old one', pastThen: 'then', pastNow: 'today', pastNone: 'not done in the app yet', pastLine: 'old record', estNote: 'Estimated from your {x} – adjust after the first set', htSteps: 'Step by step', htBreath: 'Breathing & tempo', htCues: 'Key cues', htEasy: 'Easier', htHard: 'Harder', loudSound: 'Loud sounds (heard over music)', swapEx: 'Swap', swapTitle: 'Swap {x}', swapSub: 'Same muscles · tap = this workout only, “Always” = change the plan', swapBack: 'Back to {x}', swapNone: 'No good alternative in the library', swapAlways: 'Always', swapSaved: '{x} is now in the plan', switchSide: 'Switch sides', sideN: 'Side {n}/2', stopSide1: 'Side 1 done → switch', statsTab: 'Stats', stThisMonth: 'This month', stThisWeek: 'This week', stLastWeek: 'Last week', stAvg4: '4-week avg', stWorkouts: 'Workouts', stHours: 'hours', stSetsWork: 'working sets', stStreak: 'Streak', stWeeksGoal: 'weeks at {n}+ workouts', stMuscles: 'Sets per muscle', stMusclesSub: 'Main muscle = 1 set, helper = ½ · warm-ups not counted', stZone: 'Shaded band: 10–20 sets a week – a common target for growth', stLoad: 'Weekly load', stLoadSub: 'Last 12 weeks · tap a bar', stMinutes: 'Minutes', stSets: 'Sets', stKg: 'kg moved', stWeekOf: 'week of {d}', stSoFar: 'so far', stStrength: 'Strength trend', stStrengthSub: 'Estimated 1-rep max from your best set (Epley)', stE1rm: 'est. 1RM', stPrMark: 'record', stConsistency: 'Consistency', stConsistencySub: '{n} workouts in 12 weeks · each column is a week', stRestDay: 'rest day', stSkills: 'Skills', stHandstand: 'Freestanding handstand – best hold', stScore: 'Workout score', accessoryLabel: 'Accessory – weight goes up after 2 sessions in a row at the top', confirmNote: 'Top of the range again → the weight goes up next time', skillReady: 'Ready for the next stage', skillMet: 'Goal met twice in a row: {g}', skillGo: 'Level up', skillLater: 'Not yet', skillMoved: 'Moved to {x}', stageOf: 'Stage {i}/{n}', goalL: 'goal', bestHold: 'best {s} s', skillsTitle: 'Skill ladder', skillFinal: 'Last stage', stageL: 'Stage', warmStep: 'Warm-up {i}/{n}', warmDone: 'Warm-up done', skipWarm: 'Skip the warm-up', rampLabel: 'Warm-up sets before the working sets', warmTag: '+warm-up', musclesTitle: 'Muscles worked', weekN: 'week {n}', sinceSheet: 'since the sheet', prevShort: 'last', targetReached: 'target reached', holdFix: 'Fix the seconds if needed (time to tap), then finish', stopHold: 'Stop hold', imgCredit: 'Picture: Free Exercise DB (public domain)', fabHoldCancel: 'Hold 3 s to cancel', cancelling: 'Cancelling…', showPlan: 'Show the workout', hidePlan: 'Hide', exSwipeHint: 'Swipe sideways to move between exercises', scoreTitle: 'Workout score', scoreTargets: 'Targets hit', scoreDone: 'Completed', scoreShort: 'score', weekGoalMet: 'Weekly goal reached 💪', weekGoalLeft: '{n} more workouts this week', weekStreak: '{n} weeks in a row on target', weekStreakStart: 'Reach the goal to start a streak', progressTitle: 'Progress', weeksAgo: '{n} weeks ago', recordsTab: 'Records', noRecords: 'No records yet – they show up when you beat your best', weeklyGoal: 'Workouts per week (goal)', outdoorShort: 'Outdoor workout', inProgress: 'Workout in progress', deloadWeekStart: 'Start a deload week', deloadWeekOn: 'Deload week', deloadWeekSub: 'Every workout of the program this cycle: −10% weight, bottom of the range, one set less. Then back to your regular targets.', deloadWeekEnd: 'End the deload week', deloadWeekAuto: 'Deload week is on – workouts of the program start as deload', deloadWeekConfirm: 'Run the next cycle of this program as deload (−10% weight, one set less)?', deloadSuggestTitle: 'Time for a deload week?', deloadSuggestWeeks: '{n} weeks of training without a deload. A lighter week now helps you recover and keep progressing.', deloadSuggestStall: 'The weight went down in: {x}. A lighter week often breaks the stall.', notNow: 'Not now', singles: 'Single workouts', programsTitle: 'Programs', activeBadge: 'Active', makeActive: 'Make active', newProgram: 'New program', newSingle: 'New single workout', addToProgram: 'Add workout', programName: 'Program name', deleteProgram: 'Delete program', deleteProgramConfirm: 'Delete the program? Its workouts move to single workouts.', belongsTo: 'Belongs to', singleOpt: 'Single workout', noQueue: 'No program is active – pick a workout', singlesSub: 'Not part of a queue – e.g. a metcon or an outdoor session', bringTitle: 'Bring', bring_band: 'Resistance band', bring_jumprope: 'Jump rope', bring_foamroller: 'Foam roller', bring_abwheel: 'Ab wheel', moreEx: '+{n} more', bringEdit: 'Equipment to bring', navImprove: 'Improve', setsL: 'Sets', planTitle: 'Workouts', planSub: 'Tap a workout to edit it. The active program sets the queue on Home.', newWorkout: 'New workout',
    resetPlan: 'Reset to the original plan', resetConfirm: 'Replace all your edits with the original plan? History is kept.',
    editWorkout: 'Edit workout', save: 'Save', discardConfirm: 'Discard your changes?', deleteDayConfirm: 'Delete this workout? History is kept.',
    workoutName: 'Workout name', estMinutes: 'Estimated length (calculated)', dragHint: 'Drag ⠿ to reorder (also between blocks). Tap an exercise to edit it.', drag: 'Drag',
    addExercise: 'Add exercise', addBlock: 'Add block', deleteWorkout: 'Delete workout', deleteBlockConfirm: 'The block has exercises. Delete it?',
    exerciseName: 'Exercise name', kind_weighted: 'Weight', kind_reps: 'Reps', kind_time: 'Hold', kind_plain: 'Simple', kind_cardio: 'Cardio', kind_timer: 'Timer block',
    fromReps: 'Reps from', toReps: 'Reps to', fromSec: 'Seconds from', toSec: 'Seconds to', durSec: 'Timer (s)', restSec: 'Rest (s)', incKg: 'Increment (kg)',
    rxText: 'Prescription text', noteText: 'Note', addedLoad: 'Bodyweight + added weight', perSide: 'Per side', supersetPrev: 'Superset with the exercise above',
    removeExercise: 'Remove exercise', library: 'Library', manualAdd: 'Add manually', search: 'Search', all: 'All',
    g_legs: 'Legs', g_push: 'Push', g_pull: 'Pull', g_core: 'Core', g_skill: 'Skill', g_mobility: 'Mobility', g_cardio: 'Cardio',
    blockName: 'Block name', deleteBlock: 'Delete block',
    appName: 'Training', login: 'Sign in with Google', loginSub: 'Your workouts are saved to your account and work offline.',
    goodMorning: 'Good morning', goodAfternoon: 'Good afternoon', goodEvening: 'Good evening',
    nextUp: 'Next in queue', chosen: 'Chosen workout', backToQueue: 'Back to the queue', pickOther: 'Pick another ▾', start: 'Start workout', startDeload: 'Start as deload',
    exercises: 'exercises', min: 'min', last: 'Last', daysAgo: '{n} days ago', today: 'today', yesterday: 'yesterday',
    home: 'Home', history: 'History', improvements: 'Improvements', settings: 'Settings',
    resume: 'Back to workout', timerOnly: 'Timer only', openItems: 'open',
    pickTitle: 'Pick a workout', close: 'Close', recommended: 'Next', queueNote: 'Pick a workout – it appears on Home, ready to start. The queue continues from it.',
    outdoor: 'Outdoor / partial equipment', outdoorSub: 'Mark what you have; missing equipment is swapped for alternatives.',
    eq_barbell: 'Barbell', eq_dumbbells: 'Dumbbells', eq_bench: 'Bench', eq_cable: 'Cable', eq_bar: 'Pull-up bar', eq_dipbars: 'Dip bars', eq_bands: 'Bands', eq_kettlebell: 'Kettlebell', eq_rower: 'Rower', eq_bike: 'Exercise bike',
    allGym: 'Full gym', outdoorPreset: 'Outdoor park',
    target: 'Target', sets: 'sets', set: 'Set', rest: 'Rest', now: 'now', weight: 'Weight · kg', added: 'Added · kg', reps: 'Reps', seconds: 'Seconds',
    rir: 'RIR', optional: 'optional', finishSet: 'Finish set {n}', restFor: 'rest {t}', noRest: 'next: {x}',
    asPlanned: '✓ As planned ›', nextEx: 'Next ›', skip: 'Skip', addSet: '+ Set', removeSet: '− Set',
    lastTime: 'Last time', warmupSets: 'Warm-up', firstTime: 'First time – pick a comfortable weight',
    howTo: 'How to perform?', historyLink: 'History', upNext: 'Up next', superset: 'Superset', done: 'Done', doneNext: '✓ Done · next ›',
    markSet: 'Done set {n}', startTimer: 'Start {t}', holdTimer: 'Start hold', stop: 'Stop',
    dirUp: 'Up', dirDown: 'Down 5%', dirHold: 'Hold', dirFirst: 'First time', dirReady: 'Ready for a harder version', dirDeload: 'Deload',
    restTitle: 'Rest', of: 'of', skipRest: 'Skip', nextSet: 'Next set', finishedExercise: 'Finished this exercise – next ›', goNow: 'Go!',
    muted: 'Muted', sound: 'Sound', vibrateNote: 'Vibrates at the end of rest',
    workoutOptions: 'Workout options', minimize: 'Minimize and browse', minimizeSub: 'Workout and timers keep running · back via the center button',
    switchWorkout: 'Switch workout', switchSub: 'e.g. to outdoor · only before any set is logged', switchBlocked: 'Sets already logged – finish early instead',
    finishEarly: 'Finish early and save', finishEarlySub: 'Saves only what was done', deloadToggle: 'Deload this session', deloadSub: 'This workout only: −10% weight, one set less, not counted for progression',
    cancelWorkout: 'Cancel workout', cancelSub: 'Deleted immediately, no trace', cancelConfirm: 'Sets were logged. Delete this workout anyway?', undo: 'Undo', cancelled: 'Workout cancelled',
    overview: 'All exercises', jumpTo: 'Jump to',
    summaryDone: '{x} completed', setsDone: 'Sets', volume: 'Volume (kg)', targetsHit: 'Targets hit', newPR: 'New record', exercise: 'Exercise', did: 'Done', nextTarget: 'Next target',
    howFelt: 'How did it feel?', hard: 'very hard', easy: 'easy', sessionNote: 'Note for this workout', notePh: 'e.g. gym was busy, skipped bear crawl', saveFinish: 'Save and finish',
    fbTitle: 'Note for the improvements box', fb_bug: 'Bug', fb_improve: 'Improvement', fb_conclusion: 'Conclusion', fb_plan: 'Plan request',
    fbPh: 'What happened / what would you change?', fbPlanPh: 'Free text, e.g. "replace Hip Thrust with Leg Press from next week"', fbSave: 'Save and go back', fbRestRunning: 'Rest continues',
    fbList: 'List ›', fbSaved: 'Saved to the improvements box',
    impTitle: 'Improvements box', impOpen: 'open', impFixed: 'Fixed', impAll: 'Open', syncSheet: 'Sync to Google Sheet', syncing: 'Syncing…', synced: 'Synced', openSheet: 'Open the sheet',
    copyOpen: 'Copy open items for Claude', copied: 'Copied', syncFailed: 'Sync failed: {e}', claudeNote: 'Claude', empty: 'Nothing here yet',
    st_open: 'open', st_fixed: 'fixed', st_planned: 'planned', st_wontfix: "won't fix",
    histTitle: 'History', sessionsTab: 'Workouts', exercisesTab: 'Exercises', sheetWeek: 'Sheet · week {n}', minutes: '{n} min', noHistory: 'No history yet',
    cues: 'Cues', doIt: 'Correct execution', mistakes: 'Common mistakes', stopIf: 'Stop if', video: 'Watch a video', noCues: 'No written cues yet – the video search opens YouTube.',
    progress: 'Progress', best: 'Best',
    language: 'Language', timerSound: 'Timer sound', vibration: 'Vibration', sheetLink: 'Improvements sheet', notCreated: 'Created on first sync',
    exportData: 'Export data (JSON)', importData: 'Import data (JSON)', imported: 'Imported {n} items', signOut: 'Sign out', version: 'Version',
    timer: 'Timer', emom: 'EMOM', amrap: 'AMRAP', tabata: 'Tabata', fortime: 'For Time', intervals: 'Intervals', stopwatch: 'Stopwatch',
    minutesL: 'Minutes', work: 'Work', restL: 'Rest', rounds: 'Rounds', capMin: 'Time cap (min)', go: 'Start', pause: 'Pause', resumeT: 'Resume', finish: 'Finish',
    round: 'Round', minute: 'Minute', getReady: 'Get ready', cancel: 'Cancel', roundsDone: 'Rounds', addRound: '+1 round', timeUp: 'Time!', result: 'Result',
    cardioPick: 'Pick an option', manual: 'Manual log', duration: 'Duration (min)', distance: 'Distance (km)', avgHr: 'Avg HR', saveNext: 'Save · next ›', useTimer: 'Use timer',
    offline: 'Offline – saved on the phone, will sync', sideNote: 'per side', planLoadError: 'Could not load data',
    workoutLabel: 'Workout', deloadBadge: 'Deload', outdoorBadge: 'Outdoor', noEquip: 'No equipment – skip', alt: 'Alternative'
  },
  he: {
    todayPlan: 'מה באימון', exClosed: 'התרגיל נסגר', timeTitle: 'לאן הלך הזמן', tm_work: 'סטים', tm_rest: 'מנוחות', tm_warm: 'חימום', tm_move: 'מעברים והתארגנות', tm_pause: 'הפסקות', tmPlan: 'מתוכנן {n}', timeFits: 'בתוך השעה', timeCut: '{n} דק׳ מעל השעה. מה לקצר:', cut_pause: 'פחות הפסקות ארוכות', cut_move: 'לעבור מהר יותר בין תרגילים', cut_warm: 'חימום קצר יותר', cut_slow: 'להתחיל את הסט מיד כשהמנוחה נגמרת', cut_endRest: 'רק דקה מנוחה בין תרגיל לתרגיל', cut_rest: 'רבע פחות מנוחה בתרגילי העזר', cut_set: 'סט אחד פחות', copyLog: 'העתק את הלוג לשיחה עם Claude', copySheetLink: 'העתק קישור לגיליון', logEmpty: 'הלוג עדיין ריק', stWeeks: 'שבועות', weekStreak1: 'שבוע אחד ביעד', plan: 'תוכנית', back: 'חזור', lastRecord: 'שיא אחרון', side1Done: 'צד 1 הושלם', startSide2: 'התחל צד 2 · {t}', now: 'עכשיו', setsShort: 'סטים', warmBlock: 'חימום', warmCount: '{n} תרגילים', warmFinish: 'סיום חימום ← לאימון', cueTitle: 'לפני שמתחילים – דגשים', cueGot: 'הבנתי', cueHide: 'אל תציג בתרגיל הזה', cuePopups: 'חלון דגשים בתחילת כל תרגיל', wristBadge: 'שורש', until: 'עד', wristTitle: 'מצב שורש כף יד', wristSub: 'לשורש כואב (כיפוף לאחור): עמידת ידיים, Pike, דיפס, בנצ׳, שכיבות סמיכה ועבודה על הידיים מוחלפים בתרגילים שלא מעמיסים על השורש, ומתיחות שורש יוצאות מהאימון. היעדים, השיאים והשלבים בסולמות נשמרים – חוזרים בדיוק מאיפה שעצרת. תרגילי אחיזה נשארים (עם רצועות).', wristOn: 'הפעל ל-{n} שבועות', wristMore: 'עוד שבוע', wristOff: 'חזור לתוכנית הרגילה', wristEndedTitle: 'מצב שורש כף יד הסתיים', wristEndedSub: 'איך השורש? אפשר עוד שבוע, או לחזור לתוכנית הרגילה.', wristBack: 'חזור לרגיל', wristSkip: 'יוצא מהאימון במצב שורש', wristSkipShort: '– מצב שורש', pastTitle: 'שיאי עבר מול היום', pastSub: 'מהתוכניות הישנות שלך · % = ה-1RM המשוער הכי טוב היום מתוך השיא הישן', pastThen: 'אז', pastNow: 'היום', pastNone: 'עוד לא בוצע באפליקציה', pastLine: 'שיא עבר', estNote: 'הערכה לפי ה-{x} שלך – תתקן אחרי הסט הראשון', htSteps: 'שלב אחר שלב', htBreath: 'נשימה וקצב', htCues: 'דגשים חשובים', htEasy: 'גרסה קלה', htHard: 'גרסה קשה', loudSound: 'צלילים חזקים (נשמעים מעל מוזיקה)', swapEx: 'החלף', swapTitle: 'החלפת {x}', swapSub: 'אותם שרירים · לחיצה = לאימון הזה בלבד, „תמיד” = שינוי בתוכנית', swapBack: 'חזור ל-{x}', swapNone: 'אין חלופה מתאימה בספרייה', swapAlways: 'תמיד', swapSaved: '{x} נכנס לתוכנית', switchSide: 'החלף צד', sideN: 'צד {n}/2', stopSide1: 'סיום צד 1 ← החלף', statsTab: 'סטטיסטיקה', stThisMonth: 'החודש', stThisWeek: 'השבוע', stLastWeek: 'שבוע שעבר', stAvg4: 'ממוצע 4 שב׳', stWorkouts: 'אימונים', stHours: 'שעות', stSetsWork: 'סטי עבודה', stStreak: 'רצף', stWeeksGoal: 'שבועות עם {n}+ אימונים', stMuscles: 'סטים לכל שריר', stMusclesSub: 'שריר עיקרי = סט, משני = ½ · בלי חימום', stZone: 'הפס המוצלל: 10–20 סטים בשבוע – יעד מקובל לבניית שריר', stLoad: 'עומס שבועי', stLoadSub: '12 שבועות אחרונים · לחץ על עמודה', stMinutes: 'דקות', stSets: 'סטים', stKg: 'ק״ג שהורמו', stWeekOf: 'שבוע של {d}', stSoFar: 'עד עכשיו', stStrength: 'התקדמות בכוח', stStrengthSub: '1RM משוער מהסט הטוב באימון (נוסחת Epley)', stE1rm: '1RM משוער', stPrMark: 'שיא', stConsistency: 'עקביות', stConsistencySub: '{n} אימונים ב-12 שבועות · כל עמודה היא שבוע', stRestDay: 'יום מנוחה', stSkills: 'סקילים', stHandstand: 'עמידת ידיים חופשית – שיא החזקה', stScore: 'ציון אימון', accessoryLabel: 'תרגיל עזר – עלייה במשקל אחרי 2 אימונים ברצף בראש הטווח', confirmNote: 'עוד פעם בראש הטווח → בפעם הבאה המשקל עולה', skillReady: 'מוכן לשלב הבא', skillMet: 'עמדת במטרה פעמיים ברצף: {g}', skillGo: 'עלה שלב', skillLater: 'עוד לא', skillMoved: 'עברת ל-{x}', stageOf: 'שלב {i}/{n}', goalL: 'מטרה', bestHold: 'שיא {s} שנ׳', skillsTitle: 'שלבי התקדמות', skillFinal: 'שלב אחרון', stageL: 'שלב', warmStep: 'חימום {i}/{n}', warmDone: 'בוצע חימום', skipWarm: 'דלג על החימום', rampLabel: 'סטי חימום לפני סטי העבודה', warmTag: '+חימום', musclesTitle: 'שרירים עובדים', weekN: 'שבוע {n}', sinceSheet: 'מאז הגיליון', prevShort: 'קודם', targetReached: 'הגעת ליעד', holdFix: 'תקן את השניות אם צריך (הזמן עד הלחיצה), ואז סיים', stopHold: 'עצור החזקה', imgCredit: 'תמונה: Free Exercise DB (נחלת הכלל)', fabHoldCancel: 'החזק 3 שנ׳ לביטול', cancelling: 'מבטל…', showPlan: 'הצג את האימון', hidePlan: 'הסתר', exSwipeHint: 'החלק הצידה כדי לעבור בין תרגילים', scoreTitle: 'ציון אימון', scoreTargets: 'יעדים שהושגו', scoreDone: 'הושלם', scoreShort: 'ציון', weekGoalMet: 'יעד שבועי הושג 💪', weekGoalLeft: 'עוד {n} אימונים השבוע', weekStreak: '{n} שבועות ברצף ביעד', weekStreakStart: 'עמוד ביעד כדי להתחיל רצף', progressTitle: 'התקדמות', weeksAgo: 'לפני {n} שבועות', recordsTab: 'שיאים', noRecords: 'אין עדיין שיאים – הם יופיעו כשתשבור את הטוב ביותר שלך', weeklyGoal: 'אימונים בשבוע (יעד)', outdoorShort: 'אימון בחוץ', inProgress: 'אימון פעיל', deloadWeekStart: 'התחל שבוע Deload', deloadWeekOn: 'שבוע Deload', deloadWeekSub: 'כל אימוני התוכנית בסבב הזה: ‎−10% משקל, תחתית הטווח, סט אחד פחות. אחר כך חוזרים ליעדים הרגילים.', deloadWeekEnd: 'סיים את שבוע ה־Deload', deloadWeekAuto: 'שבוע Deload פעיל – אימוני התוכנית מתחילים כ־Deload', deloadWeekConfirm: 'להריץ את הסבב הבא של התוכנית כ־Deload (‎−10% משקל, סט אחד פחות)?', deloadSuggestTitle: 'הגיע הזמן לשבוע Deload?', deloadSuggestWeeks: '{n} שבועות של אימונים בלי Deload. שבוע קל עכשיו עוזר להתאושש ולהמשיך להתקדם.', deloadSuggestStall: 'המשקל ירד ב: {x}. שבוע קל שובר הרבה פעמים את התקיעות.', notNow: 'לא עכשיו', singles: 'אימונים בודדים', programsTitle: 'תוכניות', activeBadge: 'פעילה', makeActive: 'הפוך לפעילה', newProgram: 'תוכנית חדשה', newSingle: 'אימון בודד חדש', addToProgram: 'הוסף אימון', programName: 'שם התוכנית', deleteProgram: 'מחק תוכנית', deleteProgramConfirm: 'למחוק את התוכנית? האימונים שלה יעברו לאימונים בודדים.', belongsTo: 'שייך ל־', singleOpt: 'אימון בודד', noQueue: 'אין תוכנית פעילה – בחר אימון', singlesSub: 'לא חלק מתור – למשל מטקון או אימון בחוץ', bringTitle: 'ציוד לקחת', bring_band: 'גומייה', bring_jumprope: 'דלגית', bring_foamroller: 'פום רולר', bring_abwheel: 'גלגל בטן', moreEx: '+{n} נוספים', bringEdit: 'ציוד שצריך להביא', navImprove: 'שיפורים', setsL: 'סטים', planTitle: 'אימונים', planSub: 'לחץ על אימון כדי לערוך אותו. התוכנית הפעילה קובעת את התור במסך הבית.', newWorkout: 'אימון חדש',
    resetPlan: 'חזרה לתוכנית המקורית', resetConfirm: 'להחליף את כל השינויים בתוכנית המקורית? ההיסטוריה נשמרת.',
    editWorkout: 'עריכת אימון', save: 'שמור', discardConfirm: 'לבטל את השינויים?', deleteDayConfirm: 'למחוק את האימון? ההיסטוריה נשמרת.',
    workoutName: 'שם האימון', estMinutes: 'משך משוער (מחושב)', dragHint: 'גרור את ⠿ כדי לשנות סדר (גם בין בלוקים). לחץ על תרגיל כדי לערוך.', drag: 'גרירה',
    addExercise: 'הוסף תרגיל', addBlock: 'הוסף בלוק', deleteWorkout: 'מחק אימון', deleteBlockConfirm: 'יש תרגילים בבלוק. למחוק?',
    exerciseName: 'שם התרגיל', kind_weighted: 'משקל', kind_reps: 'חזרות', kind_time: 'החזקה', kind_plain: 'פשוט', kind_cardio: 'אירובי', kind_timer: 'בלוק טיימר',
    fromReps: 'חזרות מ־', toReps: 'עד', fromSec: 'שניות מ־', toSec: 'עד', durSec: 'טיימר (שנ׳)', restSec: 'מנוחה (שנ׳)', incKg: 'קפיצה (ק״ג)',
    rxText: 'טקסט מרשם', noteText: 'הערה', addedLoad: 'משקל גוף + משקל נוסף', perSide: 'לכל צד', supersetPrev: 'סופר-סט עם התרגיל שמעל',
    removeExercise: 'הסר תרגיל', library: 'ספרייה', manualAdd: 'הוספה ידנית', search: 'חיפוש', all: 'הכל',
    g_legs: 'רגליים', g_push: 'דחיפה', g_pull: 'משיכה', g_core: 'ליבה', g_skill: 'סקיל', g_mobility: 'ניידות', g_cardio: 'אירובי',
    blockName: 'שם הבלוק', deleteBlock: 'מחק בלוק',
    appName: 'אימונים', login: 'כניסה עם Google', loginSub: 'האימונים נשמרים בחשבון שלך ועובדים גם בלי אינטרנט.',
    goodMorning: 'בוקר טוב', goodAfternoon: 'צהריים טובים', goodEvening: 'ערב טוב',
    nextUp: 'האימון הבא בתור', chosen: 'האימון שבחרת', backToQueue: 'חזרה לאימון שבתור', pickOther: 'בחר אימון אחר ▾', start: 'התחל אימון', startDeload: 'התחל כ־Deload',
    exercises: 'תרגילים', min: 'דק׳', last: 'אחרון', daysAgo: 'לפני {n} ימים', today: 'היום', yesterday: 'אתמול',
    home: 'בית', history: 'היסטוריה', improvements: 'שיפורים', settings: 'הגדרות',
    resume: 'חזור לאימון', timerOnly: 'טיימר בלבד', openItems: 'פתוחים',
    pickTitle: 'בחר אימון', close: 'סגור', recommended: 'הבא', queueNote: 'בחר אימון – הוא יופיע במסך הראשי, מוכן להתחלה. התור ימשיך ממנו.',
    outdoor: 'אימון בחוץ / ציוד חלקי', outdoorSub: 'סמן מה יש, וציוד חסר יוחלף בחלופה.',
    eq_barbell: 'מוט', eq_dumbbells: 'משקולות יד', eq_bench: 'ספסל', eq_cable: 'כבל', eq_bar: 'מוט מתח', eq_dipbars: 'מקבילים', eq_bands: 'גומיות', eq_kettlebell: 'קטלבל', eq_rower: 'מכונת חתירה', eq_bike: 'אופני כושר',
    allGym: 'חדר כושר מלא', outdoorPreset: 'פארק בחוץ',
    target: 'יעד', sets: 'סטים', set: 'סט', rest: 'מנוחה', now: 'עכשיו', weight: 'משקל · ק״ג', added: 'משקל נוסף · ק״ג', reps: 'חזרות', seconds: 'שניות',
    rir: 'RIR', optional: 'אופציונלי', finishSet: 'סיים סט {n}', restFor: 'מנוחה {t}', noRest: 'הבא: {x}',
    asPlanned: '✓ כמתוכנן ›', nextEx: 'הבא ›', skip: 'דלג', addSet: '+ סט', removeSet: '− סט',
    lastTime: 'פעם קודמת', warmupSets: 'חימום', firstTime: 'פעם ראשונה – בחר משקל נוח',
    howTo: 'איך מבצעים?', historyLink: 'היסטוריה', upNext: 'הבא', superset: 'סופר-סט', done: 'בוצע', doneNext: '✓ בוצע · הבא ›',
    markSet: 'בוצע סט {n}', startTimer: 'התחל {t}', holdTimer: 'התחל החזקה', stop: 'עצור',
    dirUp: 'עלייה', dirDown: 'ירידה 5%', dirHold: 'אותו משקל', dirFirst: 'פעם ראשונה', dirReady: 'מוכן לגרסה קשה יותר', dirDeload: 'Deload',
    restTitle: 'מנוחה', of: 'מתוך', skipRest: 'דלג', nextSet: 'הסט הבא', finishedExercise: 'סיימתי את התרגיל – לתרגיל הבא ›', goNow: 'קדימה!',
    muted: 'מושתק', sound: 'צליל', vibrateNote: 'רטט בסוף המנוחה',
    workoutOptions: 'אפשרויות אימון', minimize: 'מזער והמשך לשוטט', minimizeSub: 'האימון והטיימר ממשיכים · חזרה בכפתור המרכזי',
    switchWorkout: 'החלף אימון', switchSub: 'למשל לאימון בחוץ · רק לפני שנרשם סט', switchBlocked: 'כבר נרשמו סטים – אפשר לסיים מוקדם',
    finishEarly: 'סיים מוקדם ושמור', finishEarlySub: 'נשמר רק מה שבוצע', deloadToggle: 'אימון Deload', deloadSub: 'רק לאימון הזה: ‎−10% משקל, סט אחד פחות, לא נספר להתקדמות',
    cancelWorkout: 'בטל אימון', cancelSub: 'יימחק מיד, בלי עקבות', cancelConfirm: 'כבר נרשמו סטים. למחוק בכל זאת?', undo: 'בטל פעולה', cancelled: 'האימון בוטל',
    overview: 'כל התרגילים', jumpTo: 'מעבר אל',
    summaryDone: '{x} הושלם', setsDone: 'סטים', volume: 'נפח (ק״ג)', targetsHit: 'יעדים שהושגו', newPR: 'שיא חדש', exercise: 'תרגיל', did: 'בוצע', nextTarget: 'יעד הבא',
    howFelt: 'איך הרגיש האימון?', hard: 'קשה מאוד', easy: 'קל', sessionNote: 'הערה לאימון', notePh: 'לדוגמה: מכון עמוס, דילגתי על Bear Crawl', saveFinish: 'שמור וסיים',
    fbTitle: 'הערה לתיבת השיפורים', fb_bug: 'תקלה', fb_improve: 'שיפור', fb_conclusion: 'מסקנה', fb_plan: 'בקשה לתוכנית',
    fbPh: 'מה קרה / מה היית משנה?', fbPlanPh: 'בשפה חופשית, למשל: "להחליף Hip Thrust ב־Leg Press מהשבוע הבא"', fbSave: 'שמור וחזור', fbRestRunning: 'מנוחה ממשיכה',
    fbList: 'לרשימה ›', fbSaved: 'נשמר בתיבת השיפורים',
    impTitle: 'תיבת שיפורים', impOpen: 'פתוחים', impFixed: 'תוקנו', impAll: 'פתוחים', syncSheet: 'סנכרן לגיליון', syncing: 'מסנכרן…', synced: 'מסונכרן', openSheet: 'פתח את הגיליון',
    copyOpen: 'העתק את הפתוחים לשיחה עם Claude', copied: 'הועתק', syncFailed: 'הסנכרון נכשל: {e}', claudeNote: 'Claude', empty: 'אין כאן עדיין כלום',
    st_open: 'פתוח', st_fixed: 'תוקן', st_planned: 'מתוכנן', st_wontfix: 'לא יתוקן',
    histTitle: 'היסטוריה', sessionsTab: 'אימונים', exercisesTab: 'תרגילים', sheetWeek: 'מהגיליון · שבוע {n}', minutes: '{n} דק׳', noHistory: 'אין עדיין היסטוריה',
    cues: 'דגשים', doIt: 'ביצוע נכון', mistakes: 'טעויות נפוצות', stopIf: 'לעצור אם', video: 'צפה בסרטון', noCues: 'אין עדיין דגשים כתובים – החיפוש פותח את YouTube.',
    progress: 'התקדמות', best: 'שיא',
    language: 'שפה', timerSound: 'צליל טיימר', vibration: 'רטט', sheetLink: 'גיליון השיפורים', notCreated: 'ייווצר בסנכרון הראשון',
    exportData: 'ייצוא נתונים (JSON)', importData: 'ייבוא נתונים (JSON)', imported: 'יובאו {n} פריטים', signOut: 'התנתק', version: 'גרסה',
    timer: 'טיימר', emom: 'EMOM', amrap: 'AMRAP', tabata: 'Tabata', fortime: 'For Time', intervals: 'אינטרוולים', stopwatch: 'סטופר',
    minutesL: 'דקות', work: 'עבודה', restL: 'מנוחה', rounds: 'סבבים', capMin: 'מגבלת זמן (דק׳)', go: 'התחל', pause: 'השהה', resumeT: 'המשך', finish: 'סיים',
    round: 'סבב', minute: 'דקה', getReady: 'היכון', cancel: 'ביטול', roundsDone: 'סבבים', addRound: '‎+1 סבב', timeUp: 'נגמר הזמן!', result: 'תוצאה',
    cardioPick: 'בחר אופציה', manual: 'רישום ידני', duration: 'משך (דק׳)', distance: 'מרחק (ק״מ)', avgHr: 'דופק ממוצע', saveNext: 'שמור · הבא ›', useTimer: 'טיימר',
    offline: 'אין אינטרנט – נשמר בטלפון ויסונכרן', sideNote: 'לכל צד', planLoadError: 'לא הצלחתי לטעון נתונים',
    workoutLabel: 'אימון', deloadBadge: 'Deload', outdoorBadge: 'בחוץ', noEquip: 'אין ציוד – דלג', alt: 'חלופה'
  }
};

export function makeT(lang) {
  const dict = S[lang] || S.en;
  return (key, vars) => {
    let s = dict[key] ?? S.en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };
}

export const tx = (obj, lang) => (obj == null ? '' : typeof obj === 'string' ? obj : obj[lang] ?? obj.en ?? obj.he ?? '');

export const fmtClock = (sec) => {
  const neg = sec < 0;
  sec = Math.abs(Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const body = h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  return (neg ? '+' : '') + body;
};

// "2 × 10" style prescriptions keep left-to-right order inside Hebrew text
export const isSetsRx = (s) => /^\s*\d+\s*×/.test(s || '');
