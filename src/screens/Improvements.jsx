import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon, useUi } from '../components.jsx';
import { syncFeedback } from '../lib/sheets.js';

let syncing = false;
export function useSync() {
  const { getFeedback, getSettings, setSettings, updateFeedback, showToast, t, online } = useStore();
  return async ({ interactive = true, quiet = false } = {}) => {
    if (syncing || !online) return false;
    syncing = true;
    try {
      const res = await syncFeedback(getFeedback(), getSettings(), { interactive });
      if (res.sheet) setSettings({ sheetId: res.sheet.sheetId, sheetUrl: res.sheet.sheetUrl });
      for (const u of res.updates) updateFeedback(u.id, u.patch);
      setSettings({ lastSync: res.syncedAt });
      if (!quiet) showToast(t('synced'));
      return true;
    } catch (e) {
      if (!quiet) showToast(t('syncFailed', { e: e.code === 401 ? 'auth' : (e.code || e.message || '').toString().slice(0, 60) }));
      return false;
    } finally { syncing = false; }
  };
}

const typeColor = { bug: '#FF7A7A', improve: '#6BB8FF', conclusion: '#C49BFF', plan: '#FFC48A' };

export default function Improvements() {
  const { t, feedback, updateFeedback, settings, showToast } = useStore();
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
  const toggle = (f) => updateFeedback(f.id, { status: isOpen(f) ? 'fixed' : 'open', statusDirty: true });

  const Item = ({ f }) => (
    <div className="li" style={{ alignItems: 'flex-start' }}>
      <button className={'check' + (isOpen(f) ? '' : ' on')} aria-label="✓" onClick={() => toggle(f)}>{isOpen(f) ? '' : '✓'}</button>
      <div className="grow">
        <div className="wrap" style={{ fontWeight: 600, fontSize: 15, textDecoration: isOpen(f) ? undefined : 'line-through', color: isOpen(f) ? undefined : 'var(--mu)' }}>{f.text}</div>
        <div className="row" style={{ flexWrap: 'wrap', marginTop: 4 }}>
          <span className="tag" style={{ background: typeColor[f.type] }}>{t('fb_' + f.type)}</span>
          <span className="lbl num">{f.ctxText ? f.ctxText + ' · ' : ''}{new Date(f.createdAt).toLocaleDateString()}</span>
          {!isOpen(f) && <span className="lbl">· {t('st_' + (f.status || 'open'))}</span>}
          {!f.synced && <span className="lbl">· ⟳</span>}
        </div>
        {f.claudeNote && <div className="lbl wrap" style={{ marginTop: 4, color: 'var(--day-soft)' }}>{t('claudeNote')}: {f.claudeNote}</div>}
      </div>
    </div>
  );

  return (
    <div className="screen">
      <div className="row between">
        <div><h1>{t('impTitle')}</h1>
          <div className="lbl">{open.length} {t('impOpen')} · {closed.length} {t('impFixed')}{settings.lastSync ? ` · ${t('synced')} ✓` : ''}</div></div>
        <button className="ib" style={{ background: 'var(--ac)', color: '#0F1114' }} aria-label={t('fbTitle')} onClick={() => ui.open('feedback', true)}><Icon name="note" /></button>
      </div>
      <div className="chips">
        {['open', 'bug', 'improve', 'conclusion', 'plan'].map(k => (
          <button key={k} className={'chip' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>{k === 'open' ? t('impAll') : t('fb_' + k)}</button>
        ))}
      </div>
      {shown.length === 0 && <div className="empty">{t('empty')}</div>}
      {shown.map(f => <Item key={f.id} f={f} />)}
      {closed.length > 0 && filter === 'open' && (<><div className="lbl" style={{ fontWeight: 700, marginTop: 6 }}>{t('impFixed')}</div>{closed.map(f => <Item key={f.id} f={f} />)}</>)}
      <div className="grid2" style={{ marginTop: 6 }}>
        <button className="btn ghost" onClick={doSync} disabled={busy}>{busy ? t('syncing') : t('syncSheet')}</button>
        <button className="btn ghost" onClick={copy} disabled={!open.length}>{t('copyOpen')}</button>
      </div>
      {settings.sheetUrl && <a className="link" href={settings.sheetUrl} target="_blank" rel="noreferrer">{t('openSheet')} ↗</a>}
    </div>
  );
}
