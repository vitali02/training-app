import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon, useUi } from '../components.jsx';
import { syncFeedback, syncLogs } from '../lib/sheets.js';
import { log, logEntries, logRow, stamp } from '../lib/log.js';
import { timeRows, hasTimes, TIMES_HEADER } from '../lib/timing.js';

let syncing = false;
export function useSync() {
  const { getFeedback, getSettings, getSessions, program, setSettings, updateFeedback, showToast, t, online } = useStore();
  return async ({ interactive = true, quiet = false } = {}) => {
    if (syncing || !online) return false;
    syncing = true;
    try {
      const res = await syncFeedback(getFeedback(), getSettings(), { interactive });
      if (res.sheet) setSettings({ sheetId: res.sheet.sheetId, sheetUrl: res.sheet.sheetUrl });
      for (const u of res.updates) updateFeedback(u.id, u.patch);
      await syncLogs(res.sheet?.sheetId || getSettings().sheetId, getSessions(), program);
      setSettings({ lastSync: res.syncedAt });
      log('sync', 'ok');
      if (!quiet) showToast(t('synced'));
      return true;
    } catch (e) {
      log('sync', `failed: ${e.code || e.message || e}`);
      if (!quiet) showToast(t('syncFailed', { e: e.code === 401 ? 'auth' : (e.code || e.message || '').toString().slice(0, 60) }));
      return false;
    } finally { syncing = false; }
  };
}

export default function Improvements() {
  const { t, feedback, updateFeedback, settings, showToast, sessions, program } = useStore();
  const ui = useUi();
  const sync = useSync();
  const [filter, setFilter] = useState('open');
  const [busy, setBusy] = useState(false);
  const isOpen = (f) => (f.status || 'open') === 'open';
  const open = feedback.filter(isOpen);
  const closed = feedback.filter(f => !isOpen(f));
  const shown = filter === 'open' ? open : open.filter(f => f.type === filter);

  const doSync = async () => { setBusy(true); await sync({ interactive: true }); setBusy(false); };
  const copy = async () => {
    const txt = open.map(f => `- [${t('fb_' + f.type)}] ${f.text}${f.ctxText ? ` (${f.ctxText})` : ''}`).join('\n');
    try { await navigator.clipboard.writeText(txt); showToast(t('copied')); } catch { /* ignore */ }
  };
  // the log as text, for pasting in the chat when no Sheet is connected: times of the last 8 workouts + the last 300 events
  const copyLog = async () => {
    const times = sessions.filter(hasTimes).sort((a, b) => b.startedAt - a.startedAt).slice(0, 8).reverse()
      .flatMap(s => timeRows(s, program, stamp(s.startedAt).slice(0, 16)));
    const ev = logEntries().slice(-300);
    if (!times.length && !ev.length) { showToast(t('logEmpty')); return; }
    const line = (r) => r.join('\t');
    try {
      await navigator.clipboard.writeText([...(times.length ? ['Workout times', line(TIMES_HEADER.slice(1)), ...times.map(r => line(r.slice(1))), ''] : []), 'App log', ...ev.map(e => line(logRow(e)))].join('\n'));
      showToast(t('copied'));
    } catch { /* ignore */ }
  };
  const toggle = (f) => updateFeedback(f.id, isOpen(f) ? { status: 'fixed', fixedAt: Date.now(), statusDirty: true } : { status: 'open', fixedAt: null, reopened: true, statusDirty: true });

  const Item = ({ f }) => (
    <div className="li" style={{ alignItems: 'flex-start' }}>
      <button className={'check' + (isOpen(f) ? '' : ' on')} aria-label="✓" onClick={() => toggle(f)}>{isOpen(f) ? '' : '✓'}</button>
      <div className="grow">
        <div className="wrap" style={{ fontWeight: 600, fontSize: 16, textDecoration: isOpen(f) ? undefined : 'line-through', color: isOpen(f) ? undefined : 'var(--mu)' }}>{f.text}</div>
        <div className="row" style={{ flexWrap: 'wrap', marginTop: 4 }}>
          <span className="tag" style={f.type === 'bug' ? { background: 'var(--danger)' } : { background: 'var(--s3)', color: 'var(--tx)' }}>{t('fb_' + f.type)}</span>
          <span className="lbl num">{f.ctxText ? f.ctxText + ', ' : ''}{new Date(f.createdAt).toLocaleDateString()}</span>
          {!isOpen(f) && <span className="lbl">{t('st_' + (f.status || 'open'))}</span>}
          {!f.synced && <span className="lbl">⟳</span>}
        </div>
        {f.claudeNote && <div className="lbl wrap" style={{ marginTop: 4, color: 'var(--day-soft)' }}>{t('claudeNote')}: {f.claudeNote}</div>}
      </div>
    </div>
  );

  return (
    <div className="screen">
      <div className="row between">
        <div><h1>{t('impTitle')}</h1>
          <div className="lbl">{open.length} {t('impOpen')}, {closed.length} {t('impFixed')}{settings.lastSync ? `, ${t('synced')} ✓` : ''}</div></div>
        <button className="ib" style={{ background: 'var(--ac)', color: 'var(--ink)', width: 52, height: 52, borderRadius: 26 }} aria-label={t('fbTitle')} onClick={() => ui.open('feedback', true)}><Icon name="note" /></button>
      </div>
      <div className="chips">
        {['open', 'bug', 'improve', 'conclusion', 'plan'].map(k => (
          <button key={k} className={'chip' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>{k === 'open' ? t('impAll') : t('fb_' + k)}</button>
        ))}
      </div>
      {shown.length === 0 && <div className="empty">{t('empty')}</div>}
      {shown.map(f => <Item key={f.id} f={f} />)}
      {closed.length > 0 && filter === 'open' && (<><h2 style={{ marginTop: 6 }}>{t('impFixed')}</h2>{closed.map(f => <Item key={f.id} f={f} />)}</>)}
      <div className="grid2" style={{ marginTop: 6 }}>
        <button className="btn ghost" onClick={doSync} disabled={busy}>{busy ? t('syncing') : t('syncSheet')}</button>
        <button className="btn ghost" onClick={copy} disabled={!open.length}>{t('copyOpen')}</button>
      </div>
      <button className="btn ghost" onClick={copyLog}>{t('copyLog')}</button>
      {settings.sheetUrl && (
        <div className="row between" style={{ minHeight: 44 }}>
          <a className="link" href={settings.sheetUrl} target="_blank" rel="noreferrer">{t('openSheet')} ↗</a>
          <button className="link" onClick={async () => { try { await navigator.clipboard.writeText(settings.sheetUrl); showToast(t('copied')); } catch { /* ignore */ } }}>{t('copySheetLink')}</button>
        </div>
      )}
    </div>
  );
}
