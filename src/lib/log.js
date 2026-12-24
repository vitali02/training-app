// Action log: what was tapped, which screens opened, errors, screen-off and rest-sound events.
// Kept on the phone for 30 days and copied to the "App log" tab of the improvements Sheet on every sync.
// Typed text is never recorded.
const KEY = 'ta-log', UP = 'ta-log-up';
const KEEP = 30 * 864e5, MAX = 5000;
let buf = null, timer = null, where = '';

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const load = () => { if (!buf) { const old = Date.now() - KEEP; buf = read(KEY, []).filter(e => e[0] > old); } return buf; };
export function flushLog() {
  clearTimeout(timer); timer = null;
  if (!buf) return;
  try { localStorage.setItem(KEY, JSON.stringify(buf)); } catch { buf = buf.slice(-MAX / 2); /* storage full: keep the newest half */ }
}

// one entry: [time, event, where, detail]
export function log(event, detail = '') {
  try {
    const b = load();
    const last = b.length ? b[b.length - 1][0] : 0;
    b.push([Math.max(Date.now(), last + 1), event, where, String(detail).slice(0, 160)]);
    if (b.length > MAX) b.splice(0, b.length - MAX);
    if (!timer) timer = setTimeout(flushLog, 2000);
  } catch { /* logging must never get in the way */ }
}
export function logScreen(name) { if (name === where) return; where = name; log('screen'); }

export const logEntries = () => [...load()];
export const pendingLog = () => { const up = read(UP, 0); return load().filter(e => e[0] > up); };
export const markUploaded = (t) => { try { localStorage.setItem(UP, JSON.stringify(t)); } catch { /* ignore */ } };

const p2 = (n) => String(n).padStart(2, '0');
export const stamp = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
export const LOG_HEADER = ['Time', 'Event', 'Screen', 'Detail'];
export const logRow = (e) => [stamp(e[0]), e[1], e[2], e[3]];

let installed = false;
export function installLog(version) {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const app = window.matchMedia?.('(display-mode: standalone)').matches ? 'installed' : 'browser';
  log('start', `v${version} ${app} ${window.innerWidth}x${window.innerHeight}`);
  document.addEventListener('click', (ev) => {
    const el = ev.target?.closest?.('button, a, [role=button]');
    if (!el) return;
    log('tap', (el.getAttribute('aria-label') || el.innerText || '').replace(/\S+@\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 50));
  }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { log(document.visibilityState === 'hidden' ? 'hidden' : 'visible'); if (document.visibilityState === 'hidden') flushLog(); });
  window.addEventListener('pagehide', flushLog);
  window.addEventListener('error', (e) => log('error', `${e.message} @${(e.filename || '').split('/').pop()}:${e.lineno}`));
  window.addEventListener('unhandledrejection', (e) => log('error', `promise: ${e.reason?.code || e.reason?.message || e.reason}`));
  window.addEventListener('online', () => log('online'));
  window.addEventListener('offline', () => log('offline'));
}
