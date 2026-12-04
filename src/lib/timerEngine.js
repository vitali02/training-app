// Timestamp-based workout timers: EMOM, AMRAP, Tabata, For Time, Intervals, Stopwatch.
// A config becomes a list of phases; the state at any moment is derived from elapsed time,
// so the timer stays correct after the screen sleeps or the app is minimized.

export const PRESETS = {
  emom: { mode: 'emom', minutes: 10 },
  amrap: { mode: 'amrap', minutes: 12 },
  tabata: { mode: 'tabata', work: 20, rest: 10, rounds: 8 },
  fortime: { mode: 'fortime', cap: 15 * 60 },
  intervals: { mode: 'intervals', work: 30, rest: 30, rounds: 8 },
  stopwatch: { mode: 'stopwatch' }
};

const PREP = 5; // "get ready" countdown

export function phasesOf(cfg) {
  const ph = [{ kind: 'prep', dur: PREP }];
  switch (cfg.mode) {
    case 'emom':
      for (let m = 0; m < cfg.minutes; m++) ph.push({ kind: 'work', dur: 60, round: m + 1, of: cfg.minutes, station: cfg.stations ? cfg.stations[m % cfg.stations.length] : null });
      break;
    case 'amrap':
      ph.push({ kind: 'work', dur: cfg.minutes * 60, round: 1, of: 1 });
      break;
    case 'tabata':
    case 'intervals':
      for (let r = 0; r < cfg.rounds; r++) {
        ph.push({ kind: 'work', dur: cfg.work, round: r + 1, of: cfg.rounds });
        if (cfg.rest > 0 && r < cfg.rounds - 1) ph.push({ kind: 'rest', dur: cfg.rest, round: r + 1, of: cfg.rounds });
      }
      break;
    case 'fortime':
      ph.push({ kind: 'work', dur: cfg.cap || Infinity, up: true, round: 1, of: 1 });
      break;
    default: // stopwatch
      ph.push({ kind: 'work', dur: cfg.cap ? Infinity : Infinity, up: true, round: 1, of: 1 });
  }
  return ph;
}

export const totalOf = (phases) => phases.reduce((a, p) => a + p.dur, 0);

// run = { startedAt, pausedAt, pausedTotal }
export function elapsedOf(run, now) {
  if (!run?.startedAt) return 0;
  const end = run.pausedAt ?? now;
  return Math.max(0, (end - run.startedAt - (run.pausedTotal || 0)) / 1000);
}

export function stateAt(phases, el) {
  let acc = 0;
  for (let i = 0; i < phases.length; i++) {
    const p = phases[i];
    if (el < acc + p.dur) {
      const inPh = el - acc;
      return { i, phase: p, inPhase: inPh, left: p.dur - inPh, done: false, total: el - PREP };
    }
    acc += p.dur;
  }
  const last = phases[phases.length - 1];
  return { i: phases.length - 1, phase: last, inPhase: last.dur, left: 0, done: true, total: el - PREP };
}

export function describe(cfg, t) {
  switch (cfg.mode) {
    case 'emom': return `EMOM ${cfg.minutes}′`;
    case 'amrap': return `AMRAP ${cfg.minutes}′`;
    case 'tabata': return `Tabata ${cfg.rounds} × ${cfg.work}/${cfg.rest}`;
    case 'intervals': return `${cfg.rounds} × ${cfg.work}s / ${cfg.rest}s`;
    case 'fortime': return `For Time · cap ${Math.round(cfg.cap / 60)}′`;
    default: return t ? t('stopwatch') : 'Stopwatch';
  }
}
