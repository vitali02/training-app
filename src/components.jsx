import { Component, useEffect, useRef, useState, createContext, useContext } from 'react';
import { plate } from './lib/color.js';
import { log } from './lib/log.js';

export function useNow(ms = 250, on = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms, on]);
  return now;
}

const paths = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  history: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>,
  play: <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />,
  down: <path d="M6 9l6 6 6-6" />,
  dots: <><circle cx="5" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="19" cy="12" r="1.6" fill="currentColor" /></>,
  note: <><path d="M4 5h16v11H9l-5 4z" /><path d="M12 8v5M9.5 10.5h5" /></>,
  clock: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></>,
  next: <path d="M9 6l6 6-6 6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  mute: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M17 9l5 6M22 9l-5 6" /></>,
  vol: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  swap: <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  check: <path d="M5 12l5 5 9-10" />,
  timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4M10 2h4M18.5 5.5l1.5-1.5" /></>,
  tree: <path d="M12 3l6 8h-4l5 7H5l5-7H6zM12 18v3" />,
  video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3z" /></>,
  undo: <path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  up: <path d="M12 19V5M5 12l7-7 7 7" />,
  arrowDown: <path d="M12 5v14M5 12l7 7 7-7" />,
  equal: <path d="M5 9h14M5 15h14" />,
  barbell: <path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8" />,
  legs: <path d="M9 3l1 7-3 5 2 6M15 3l-1 7 3 5-2 6" />,
  pulse: <path d="M3 12h4l2-4 3 8 2-4h7" />,
  pullbar: <path d="M3 4h18M7 4v5l5 3 5-3V4M12 12v8M9 20h6" />,
  handstand: <><circle cx="12" cy="17" r="2" /><path d="M12 15V6M8 21l4-4 4 4M9 3l3 3 3-3" /></>,
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 20h8" />,
  trend: <path d="M3 17l6-6 4 4 7-7M15 8h5v5" />
};

export function Icon({ name, size = 20, stroke = 2.2, className, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={style}>
      {paths[name]}
    </svg>
  );
}

// ---- Back navigation (phone back button / gesture + on-screen back buttons) ----
// Screens and sheets register what "back" should do while they are open; the newest one wins.
const backStack = [];
export function useBack(fn, active = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    const h = { ref };
    backStack.push(h);
    return () => { const i = backStack.indexOf(h); if (i >= 0) backStack.splice(i, 1); };
  }, [active]);
}
export function runBack() {
  const h = backStack[backStack.length - 1];
  if (!h) return false;
  h.ref.current();
  return true;
}

// "12 חזרות", "1 × 5 לכל צד": the words follow the UI, the numbers keep their left-to-right order
const NUMS = /([+\-−]?\d[\d.,:]*(?:\s*[×x–-]\s*\d[\d.,:]*)*)/;
export function Rx({ text }) {
  if (!text) return null;
  if (!/[\u0590-\u05FF]/.test(text)) return <bdi dir="ltr">{text}</bdi>;
  return <bdi dir="rtl">{String(text).split(NUMS).map((p, i) => (i % 2 ? <bdi key={i} dir="ltr">{p}</bdi> : p))}</bdi>;
}

// The phone's status bar takes the color of the screen under it (newest open screen wins)
const themeStack = [];
const applyTheme = () => {
  const top = themeStack[themeStack.length - 1];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', top?.color || '#000000');
};
export function useThemeColor(color) {
  const h = useRef({});
  h.current.color = color ? plate(color) : '#000000';
  useEffect(() => {
    const me = h.current;
    themeStack.push(me); applyTheme();
    return () => { const i = themeStack.indexOf(me); if (i >= 0) themeStack.splice(i, 1); applyTheme(); };
  }, []);
  useEffect(applyTheme, [color]);
}

export function BackButton({ onClick, label }) {
  return <button className="ib" aria-label={label} onClick={onClick}><Icon name="back" className="flip" /></button>;
}

export function Sheet({ onClose, children, label }) {
  useBack(onClose);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={label} onClick={e => e.stopPropagation()}>
        <div className="grab" />
        {children}
      </div>
    </div>
  );
}

