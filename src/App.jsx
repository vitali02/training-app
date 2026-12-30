import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useStore, APP_VERSION } from './store.jsx';
import { Icon, Toast, UiCtx, useNow, runBack, DayTag, ErrorBoundary, useWakeLock } from './components.jsx';
import { login } from './lib/firebase.js';
import { fmtClock } from './lib/i18n.js';
import { dayVars } from './lib/color.js';
import { log, logScreen, installLog } from './lib/log.js';
import { signal, setLoud, scheduleRest, keepAudioAwake } from './lib/sound.js';
import Home, { homeDayId } from './screens/Home.jsx';
import { useStart } from './screens/Picker.jsx';
import Picker from './screens/Picker.jsx';
import Workout from './screens/Workout.jsx';
import Summary from './screens/Summary.jsx';
import History from './screens/History.jsx';
import Improvements from './screens/Improvements.jsx';
import Settings from './screens/Settings.jsx';
import Plan from './screens/Plan.jsx';
import ExerciseInfo from './screens/ExerciseInfo.jsx';
import TimerScreen from './screens/Timer.jsx';
import FeedbackSheet from './screens/FeedbackSheet.jsx';

function Login() {
  const { t } = useStore();
  const [err, setErr] = useState(null);
  return (
    <div className="screen full" style={{ justifyContent: 'center', alignItems: 'stretch', gap: 20 }}>
      <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width="120" height="120" style={{ alignSelf: 'center', borderRadius: 30 }} />
      <h1 style={{ textAlign: 'center' }}>{t('appName')}</h1>
      <p className="lbl" style={{ textAlign: 'center', fontSize: 15, margin: 0 }}>{t('loginSub')}</p>
      <button className="btn" onClick={() => login().catch(e => setErr(e.code || e.message))}>{t('login')}</button>
      {err && <p style={{ color: 'var(--danger)', textAlign: 'center', margin: 0 }}>{err}</p>}
    </div>
  );
}

// The screen stays on for the whole workout – sets, rest, also when it is minimized.
// A workout left open and untouched for 45 minutes (longer than any cardio block) lets the phone sleep again.
const IDLE_MS = 45 * 60e3;
function WorkoutAwake() {
  const { active } = useStore();
  const [awake, setAwake] = useState(true);
  const touched = useRef(Date.now());
  useEffect(() => {
    if (!active) return;
    const touch = () => { touched.current = Date.now(); setAwake(true); };
    const check = () => { if (Date.now() - touched.current > IDLE_MS) setAwake(false); };
    touch();
    document.addEventListener('pointerdown', touch, { passive: true });
    const id = setInterval(check, 30000);
    return () => { document.removeEventListener('pointerdown', touch); clearInterval(id); };
  }, [active?.id]);
  useWakeLock(!!active && awake);
  return null;
}

// Rest countdown sound + vibration, also when the workout screen is minimized or the phone's screen is off.
// The end signal fires exactly once per rest – also when another part of the app clears the rest first.
function RestWatcher() {
  const { active, settings } = useStore();
  useEffect(() => setLoud(settings.loud !== false), [settings.loud]);
  const r = active?.rest;
  const now = useNow(250, !!r);
  const endRef = useRef(null);
  useEffect(() => {
    if (!r) return;
    const { muted } = settings, vib = settings.vib !== false;
    let plan = null, ended = false;
    const line = () => { plan?.cancel(); plan = muted ? null : scheduleRest(r.endsAt); };
    const end = () => {
      if (ended || Date.now() < r.endsAt) return;
      ended = true;
      const played = plan?.played();
      log('rest-end', `${Math.round((Date.now() - r.endsAt) / 100) / 10}s late, sound ${muted ? 'muted' : played ? 'on time' : 'late'}, screen ${document.visibilityState}`);
      if (!played) plan?.cancel();
      const late = Date.now() - r.endsAt > 60000; // the phone froze the page and woke up much later: buzz only
      signal('end', { muted: muted || played || late, vib });
    };
    const onVis = () => {
      const hidden = document.visibilityState === 'hidden';
      keepAudioAwake(hidden && !muted);
      if (!hidden && Date.now() < r.endsAt) line(); // back on: line the sound up with the clock again
    };
    if (Date.now() < r.endsAt) { line(); log('rest', `${Math.round((r.endsAt - Date.now()) / 1000)} s`); }
    endRef.current = end;
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      keepAudioAwake(false);
      end(); // finished → make sure it was heard
      if (!ended) plan?.cancel(); // skipped or changed → silent
      endRef.current = null;
    };
  }, [r?.startedAt, r?.endsAt, settings.muted, settings.loud, settings.vib]);
  useEffect(() => { endRef.current?.(); }, [now]);
  return null;
}

