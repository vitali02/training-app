import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon, Ring, Stepper, useNow, useBack, BackButton, useWakeLock } from '../components.jsx';
import { tx, fmtClock } from '../lib/i18n.js';
import { PRESETS, phasesOf, elapsedOf, stateAt, describe } from '../lib/timerEngine.js';
import { signal } from '../lib/sound.js';

const LS = 'ta-timer-run';
const MODES = ['emom', 'amrap', 'tabata', 'fortime', 'intervals', 'stopwatch'];

export default function TimerScreen({ cfg: preset, title, onDone, onClose }) {
  const { t, lang, settings, setSettings, active } = useStore();
  const saved = useMemo(() => { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch { return null; } }, []);
  const [cfg, setCfg] = useState(preset || saved?.cfg || PRESETS.emom);
  const [run, setRun] = useState(saved && !preset ? saved.run : null);
  const [rounds, setRounds] = useState(saved && !preset ? saved.rounds || 0 : 0);
  const now = useNow(200, !!run && !run.pausedAt);
  useWakeLock(!!run && !run.pausedAt);
  const phases = useMemo(() => phasesOf(cfg), [cfg]);
  const el = elapsedOf(run, now);
  const st = run ? stateAt(phases, el) : null;
  const last = useRef({});
  // back: closes the setup screen; a running timer is stopped with "Finish" or ✕ only
  useBack(() => { if (!run) onClose(); });

  useEffect(() => {
    try { run ? localStorage.setItem(LS, JSON.stringify({ cfg, run, rounds })) : localStorage.removeItem(LS); } catch { /* ignore */ }
  }, [cfg, run, rounds]);

  // sounds: last 3 s of every countdown phase, phase changes, end
  useEffect(() => {
    if (!st || run?.pausedAt) return;
    const m = { muted: settings.muted, vib: settings.vib !== false };
    if (st.done) { if (!last.current.end) { last.current.end = 1; signal('end', m); } return; }
    if (last.current.i !== st.i) { if (last.current.i != null) signal('phase', m); last.current.i = st.i; }
    const s = Math.ceil(st.left);
    if (isFinite(st.left) && !st.phase.up && s <= 3 && s > 0 && last.current.tick !== `${st.i}:${s}`) { last.current.tick = `${st.i}:${s}`; signal('tick', m); }
  }, [now]);

  const finish = () => {
    const res = { mode: cfg.mode, seconds: Math.max(0, Math.round(st ? st.total : 0)), rounds: cfg.mode === 'amrap' ? rounds : undefined, at: Date.now() };
    setRun(null);
    onDone && onDone(res);
    onClose();
  };
  const pause = () => setRun(r => ({ ...r, pausedAt: Date.now() }));
  const resume = () => setRun(r => ({ ...r, pausedTotal: (r.pausedTotal || 0) + (Date.now() - r.pausedAt), pausedAt: null }));

  const set = (k, v) => setCfg(c => ({ ...c, [k]: v }));

  if (!run) {
    return (
      <div className="overlay" style={{ zIndex: 45 }}>
        <div className="screen full">
          <div className="row" style={{ gap: 12 }}><BackButton label={t('back')} onClick={onClose} /><h1 className="wrap">{title || t('timer')}</h1></div>
          {!preset && (
            <div className="chips">{MODES.map(m => <button key={m} className={'chip' + (cfg.mode === m ? ' on' : '')} onClick={() => setCfg(PRESETS[m])}>{t(m)}</button>)}</div>
          )}
          <div className="card">
            <div style={{ fontWeight: 800, fontSize: 18 }}>{describe(cfg, t)}</div>
            {cfg.stations && cfg.stations.map((s, i) => <div key={i} className="lbl">{t('minute')} {i + 1}: {tx(s, lang)}</div>)}
            {(cfg.mode === 'emom' || cfg.mode === 'amrap') && <Stepper label={t('minutesL')} value={cfg.minutes} onChange={v => set('minutes', Math.max(1, v))} />}
            {(cfg.mode === 'tabata' || cfg.mode === 'intervals') && (
              <div className="grid3">
                <Stepper small label={t('work')} value={cfg.work} onChange={v => set('work', Math.max(5, v))} step={5} />
                <Stepper small label={t('restL')} value={cfg.rest} onChange={v => set('rest', v)} step={5} />
                <Stepper small label={t('rounds')} value={cfg.rounds} onChange={v => set('rounds', Math.max(1, v))} />
              </div>
            )}
            {cfg.mode === 'fortime' && <Stepper label={t('capMin')} value={Math.round(cfg.cap / 60)} onChange={v => set('cap', Math.max(1, v) * 60)} />}
          </div>
          <button className="btn big" onClick={() => { last.current = {}; setRounds(0); setRun({ startedAt: Date.now(), pausedTotal: 0 }); }}><Icon name="play" />{t('go')}</button>
        </div>
      </div>
    );
  }

  const p = st.phase;
  const countUp = p.up;
  const big = st.done ? t('timeUp') : p.kind === 'prep' ? fmtClock(st.left) : countUp ? fmtClock(st.total) : fmtClock(st.left);
  const frac = st.done ? 1 : countUp ? (isFinite(p.dur) ? st.inPhase / p.dur : (st.inPhase % 60) / 60) : st.left / p.dur;
  const color = p.kind === 'rest' ? '#6BB8FF' : p.kind === 'prep' ? 'var(--warn)' : 'var(--day)';
  const label = p.kind === 'prep' ? t('getReady')
    : cfg.mode === 'emom' ? `${t('minute')} ${p.round} / ${p.of}`
    : p.kind === 'rest' ? `${t('restL')} · ${t('round')} ${p.round} / ${p.of}`
    : p.of > 1 ? `${t('work')} · ${t('round')} ${p.round} / ${p.of}` : describe(cfg, t);

  return (
    <div className="overlay" style={{ zIndex: 45 }}>
      <div className="wtop">
        <button className="ib" aria-label={settings.muted ? t('muted') : t('sound')} onClick={() => setSettings({ muted: !settings.muted })} style={settings.muted ? { color: 'var(--warn)' } : null}><Icon name={settings.muted ? 'mute' : 'vol'} /></button>
        <div className="wtitle">{title || describe(cfg, t)}</div>
        {active && <div className="pill num"><Icon name="clock" size={16} style={{ color: 'var(--day)' }} />{fmtClock((now - active.startedAt) / 1000)}</div>}
      </div>
      <div className="screen full" style={{ gap: 18, paddingTop: 8 }}>
        <h1 style={{ textAlign: 'center', color }}>{label}</h1>
        {p.station && !st.done && <div className="wrap" style={{ textAlign: 'center', fontSize: 26, fontWeight: 900 }}>{tx(p.station, lang)}</div>}
        <Ring frac={frac} color={color} label={big}>
          <div className="big num" style={{ fontSize: st.done ? 44 : undefined }}>{big}</div>
        </Ring>
        {cfg.mode === 'amrap' && (
          <button className="btn dark big" onClick={() => setRounds(r => r + 1)}><span>{t('addRound')}</span><span className="sub num">{t('roundsDone')}: {rounds}</span></button>
        )}
        <div className="grid2">
          {st.done ? <span /> : run.pausedAt ? <button className="btn ghost" onClick={resume}>{t('resumeT')}</button> : <button className="btn ghost" onClick={pause}>{t('pause')}</button>}
          <button className="btn" onClick={finish}>{t('finish')}</button>
        </div>
        <button className="link" style={{ alignSelf: 'center' }} onClick={() => { setRun(null); }}>{t('close')} ✕</button>
      </div>
    </div>
  );
}