// Big number with − / + below; tap the number to type
export function Stepper({ label, value, onChange, step = 1, min = 0, decimals = false, small = false }) {
  const [text, setText] = useState(null);
  const fmt = (v) => (v == null ? '—' : String(Math.round(v * 100) / 100));
  const commit = () => {
    if (text != null) {
      const n = parseFloat(text.replace(',', '.'));
      if (!Number.isNaN(n)) onChange(Math.max(min, n));
    }
    setText(null);
  };
  // value kept in a ref so a held button keeps counting from the latest value
  const valRef = useRef(value);
  valRef.current = value;
  const bump = (d) => {
    const next = Math.max(min, Math.round(((valRef.current ?? 0) + d) * 100) / 100);
    valRef.current = next;
    onChange(next);
  };
  const hold = useRef(null);
  const stopHold = () => { if (hold.current) { clearTimeout(hold.current.t); clearInterval(hold.current.i); hold.current = null; } };
  useEffect(() => stopHold, []);
  // tap = one step; hold = repeats, faster after a second
  const press = (d) => (e) => {
    e.preventDefault();
    stopHold();
    bump(d);
    const h = { n: 0 };
    h.t = setTimeout(() => {
      h.i = setInterval(() => {
        h.n++;
        bump(d);
        if (h.n === 8) { clearInterval(h.i); h.i = setInterval(() => bump(d), 50); }
      }, 110);
    }, 380);
    hold.current = h;
  };
  const pmProps = (d) => ({
    onPointerDown: press(d), onPointerUp: stopHold, onPointerLeave: stopHold, onPointerCancel: stopHold,
    onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bump(d); } }
  });
  const shown = text ?? fmt(value);
  const len = shown.replace('.', '').length + (shown.includes('.') ? 0.5 : 0); // long numbers get a smaller size
  return (
    <div className={'stepper' + (small ? ' small' : '')}>
      <span className="lbl">{label}</span>
      <input className={'val' + (len >= 4 ? ' w5' : len >= 3.5 ? ' w4' : '') + (shown === '—' ? ' nil' : '')} inputMode={decimals ? 'decimal' : 'numeric'} aria-label={label}
        value={shown} onFocus={e => { setText(value == null ? '' : fmt(value)); setTimeout(() => e.target.select(), 0); }}
        onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => e.key === 'Enter' && e.target.blur()} />
      <div className="pm">
        <button aria-label="−" {...pmProps(-step)} style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>−</button>
        <button aria-label="+" {...pmProps(step)} style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>+</button>
      </div>
    </div>
  );
}

// The rest / timer clock: a bumper plate that empties as time passes, with the time in its hub
export function PlateRing({ frac, color = 'var(--day)', children, label }) {
  const S = 316, R = 129, W = 54; // band from r=102 to r=156
  const c = 2 * Math.PI * R;
  const f = Math.max(0, Math.min(1, frac));
  return (
    <div className="platewrap">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={label}>
        <g transform={`translate(${S / 2} ${S / 2}) rotate(-90)`} fill="none">
          <circle r={R} stroke="var(--s1)" strokeWidth={W} />
          <circle r={R} stroke={color} strokeWidth={W} strokeDasharray={`${c * f} ${c}`} style={{ transition: 'stroke-dasharray .25s linear' }} />
          <circle r={R + 17} stroke="rgb(0 0 0 / .3)" strokeWidth="2" />
          <circle r={R - 15} stroke="rgb(0 0 0 / .3)" strokeWidth="2" />
        </g>
      </svg>
      <div className="platecenter">{children}</div>
    </div>
  );
}

// The big plate on Home. Printed like a real one, but with the workout's minutes instead of kilos. It rolls when you swipe.
export function BigPlate({ value, unit, dx = 0, turn = 0, rtl }) {
  const L = rtl ? unit : value, R = rtl ? value : unit;
  const size = (s) => (/^\d+$/.test(String(s)) ? (String(s).length > 2 ? 34 : 44) : 28);
  return (
    <svg className={'bigplate' + (dx ? ' drag' : '')} viewBox="0 0 200 200" aria-hidden="true" style={{ transform: `rotate(${turn * 360 + dx * 0.9}deg)` }}>
      <mask id="hub"><rect width="200" height="200" fill="#fff" /><circle cx="100" cy="100" r="15" fill="#000" /></mask>
      <g mask="url(#hub)">
        <circle cx="100" cy="100" r="99" fill="#000" />
        <circle cx="100" cy="100" r="90" fill="none" stroke="var(--day)" strokeWidth="2.5" />
        <circle cx="100" cy="100" r="34" fill="none" stroke="var(--day)" strokeWidth="2.5" />
        <circle cx="100" cy="100" r="23" fill="var(--day)" opacity=".28" />
        <g fill="var(--day)" textAnchor="middle">
          <text x="38" y="102" dominantBaseline="central" fontSize={size(L)}>{L}</text>
          <text x="162" y="102" dominantBaseline="central" fontSize={size(R)}>{R}</text>
        </g>
      </g>
    </svg>
  );
}