function Fab({ onStart, onResume, color }) {
  const { active, t, deleteSession, saveSession, showToast } = useStore();
  const now = useNow(500, !!active);
  const [holdStart, setHoldStart] = useState(null);
  const holdNow = useNow(50, holdStart != null);
  const timer = useRef(null);
  const fired = useRef(false);
  if (!active) {
    return <button className="fab" style={dayVars(color)} aria-label={t('start')} onClick={onStart}><Icon name="play" size={30} /><span className="s">{t('workoutLabel')}</span></button>;
  }
  const cancelHold = () => { clearTimeout(timer.current); setHoldStart(null); };
  const down = (e) => {
    e.preventDefault();
    fired.current = false;
    setHoldStart(Date.now());
    timer.current = setTimeout(() => {
      fired.current = true;
      setHoldStart(null);
      const backup = active;
      deleteSession(active.id);
      try { navigator.vibrate?.([80, 60, 160]); } catch { /* ignore */ }
      showToast(t('cancelled'), { label: t('undo'), fn: () => saveSession(backup) });
    }, 3000);
  };
  const up = () => {
    const held = holdStart != null ? Date.now() - holdStart : 0;
    cancelHold();
    if (!fired.current && held < 600) onResume();
  };
  const holding = holdStart != null && holdNow - holdStart > 250;
  const r = active.rest;
  const restLeft = r ? (r.endsAt - now) / 1000 : null;
  const frac = holding ? Math.min(1, (holdNow - holdStart) / 3000) : r && restLeft > 0 ? restLeft / r.total : 1;
  const c = 2 * Math.PI * 35;
  return (
    <button className="fab live" aria-label={`${t('resume')} · ${t('fabHoldCancel')}`} onPointerDown={down} onPointerUp={up} onPointerLeave={cancelHold} onPointerCancel={cancelHold}
      onContextMenu={e => e.preventDefault()} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onResume(); }}
      style={{ ...dayVars(color), touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', ...(holding ? { color: 'var(--danger)' } : null) }}>
      <svg className="ring" viewBox="0 0 78 78"><circle cx="39" cy="39" r="35" fill="none" stroke="var(--s2)" strokeWidth="8" /><circle cx="39" cy="39" r="35" fill="none" stroke={holding ? 'var(--danger)' : 'var(--day)'} strokeWidth="8" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 39 39)" /></svg>
      <span className="t num">{holding ? Math.ceil(3 - (holdNow - holdStart) / 1000) : r && restLeft > 0 ? fmtClock(restLeft) : fmtClock((now - active.startedAt) / 1000)}</span>
      <span className="s">{holding ? t('cancelling') : active.dayId}</span>
    </button>
  );
}

