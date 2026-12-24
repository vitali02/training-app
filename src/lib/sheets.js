// Mirrors the improvements box to a Google Sheet that Claude can read.
// Columns: ID | Date | Type | Text | Context | Version | Status | Claude note
// Claude writes Status ("fixed" / "planned" / "wontfix") and a note; the app pulls them back.
import { sheetsToken, clearSheetsToken } from './firebase.js';
import { TIMES_HEADER, timeRows } from './timing.js';
import { LOG_HEADER, logRow, pendingLog, markUploaded, stamp } from './log.js';

const API = 'https://sheets.googleapis.com/v4/spreadsheets';
const TAB = 'Feedback';
const HEADER = ['ID', 'Date', 'Type', 'Text', 'Context', 'Version', 'Status', 'Claude note'];

async function call(token, url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  if (res.status === 401) { clearSheetsToken(); throw Object.assign(new Error('auth'), { code: 401 }); }
  if (!res.ok) throw new Error(`Sheets ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

export async function createSheet(token) {
  const body = {
    properties: { title: 'Training App – Improvements box' },
    sheets: [{ properties: { title: TAB, gridProperties: { frozenRowCount: 1 } } }]
  };
  const s = await call(token, API, { method: 'POST', body: JSON.stringify(body) });
  await call(token, `${API}/${s.spreadsheetId}/values/${TAB}!A1:H1?valueInputOption=RAW`, { method: 'PUT', body: JSON.stringify({ values: [HEADER] }) });
  return { sheetId: s.spreadsheetId, sheetUrl: s.spreadsheetUrl };
}

const fmtDate = (ms) => {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const rowOf = (f) => [f.id, fmtDate(f.createdAt), f.type, f.text, f.ctxText || '', f.version || '', f.status || 'open', f.claudeNote || ''];

// Push new items + user status changes, pull Claude's status/notes. Returns updates for local items.
export async function syncFeedback(items, settings, { interactive = false } = {}) {
  let token;
  try { token = await sheetsToken(false); } catch (e) {
    if (!interactive) throw e;
    token = await sheetsToken(true);
  }
  let { sheetId, sheetUrl } = settings;
  const created = !sheetId;
  if (!sheetId) ({ sheetId, sheetUrl } = await createSheet(token));

  const got = await call(token, `${API}/${sheetId}/values/${TAB}!A2:H`);
  const rows = got.values || [];
  const byId = new Map(rows.map((r, i) => [r[0], { row: i + 2, r }]));
  const updates = [];
  const toAppend = [];
  const data = [];

  for (const f of items) {
    const hit = byId.get(f.id);
    if (!hit) { toAppend.push(rowOf(f)); updates.push({ id: f.id, patch: { synced: true, statusDirty: false } }); continue; }
    const sheetStatus = (hit.r[6] || 'open').trim();
    const note = hit.r[7] || '';
    if (f.statusDirty) {
      data.push(f.claudeNote ? { range: `${TAB}!G${hit.row}:H${hit.row}`, values: [[f.status, f.claudeNote]] } : { range: `${TAB}!G${hit.row}`, values: [[f.status]] });
      updates.push({ id: f.id, patch: { synced: true, statusDirty: false } });
    } else if (sheetStatus !== (f.status || 'open') || note !== (f.claudeNote || '')) {
      updates.push({ id: f.id, patch: { status: sheetStatus, claudeNote: note, synced: true } });
    } else if (!f.synced) updates.push({ id: f.id, patch: { synced: true } });
  }

  if (toAppend.length) {
    await call(token, `${API}/${sheetId}/values/${TAB}!A:H:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values: toAppend }) });
  }
  if (data.length) {
    await call(token, `${API}/${sheetId}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data }) });
  }
  return { updates, sheet: created ? { sheetId, sheetUrl } : null, syncedAt: Date.now() };
}

// ---- logs: two more tabs in the same Sheet, for Claude to read
const TIMES_TAB = 'Workout times', LOG_TAB = 'App log';
const rng = (tab, a1) => encodeURIComponent(`'${tab}'!${a1}`);

async function ensureTabs(token, sheetId, tabs) {
  const list = async () => new Map((await call(token, `${API}/${sheetId}?fields=sheets.properties(sheetId,title)`)).sheets.map(s => [s.properties.title, s.properties.sheetId]));
  let have = await list();
  const missing = Object.keys(tabs).filter(x => !have.has(x));
  if (missing.length) {
    await call(token, `${API}/${sheetId}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: missing.map(title => ({ addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } } })) }) });
    for (const x of missing) await call(token, `${API}/${sheetId}/values/${rng(x, 'A1')}?valueInputOption=RAW`, { method: 'PUT', body: JSON.stringify({ values: [tabs[x]] }) });
    have = await list();
  }
  return have;
}
const append = (token, sheetId, tab, values) => call(token, `${API}/${sheetId}/values/${rng(tab, 'A:A')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values }) });

export async function syncLogs(sheetId, sessions, program) {
  const token = await sheetsToken(false);
  const tabs = await ensureTabs(token, sheetId, { [TIMES_TAB]: TIMES_HEADER, [LOG_TAB]: LOG_HEADER });
  // finished workouts that are not in the Sheet yet
  const ids = new Set(((await call(token, `${API}/${sheetId}/values/${rng(TIMES_TAB, 'A2:A')}`)).values || []).map(r => r[0]));
  const rows = sessions.filter(s => s.status === 'done' && s.timed && !ids.has(s.id)).sort((a, b) => a.startedAt - b.startedAt).flatMap(s => timeRows(s, program, stamp(s.startedAt).slice(0, 16)));
  if (rows.length) await append(token, sheetId, TIMES_TAB, rows);
  // new log entries, in portions
  const pend = pendingLog();
  for (let i = 0; i < pend.length; i += 1000) {
    const part = pend.slice(i, i + 1000);
    await append(token, sheetId, LOG_TAB, part.map(logRow));
    markUploaded(part[part.length - 1][0]);
  }
  // the log keeps 30 days
  const cut = stamp(Date.now() - 30 * 864e5);
  const times = (await call(token, `${API}/${sheetId}/values/${rng(LOG_TAB, 'A2:A')}`)).values || [];
  let old = 0;
  while (old < times.length && (times[old][0] || '') < cut) old++;
  if (old) await call(token, `${API}/${sheetId}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: [{ deleteDimension: { range: { sheetId: tabs.get(LOG_TAB), dimension: 'ROWS', startIndex: 1, endIndex: 1 + old } } }] }) });
}
