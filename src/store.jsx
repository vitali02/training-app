import { allItems } from './lib/seed.js';
import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { onUser, userDoc, userCol, setDoc, getDoc, deleteDoc, onSnapshot, writeBatch, db } from './lib/firebase.js';
import { seedProgram, sheetSessions, mergeSeedFields } from './lib/seed.js';
import { normalizeProgram, activeProgramOf } from './lib/programs.js';
import { PLAN_VERSION } from './data/plan.js';
import { makeT } from './lib/i18n.js';
import { deloadWeekState, deloadSuggestion } from './lib/deload.js';
import { autoFixes, tidyFeedback } from './lib/feedback.js';
import { trackRest } from './lib/timing.js';
import { repairSession } from './data/repairs.js';
import { sessionScore } from './lib/motivation.js';
import { sessionDay } from './lib/session.js';

export const APP_VERSION = '0.21.1';
// Local demo mode for development screenshots only (never in the production build)
const DEMO = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
const Ctx = createContext(null);

const LS_SETTINGS = 'ta-settings';
const defaultSettings = { lang: 'en', muted: false, vib: true, sheetId: null, sheetUrl: null };
const localSettings = () => { try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem(LS_SETTINGS) || '{}') }; } catch { return defaultSettings; } };

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [program, setProgram] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [settings, setSettingsState] = useState(localSettings);
  const [loaded, setLoaded] = useState(false);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [toast, setToast] = useState(null);
  const [picked, setPickedState] = useState(() => { try { return JSON.parse(localStorage.getItem('ta-picked') || 'null'); } catch { return null; } });
  const setPicked = useCallback((p) => { setPickedState(p); try { p ? localStorage.setItem('ta-picked', JSON.stringify(p)) : localStorage.removeItem('ta-picked'); } catch { /* ignore */ } }, []);
  const fbRef = useRef(feedback);
  fbRef.current = feedback;
  const getFeedback = useCallback(() => fbRef.current, []);
  const setRef = useRef(settings);
  setRef.current = settings;
  const getSettings = useCallback(() => setRef.current, []);

  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    if (DEMO) {
      setUser({ uid: 'demo', displayName: 'Vitali Demo', email: 'demo@example.com' });
      const demoExtra = new URLSearchParams(location.search).has('skills') ? [1, 2].map(i => ({
        id: 'demo-e' + i, dayId: 'E', status: 'done', source: 'app', startedAt: Date.now() - i * 864e5 * 3,
        log: { shoulder_taps: { sets: [20, 20, 20].map(reps => ({ reps, done: true })) }, kickups: { sets: [3, 7, 4].map(sec => ({ sec, done: true })) } }
      })) : [];
      // ?stats=1 – ten weeks of made-up workouts to look at the charts (demo only)
      if (new URLSearchParams(location.search).has('stats')) {
        const prog = seedProgram(), DAYMS = 864e5;
        let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
        for (let w = 10; w >= 0; w--) for (const [k, d] of [[0, 'A'], [1, 'B'], [3, 'D'], [5, 'E']]) {
          const at = Date.now() - (w * 7 + 6 - k) * DAYMS - 7 * 36e5;
          if (at > Date.now() || rnd() < 0.15) continue;
          const day = prog.days.find(x => x.id === d), log = {};
          for (const it of allItems(day)) {
            const n = it.sets || 1, g = (10 - w) / 10;
            if (it.kind === 'weighted') log[it.id] = { sets: Array.from({ length: n }, () => ({ w: Math.round((20 + it.lo * 3 + g * 12) / 2.5) * 2.5, reps: it.hi - (rnd() < 0.3 ? 1 : 0), done: true })) };
            else if (it.kind === 'reps') log[it.id] = { sets: Array.from({ length: n }, () => ({ reps: it.lo + Math.round(g * 2), done: true })) };
            else if (it.kind === 'time') log[it.id] = { sets: Array.from({ length: n }, () => ({ sec: (it.best ? 2 + Math.round(g * 9 + rnd() * 3) : it.lo + Math.round(g * 10)), done: true })) };
          }
          demoExtra.push({ id: 'demo-s' + w + d, dayId: d, status: 'done', source: 'app', startedAt: at, durationSec: 3000 + Math.round(rnd() * 1500), score: 60 + Math.round(rnd() * 35), log });
        }
      }
      if (new URLSearchParams(location.search).has('wrist')) setSettingsState(x => ({ ...x, wrist: { until: Date.now() + 14 * 864e5 } }));
      setProgram(seedProgram()); setSessions([...sheetSessions(), ...demoExtra]); setLoaded(true);
      const lang = new URLSearchParams(location.search).get('lang'); if (lang) setSettingsState(p => ({ ...p, lang }));
      return;
    }
    return onUser(u => { setUser(u || null); if (!u) setLoaded(false); });
  }, []);

  // Language / direction
  useEffect(() => {
    const he = settings.lang === 'he';
    document.documentElement.lang = he ? 'he' : 'en';
    document.documentElement.dir = he ? 'rtl' : 'ltr';
    try { localStorage.setItem(LS_SETTINGS, JSON.stringify(settings)); } catch { /* ignore */ }
  }, [settings]);

  useEffect(() => {
    if (!user || DEMO) return;
    const u = user.uid;
    const unsubs = [];
    let cancelled = false;
    (async () => {
      // First login: seed program, sheet history and settings
      try {
        const s = await getDoc(userDoc(u, 'meta', 'settings'));
        if (!s.exists()) {
          const b = writeBatch(db);
          b.set(userDoc(u, 'meta', 'program'), seedProgram());
          for (const ses of sheetSessions()) b.set(userDoc(u, 'sessions', ses.id), ses);
          b.set(userDoc(u, 'meta', 'settings'), { ...localSettings(), seededAt: Date.now() });
          await b.commit();
        }
      } catch (e) { console.warn('seed', e); }
      if (cancelled) return;
      unsubs.push(onSnapshot(userDoc(u, 'meta', 'program'), d => {
        const p = d.data();
        if (!p || (p.version < PLAN_VERSION && !p.edited)) {
          const fresh = seedProgram();
          setProgram(fresh);
          setDoc(userDoc(u, 'meta', 'program'), fresh).catch(() => {});
        } else if (p.version < PLAN_VERSION) {
          // edited program: keep the edits, only add new fields (equipment reminders) by exercise id
          const merged = normalizeProgram(mergeSeedFields(p));
          setProgram(merged);
          setDoc(userDoc(u, 'meta', 'program'), merged).catch(() => {});
        } else setProgram(normalizeProgram(p));
      }));
      unsubs.push(onSnapshot(userDoc(u, 'meta', 'settings'), d => {
        if (d.exists()) setSettingsState(prev => ({ ...prev, ...d.data() }));
      }));
      unsubs.push(onSnapshot(userCol(u, 'sessions'), snap => {
        setSessions(snap.docs.map(d => d.data()));
        setLoaded(true);
      }, () => setLoaded(true)));
      unsubs.push(onSnapshot(userCol(u, 'feedback'), snap => {
        setFeedback(snap.docs.map(d => d.data()).sort((a, b) => b.createdAt - a.createdAt));
      }));
    })();
    return () => { cancelled = true; unsubs.forEach(f => f()); };
  }, [user]);

  const setSettings = useCallback((patch) => {
    setSettingsState(prev => ({ ...prev, ...patch }));
    setRef.current = { ...setRef.current, ...patch };
    if (user && !DEMO) setDoc(userDoc(user.uid, 'meta', 'settings'), patch, { merge: true }).catch(() => {});
  }, [user]);

  const sesRef = useRef(sessions);
  sesRef.current = sessions;
  const getSessions = useCallback(() => sesRef.current, []);
  const saveSession = useCallback((s0) => {
    const s = trackRest(sesRef.current.find(x => x.id === s0.id), s0); // how long the rest really was
    setSessions(prev => { const i = prev.findIndex(x => x.id === s.id); const n = [...prev]; if (i >= 0) n[i] = s; else n.push(s); return n; });
    if (user && !DEMO) setDoc(userDoc(user.uid, 'sessions', s.id), s).catch(e => console.warn('save session', e));
  }, [user]);

  // one-time corrections he asked for, with the score worked out again
  useEffect(() => {
    if (!loaded || !user || !program) return;
    for (const s0 of sessions) {
      const s = repairSession(s0);
      if (s) saveSession({ ...s, score: sessionScore(s, sessionDay(s, program), sessions).score });
    }
  }, [loaded, user, program, sessions]);

  const saveProgram = useCallback((p) => {
    const next = normalizeProgram({ ...p, edited: true, editedAt: Date.now() });
    setProgram(next);
    if (user && !DEMO) setDoc(userDoc(user.uid, 'meta', 'program'), next).catch(e => console.warn('save program', e));
  }, [user]);

  const resetProgram = useCallback(() => {
    const fresh = seedProgram();
    setProgram(fresh);
    if (user && !DEMO) setDoc(userDoc(user.uid, 'meta', 'program'), fresh).catch(() => {});
  }, [user]);

  const deleteSession = useCallback((id) => {
    setSessions(prev => prev.filter(x => x.id !== id));
    if (user && !DEMO) deleteDoc(userDoc(user.uid, 'sessions', id)).catch(() => {});
  }, [user]);

  const addFeedback = useCallback((f) => {
    const item = { id: uid(), createdAt: Date.now(), status: 'open', synced: false, version: APP_VERSION, ...f };
    setFeedback(prev => [item, ...prev]);
    fbRef.current = [item, ...fbRef.current];
    if (user && !DEMO) setDoc(userDoc(user.uid, 'feedback', item.id), item).catch(() => {});
    return item;
  }, [user]);

  const updateFeedback = useCallback((id, patch) => {
    setFeedback(prev => prev.map(f => (f.id === id ? { ...f, ...patch } : f)));
    if (user && !DEMO) setDoc(userDoc(user.uid, 'feedback', id), patch, { merge: true }).catch(() => {});
  }, [user]);

  // notes this version fixed get marked, and fixed notes leave the box after a day (the Sheet keeps them)
  const [minute, setMinute] = useState(0);
  useEffect(() => { const id = setInterval(() => setMinute(m => m + 1), 60000); return () => clearInterval(id); }, []);
  const tidy = useMemo(() => tidyFeedback(feedback, { sheet: !!settings.sheetId }), [feedback, settings.sheetId, minute]);
  useEffect(() => {
    if (!loaded || !user) return;
    for (const x of autoFixes(feedback)) updateFeedback(x.id, { ...x.patch, fixedAt: Date.now() });
    for (const id of tidy.stamp) updateFeedback(id, { fixedAt: Date.now() });
    if (tidy.remove.length) {
      setFeedback(prev => prev.filter(f => !tidy.remove.includes(f.id)));
      if (!DEMO) for (const id of tidy.remove) deleteDoc(userDoc(user.uid, 'feedback', id)).catch(() => {});
    }
  }, [feedback, tidy, loaded, user]);
  const shownFeedback = useMemo(() => (tidy.hide.size ? feedback.filter(f => !tidy.hide.has(f.id)) : feedback), [feedback, tidy]);

  const importData = useCallback(async (data) => {
    if (!user) return 0;
    let n = 0;
    const b = writeBatch(db);
    for (const s of data.sessions || []) { b.set(userDoc(user.uid, 'sessions', s.id), s); n++; }
    for (const f of data.feedback || []) { b.set(userDoc(user.uid, 'feedback', f.id), f); n++; }
    if (data.program) { b.set(userDoc(user.uid, 'meta', 'program'), data.program); n++; }
    await b.commit();
    return n;
  }, [user]);

  const showToast = useCallback((text, action) => {
    setToast({ text, action, id: uid() });
  }, []);

  const t = useMemo(() => makeT(settings.lang), [settings.lang]);
  const active = sessions.find(s => s.status === 'active') || null;
  const deloadWeek = useMemo(() => (program ? deloadWeekState(settings, program, sessions) : null), [settings, program, sessions]);
  const deloadSuggest = useMemo(() => (program ? deloadSuggestion(settings, program, sessions) : null), [settings, program, sessions]);
  const startDeloadWeek = useCallback((programId) => setSettings({ deloadWeek: { programId, startedAt: Date.now() }, deloadSnoozeUntil: 0 }), [setSettings]);
  const endDeloadWeek = useCallback(() => setSettings({ deloadWeek: null }), [setSettings]);

  const value = {
    user, program, sessions, feedback: shownFeedback, settings, loaded, online, t, lang: settings.lang, active, toast, picked, setPicked, deloadWeek, deloadSuggest, startDeloadWeek, endDeloadWeek,
    setSettings, saveSession, deleteSession, saveProgram, resetProgram, addFeedback, updateFeedback, getFeedback, getSettings, getSessions, importData, showToast, setToast
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

export { nextDayId, queueOrder, lastDone } from './lib/programs.js';
