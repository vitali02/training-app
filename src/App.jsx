import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useStore } from './store.jsx';
import { Icon, Toast, UiCtx, useNow, runBack } from './components.jsx';
import { login } from './lib/firebase.js';
import { fmtClock } from './lib/i18n.js';
import { signal } from './lib/sound.js';
import Home from './screens/Home.jsx';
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
      <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width="88" height="88" style={{ alignSelf: 'center', borderRadius: 22 }} />
      <h1 style={{ textAlign: 'center' }}>{t('appName')}</h1>
      <p className="lbl" style={{ textAlign: 'center', fontSize: 15, margin: 0 }}>{t('loginSub')}</p>
      <button className="btn" onClick={() => login().catch(e => setErr(e.code || e.message))}>{t('login')}</button>
      {err && <p style={{ color: 'var(--danger)', textAlign: 'center', margin: 0 }}>{err}</p>}
    </div>
  );
}

// Rest-end beeps also when the workout screen is minimized
function RestWatcher() {
  const { active, settings } = useStore();
  const now = useNow(250, !!active?.rest);
  const fired = useRef({});
  useEffect(() => {
    const r = active?.rest;
    if (!r) return;
    const left = Math.ceil((r.endsAt - now) / 1000);
    const key = r.startedAt;
    const f = fired.current[key] || (fired.current[key] = {});
    if (left <= 3 && left > 0 && !f[left]) { f[left] = 1; signal('tick', { muted: settings.muted }); }
    if (left <= 0 && !f.end) { f.end = 1; signal('end', { muted: settings.muted, vib: settings.vib !== false }); }
  }, [now, active, settings]);
  return null;
}

function Fab({ onStart, onResume }) {
  const { active, t } = useStore();
  const now = useNow(500, !!active);
  if (!active) {
    return <button className="fab" aria-label={t('pickTitle')} onClick={onStart}><Icon name="play" size={26} /><span className="s">{t('workoutLabel')}</span></button>;
  }
  const r = active.rest;
  const restLeft = r ? (r.endsAt - now) / 1000 : null;
  const frac = r && restLeft > 0 ? restLeft / r.total : 1;
  const c = 2 * Math.PI * 34;
  return (
    <button className="fab live" aria-label={t('resume')} onClick={onResume}>
      <svg className="ring" viewBox="0 0 74 74"><circle cx="37" cy="37" r="34" fill="none" stroke="var(--ac)" strokeWidth="4" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 37 37)" strokeLinecap="round" /></svg>
      <span className="t num">{r && restLeft > 0 ? fmtClock(restLeft) : fmtClock((now - active.startedAt) / 1000)}</span>
      <span className="s">{active.dayId}</span>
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
        {!online && <div className="offline">{t('offline')}</div>}
        {tab === 'home' && <Home />}
        {tab === 'history' && <History />}
        {tab === 'improve' && <Improvements />}
        {tab === 'settings' && <Settings />}
        {tab === 'plan' && <Plan />}

        {active && !ov.workout && tab !== 'home' && <MiniBar onOpen={() => open('workout')} />}

        <nav className="nav">
          {tabs.map((x, i) => x ? (
            <button key={x[0]} className={'tab' + (tab === x[0] ? ' on' : '')} onClick={() => setTab(x[0])} aria-current={tab === x[0] ? 'page' : undefined}>
              <Icon name={x[1]} size={22} />{x[2]}
              {x[0] === 'improve' && openCount > 0 && <span className="badge">{openCount}</span>}
            </button>
          ) : <Fab key="fab" onStart={() => open('picker')} onResume={() => open('workout')} />)}
        </nav>

        {ov.picker && <Picker onClose={() => close('picker')} onStarted={() => { close('picker'); open('workout'); }} switching={ov.picker === 'switch'} />}
        {ov.workout && active && <Workout onMinimize={() => close('workout')} onFinish={(id) => { close('workout'); open('summary', id); }} />}
        {ov.summary && <Summary sessionId={ov.summary} onClose={() => close('summary')} />}
        {ov.info && <ExerciseInfo {...ov.info} onClose={() => close('info')} />}
        {ov.timer && <TimerScreen {...ov.timer} onClose={() => close('timer')} />}
        {ov.feedback && <FeedbackSheet ctx={ov.feedback} onClose={() => close('feedback')} />}
        <Toast toast={toast} onDone={() => setToast(null)} />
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
    <button className="minibar" onClick={onOpen}>
      <span className="daytag" style={{ background: day?.color, width: 36, height: 36, minWidth: 36, fontSize: 16 }}>{active.dayId}</span>
      <span className="grow" style={{ textAlign: 'start' }}>
        <span style={{ display: 'block', fontWeight: 800 }}>{t('resume')}</span>
        <span className="lbl num">{fmtClock((now - active.startedAt) / 1000)}{r && left > 0 ? ` · ${t('rest')} ${fmtClock(left)}` : ''}</span>
      </span>
      <Icon name="next" className="flip" />
    </button>
  );
}
