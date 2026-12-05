import { useEffect, useRef, useState, createContext, useContext } from 'react';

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
  return (
    <div className={'stepper' + (small ? ' small' : '')}>
      <span className="lbl">{label}</span>
      <input className="val" inputMode={decimals ? 'decimal' : 'numeric'} aria-label={label}
        value={text ?? fmt(value)} onFocus={e => { setText(value == null ? '' : fmt(value)); setTimeout(() => e.target.select(), 0); }}
        onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => e.key === 'Enter' && e.target.blur()} />
      <div className="pm">
        <button aria-label="−" {...pmProps(-step)} style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>−</button>
        <button aria-label="+" {...pmProps(step)} style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>+</button>
      </div>
    </div>
  );
}

export function Ring({ frac, size = 280, stroke = 16, color = 'var(--day)', track = 'var(--s2)', children, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, frac));
  return (
    <div className="ringwrap">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - f)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ringcenter">{children}</div>
    </div>
  );
}

export function Toast({ toast, onDone }) {
  const timer = useRef();
  useEffect(() => {
    if (!toast) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(onDone, toast.action ? 5000 : 2500);
    return () => clearTimeout(timer.current);
  }, [toast, onDone]);
  if (!toast) return null;
  return (
    <div className="toast" role="status">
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

// Two-frame exercise picture shown as a slow loop (like a GIF). Hidden if the picture can't load.
export function ExerciseAnim({ srcs, size = 64, onClick, label, radius = 14 }) {
  const [f, setF] = useState(0);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    if (!srcs) return;
    const id = setInterval(() => setF(x => 1 - x), 900);
    return () => clearInterval(id);
  }, [srcs]);
  if (!srcs || !ok) return null;
  const full = size === 'full';
  // dark frame so the white photo background doesn't glare on the dark screen
  const box = { width: full ? '100%' : size, aspectRatio: full ? '3 / 2' : '1', minWidth: full ? undefined : size, borderRadius: radius, overflow: 'hidden', background: 'var(--s3)', padding: full ? 6 : 4, position: 'relative', display: 'block' };
  const inner = { position: 'relative', width: '100%', height: '100%', borderRadius: Math.max(6, radius - 4), overflow: 'hidden' };
  const img = (i) => <img key={i} src={srcs[i]} alt={i === 0 ? label : ''} onError={() => setOk(false)} loading="lazy"
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.84) saturate(.85)', opacity: f === i ? 1 : 0, transition: 'opacity .25s' }} />;
  const content = <span style={inner}>{img(0)}{img(1)}</span>;
  return onClick
    ? <button style={box} onClick={onClick} aria-label={label}>{content}</button>
    : <div style={box} role="img" aria-label={label}>{content}</div>;
}

// A workout's badge: its icon (when set) on its color, else its letter
export function DayTag({ day, size = 44, radius }) {
  const r = radius ?? Math.round(size * 0.28);
  return (
    <span className="daytag" style={{ background: day.color, width: size, height: size, minWidth: size, borderRadius: r, fontSize: Math.round(size * 0.45) }} aria-label={day.id}>
      {day.icon ? <Icon name={day.icon} size={Math.round(size * 0.55)} stroke={2.4} /> : day.id}
    </span>
  );
}