export function Toast({ toast, onDone, low }) {
  const timer = useRef();
  useEffect(() => {
    if (!toast) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(onDone, toast.action ? 5000 : 2500);
    return () => clearTimeout(timer.current);
  }, [toast, onDone]);
  if (!toast) return null;
  return (
    <div className={'toast' + (low ? ' low' : '')} role="status">
      <span className="grow">{toast.text}</span>
      {toast.action && <button onClick={() => { toast.action.fn(); onDone(); }}>{toast.action.label}</button>}
    </div>
  );
}

// UI navigation context (overlays)
export const UiCtx = createContext(null);
export const useUi = () => useContext(UiCtx);

// Horizontal swipe. onNext / onPrev follow the reading direction (RTL: swiping right = next).
// Returns props to spread on the element and the current drag offset for a follow-the-finger effect.
export function useSwipe({ onNext, onPrev, onUp, onDown, threshold = 60 }) {
  const st = useRef(null);
  const [dx, setDx] = useState(0);
  const end = () => {
    const rtl = document.documentElement.dir === 'rtl';
    const s = st.current; st.current = null;
    if (s && s.h === false && Math.abs(s.dy) > 90) { (s.dy < 0 ? onUp : onDown)?.(); }
    if (!s || !s.h) { setDx(0); return; }
    const d = s.dx;
    setDx(0);
    if (Math.abs(d) < threshold) return;
    const forward = rtl ? d > 0 : d < 0;
    (forward ? onNext : onPrev)?.();
  };
  return {
    dx,
    props: {
      onTouchStart: (e) => { const t0 = e.touches[0]; st.current = { x: t0.clientX, y: t0.clientY, dx: 0, dy: 0, h: null }; },
      onTouchMove: (e) => {
        const s = st.current; if (!s) return;
        const t0 = e.touches[0]; const ddx = t0.clientX - s.x; const ddy = t0.clientY - s.y;
        if (s.h == null && (Math.abs(ddx) > 10 || Math.abs(ddy) > 10)) s.h = Math.abs(ddx) > Math.abs(ddy) * 1.3;
        if (s.h) { s.dx = ddx; setDx(ddx); } else if (s.h === false) s.dy = ddy;
      },
      onTouchEnd: end, onTouchCancel: end
    }
  };
}