export default function App() {
  const store = useStore();
  const { user, t, active, feedback, toast, setToast, online, program, loaded } = store;
  const [tab, setTab] = useState('home');
  const [ov, setOv] = useState({}); // overlays: picker, workout, summary, info, timer, feedback

  const open = useCallback((name, payload = true) => setOv(o => ({ ...o, [name]: payload })), []);
  const close = useCallback((name) => setOv(o => { const n = { ...o }; delete n[name]; return n; }), []);
  const ui = useMemo(() => ({ open, close, setTab }), [open, close]);
  const start = useStart();
  // the center plate wears the color of the workout it starts (or the one that is running)
  const fabDay = program && program.days.find(d => d.id === (active ? active.dayId : homeDayId(program, store.sessions, store.picked)));
  const startHome = () => {
    const id = homeDayId(program, store.sessions, store.picked);
    if (!id) { open('picker'); return; }
    if (start(id, { equip: store.picked?.equip ?? null, deload: store.picked?.deload ?? undefined })) { store.setPicked(null); setTab('home'); open('workout'); }
  };

  // Phone back button / gesture: close the top sheet or screen, then go back to Home, then leave the app.
  const tabRef = useRef(tab);
  tabRef.current = tab;
  useEffect(() => {
    const arm = () => { try { history.pushState({ guard: Date.now() }, ''); } catch { /* ignore */ } };
    arm();
    const onPop = () => {
      if (runBack()) return arm();
      if (tabRef.current !== 'home') { setTab('home'); return arm(); }
      history.back(); // nothing left to close: leave the app
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // action log: which screen is on top
  const topScreen = ['feedback', 'info', 'timer', 'summary', 'picker', 'workout'].find(k => ov[k]) || tab;
  useEffect(() => { installLog(APP_VERSION); logScreen(topScreen); }, [topScreen]);

  // Workout finished → summary; cancelled → close
  useEffect(() => {
    if (!active && ov.workout) close('workout');
  }, [active, ov.workout, close]);

  if (user === undefined) return <div className="app" />;
  if (!user) return <div className="app"><Login /></div>;
  if (!program || !loaded) return <div className="app"><div className="screen" style={{ justifyContent: 'center', alignItems: 'center' }}><span className="lbl">…</span></div></div>;

  const openCount = feedback.filter(f => (f.status || 'open') === 'open').length;
  const tabs = [
    ['home', 'home', t('home')], ['history', 'history', t('history')], null,
    ['plan', 'list', t('plan')], ['improve', 'bulb', t('navImprove')]
  ];

  return (
    <UiCtx.Provider value={ui}>
      <div className="app">
        <RestWatcher />
        <WorkoutAwake />
        {!online && <div className="offline">{t('offline')}</div>}
        <ErrorBoundary key={tab} version={APP_VERSION}>
          {tab === 'home' && <Home />}
          {tab === 'history' && <History />}
          {tab === 'improve' && <Improvements />}
          {tab === 'settings' && <Settings />}
          {tab === 'plan' && <Plan />}
        </ErrorBoundary>

        {active && !ov.workout && tab !== 'home' && <MiniBar onOpen={() => open('workout')} />}

        <nav className="nav">
          {tabs.map((x, i) => x ? (
            <button key={x[0]} className={'tab' + (tab === x[0] ? ' on' : '')} onClick={() => setTab(x[0])} aria-current={tab === x[0] ? 'page' : undefined}>
              <Icon name={x[1]} size={22} />{x[2]}
              {x[0] === 'improve' && openCount > 0 && <span className="badge">{openCount}</span>}
            </button>
          )   : <Fab key="fab" color={(active?.day || fabDay)?.color} onStart={startHome} onResume={() => open('workout')} />)}
        </nav>

        <ErrorBoundary overlay version={APP_VERSION} onReset={() => ['info', 'summary', 'timer', 'feedback', 'picker', 'workout'].forEach(k => ov[k] && close(k))}>
        {ov.picker && <Picker onClose={() => close('picker')} onStarted={() => { close('picker'); open('workout'); }} switching={ov.picker === 'switch'} />}
        {ov.workout && active && <Workout onMinimize={() => close('workout')} onFinish={(id) => { close('workout'); open('summary', id); }} />}
        {ov.summary && <Summary sessionId={ov.summary} onClose={() => close('summary')} />}
        {ov.info && <ExerciseInfo {...ov.info} onClose={() => close('info')} />}
        {ov.timer && <TimerScreen {...ov.timer} onClose={() => close('timer')} />}
        {ov.feedback && <FeedbackSheet ctx={ov.feedback} onClose={() => close('feedback')} />}
        </ErrorBoundary>
        <Toast toast={toast} low={!!ov.workout} onDone={() => setToast(null)} />
      </div>
    </UiCtx.Provider>
  );
}

function MiniBar({ onOpen }) {
  const { active, t, program } = useStore();
  const now = useNow(500);
  const day = program.days.find(d => d.id === active.dayId);
  const r = active.rest;
  const left = r ? (r.endsAt - now) / 1000 : null;
  return (
    <button className="minibar" style={dayVars(day?.color)} onClick={onOpen}>
      {day ? <DayTag day={day} size={36} /> : null}
      <span className="grow" style={{ textAlign: 'start' }}>
        <span className="disp" style={{ display: 'block', fontWeight: 800, fontSize: 21, lineHeight: 1.1 }}>{t('resume')}</span>
        <span className="lbl num">{fmtClock((now - active.startedAt) / 1000)}{r && left > 0 ? ` · ${t('rest')} ${fmtClock(left)}` : ''}</span>
      </span>
      <Icon name="next" className="flip" />
    </button>
  );
}