// Body map (front + back): the exercise's main muscles in the day color, helpers dimmer
const BODY = {
  front: [
    ['base', 'e', 50, 14, 9, 11], ['base', 'p', 'M45 23h10l1 8H44z'], ['traps', 'p', 'M44 28Q36 31 31 34L44 33zM56 28Q64 31 69 34L56 33z'],
    ['delts', 'e', 27, 42, 7, 9], ['delts', 'e', 73, 42, 7, 9],
    ['chest', 'p', 'M49 34L36 36Q30 41 31 50Q38 56 49 52zM51 34L64 36Q70 41 69 50Q62 56 51 52z'],
    ['biceps', 'e', 24, 59, 5, 10], ['biceps', 'e', 76, 59, 5, 10], ['forearms', 'e', 21, 81, 4.5, 12], ['forearms', 'e', 79, 81, 4.5, 12],
    ['base', 'e', 20, 97, 4, 4], ['base', 'e', 80, 97, 4, 4],
    ['obliques', 'p', 'M43 55L35 54Q33 72 37 90L43 90zM57 55L65 54Q67 72 63 90L57 90z'], ['abs', 'r', 42.5, 55, 15, 35, 4],
    ['base', 'p', 'M36 91h28l-4 13-10 4-10-4z'],
    ['quads', 'e', 40, 124, 7.5, 19], ['quads', 'e', 60, 124, 7.5, 19], ['adductors', 'e', 47.6, 117, 2.6, 10], ['adductors', 'e', 52.4, 117, 2.6, 10],
    ['base', 'e', 40, 146, 4.5, 4.5], ['base', 'e', 60, 146, 4.5, 4.5],
    ['calves', 'e', 40, 167, 5, 15], ['calves', 'e', 60, 167, 5, 15], ['base', 'e', 40, 188, 5, 3], ['base', 'e', 60, 188, 5, 3]
  ],
  back: [
    ['base', 'e', 50, 14, 9, 11], ['base', 'p', 'M45 23h10l1 8H44z'],
    ['delts', 'e', 27, 42, 7, 9], ['delts', 'e', 73, 42, 7, 9],
    ['lats', 'p', 'M34 46Q30 62 37 82L46 80L47 56zM66 46Q70 62 63 82L54 80L53 56z'],
    ['upper', 'p', 'M47 37Q37 36 33 42Q35 51 47 56zM53 37Q63 36 67 42Q65 51 53 56z'],
    ['traps', 'p', 'M50 24L38 33Q44 41 50 54Q56 41 62 33z'], ['lower', 'r', 44, 72, 12, 19, 4],
    ['triceps', 'e', 24, 59, 5, 10], ['triceps', 'e', 76, 59, 5, 10], ['forearms', 'e', 21, 81, 4.5, 12], ['forearms', 'e', 79, 81, 4.5, 12],
    ['base', 'e', 20, 97, 4, 4], ['base', 'e', 80, 97, 4, 4],
    ['glutes', 'e', 43, 101, 8, 9], ['glutes', 'e', 57, 101, 8, 9],
    ['hams', 'e', 41, 128, 7, 17], ['hams', 'e', 59, 128, 7, 17], ['base', 'e', 40.5, 148, 4.5, 4], ['base', 'e', 59.5, 148, 4.5, 4],
    ['calves', 'e', 40.5, 164, 6, 13], ['calves', 'e', 59.5, 164, 6, 13], ['base', 'e', 40.5, 182, 3.5, 5], ['base', 'e', 59.5, 182, 3.5, 5],
    ['base', 'e', 40.5, 189, 5, 3], ['base', 'e', 59.5, 189, 5, 3]
  ]
};
const LOWER = ['glutes', 'quads', 'hams', 'calves', 'adductors'];
export function MuscleMap({ muscles, heat, height = 80, maxWidth = 130, onClick, label, primary = 'var(--mm1, var(--day))', secondary = 'var(--mm2, var(--day-dim))' }) {
  if (!muscles && !heat) return null;
  if (heat) muscles = { primary: Object.keys(heat), secondary: [] }; // heat: muscle → color (stats)
  const fill = (k) => (heat ? heat[k] || 'var(--mm0, var(--s3))' : muscles.primary.includes(k) ? primary : muscles.secondary.includes(k) ? secondary : 'var(--mm0, var(--s3))');
  const shape = ([k, type, ...a], i) => {
    const props = { fill: k === 'base' ? 'var(--mm0, var(--s3))' : fill(k), stroke: 'var(--mmline, var(--bg))', strokeWidth: 1.2, style: { transition: 'fill .4s' } };
    if (type === 'e') return <ellipse key={i} {...props} cx={a[0]} cy={a[1]} rx={a[2]} ry={a[3]} />;
    if (type === 'r') return <rect key={i} {...props} x={a[0]} y={a[1]} width={a[2]} height={a[3]} rx={a[4]} />;
    return <path key={i} {...props} d={a[0]} />;
  };
  // zoom in on the half of the body that works (upper / lower), full body when both do
  const on = [...muscles.primary, ...muscles.secondary];
  const low = on.some(k => LOWER.includes(k)), up = on.some(k => !LOWER.includes(k));
  const [y0, y1] = up && low ? [1, 194] : low ? [86, 194] : [1, 110];
  // legs only: leave out the hands and forearms that would hang in the air
  const inView = ([k, type, , y]) => up || !low || !(k === 'forearms' || (k === 'base' && type === 'e' && y === 97));
  const vw = 170, vh = y1 - y0;
  const w = Math.min(maxWidth, height * vw / vh), h = w * vh / vw;
  const svg = (
    <svg viewBox={`12 ${y0} ${vw} ${vh}`} style={{ height: h, width: w, display: 'block' }} aria-hidden="true">
      <g>{BODY.front.filter(inView).map(shape)}</g>
      <g transform="translate(96 0)">{BODY.back.filter(inView).map(shape)}</g>
    </svg>
  );
  return onClick
    ? <button onClick={onClick} aria-label={label} style={{ flexShrink: 0 }}>{svg}</button>
    : <div role="img" aria-label={label} style={{ flexShrink: 0 }}>{svg}</div>;
}

// A workout's badge: a small plate in its color, with its icon (when set) or its letter
export function DayTag({ day, size = 46 }) {
  return (
    <span className={'daytag' + (size >= 34 ? ' groove' : '')} style={{ background: plate(day.color), width: size, height: size, minWidth: size, fontSize: Math.round(size * 0.5) }} aria-label={day.id}>
      {size < 14 ? null : day.icon && size >= 24 ? <Icon name={day.icon} size={Math.round(size * 0.5)} stroke={2.6} /> : day.id}
    </span>
  );
}

// Keep the screen on while a timer runs (Screen Wake Lock; re-taken when the app comes back to the front)
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let lock = null, dead = false, asking = false, failed = false, dropped = false;
    const get = async () => {
      if (dead || asking || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      asking = true;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (dead) lock.release().catch(() => {});
        else {
          if (failed || dropped) log('screen-lock', 'on again');
          failed = dropped = false;
          lock.addEventListener('release', () => { if (dead) return; dropped = true; log('screen-lock', `dropped by the phone (${document.visibilityState})`); setTimeout(get, 300); }); // → ask again
        }
      } catch (e) { if (!failed) log('screen-lock', `refused: ${e?.name || e}`); failed = true; } // battery saver etc. – tried again below
      asking = false;
    };
    get();
    const retry = setInterval(get, 10000);
    document.addEventListener('visibilitychange', get);
    document.addEventListener('pointerdown', get, { passive: true });
    return () => {
      dead = true; clearInterval(retry);
      document.removeEventListener('visibilitychange', get);
      document.removeEventListener('pointerdown', get);
      lock?.release().catch(() => {});
    };
  }, [active]);
}

// A crash in one screen must not take the whole app down mid-workout: show what happened and a way back.
// (Workout data is saved after every set, so nothing is lost.)
export class ErrorBoundary extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { console.error('[crash]', err, info?.componentStack); log('crash', `${err?.message || err} ${(info?.componentStack || '').trim().split('\n')[0]}`); }
  render() {
    const { err } = this.state;
    if (!err) return this.props.children;
    const he = document.documentElement.lang !== 'en';
    const msg = String(err?.message || err).slice(0, 300);
    return (
      <div className={this.props.overlay ? 'overlay crash' : 'screen crash'} role="alert">
        <div className="card" style={{ gap: 10, }}>
          <span style={{ fontWeight: 800, fontSize: 18 }}>{he ? 'משהו השתבש במסך הזה' : 'Something went wrong on this screen'}</span>
          <span style={{ fontSize: 14 }}>{he ? 'האימונים שלך שמורים. אפשר לנסות שוב, או לטעון את האפליקציה מחדש.' : 'Your workouts are saved. Try again, or reload the app.'}</span>
          <code dir="ltr" style={{ fontSize: 12, color: 'var(--mu)', overflowWrap: 'anywhere' }}>{msg}</code>
          <div className="grid2">
            <button className="btn ghost" onClick={() => { this.setState({ err: null }); this.props.onReset?.(); }}>{he ? 'נסה שוב' : 'Try again'}</button>
            <button className="btn" onClick={() => location.reload()}>{he ? 'טען מחדש' : 'Reload'}</button>
          </div>
          <button className="link" style={{ alignSelf: 'center', minHeight: 36 }} onClick={() => navigator.clipboard?.writeText(`Training app v${this.props.version || ''}: ${msg}\n${err?.stack || ''}`.slice(0, 1500)).catch(() => {})}>{he ? 'העתק פרטי שגיאה (לשליחה ל-Claude)' : 'Copy error details (to send to Claude)'}</button>
        </div>
      </div>
    );
  }
}
