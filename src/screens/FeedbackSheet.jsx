import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Sheet, useNow, useUi } from '../components.jsx';
import { fmtClock } from '../lib/i18n.js';
import { useSync } from './Improvements.jsx';

export const FB_TYPES = ['bug', 'improve', 'conclusion', 'plan'];

export default function FeedbackSheet({ ctx, onClose }) {
  const { t, active, addFeedback, showToast } = useStore();
  const ui = useUi();
  const sync = useSync();
  const now = useNow(500, !!active?.rest);
  const [type, setType] = useState('improve');
  const [text, setText] = useState('');
  const c = typeof ctx === 'object' ? ctx : null;
  const stamp = new Date();
  const ctxText = c ? [c.dayId, c.itemName, c.set ? `${t('set')} ${c.set}` : null, c.screen].filter(Boolean).join(' · ') : '';
  const restLeft = active?.rest ? (active.rest.endsAt - now) / 1000 : null;

  const save = () => {
    if (!text.trim()) return;
    addFeedback({ type, text: text.trim(), ctx: c || null, ctxText });
    showToast(t('fbSaved'));
    onClose();
    setTimeout(() => sync({ interactive: false, quiet: true }), 300);
  };

  return (
    <Sheet onClose={onClose} label={t('fbTitle')}>
      {restLeft != null && (
        <div className="row" style={{ background: 'var(--day-deep)', borderRadius: 12, padding: '8px 12px' }}>
          <span className="grow" style={{ color: 'var(--day-soft)', fontWeight: 700 }}>{t('fbRestRunning')}</span>
          <span className="num" style={{ fontWeight: 900, color: 'var(--day)' }}>{fmtClock(restLeft)}</span>
        </div>
      )}
      <div className="row between"><h2>{t('fbTitle')}</h2><button className="link" onClick={() => { onClose(); ui.setTab('improve'); }}>{t('fbList')}</button></div>
      <div className="chips">
        {FB_TYPES.map(k => <button key={k} className={'chip' + (type === k ? ' on' : '')} onClick={() => setType(k)}>{t('fb_' + k)}</button>)}
      </div>
      <label className="field">
        <textarea autoFocus rows={4} value={text} onChange={e => setText(e.target.value)} placeholder={type === 'plan' ? t('fbPlanPh') : t('fbPh')} />
      </label>
      <div className="chips">
        {ctxText && <span className="chip" style={{ height: 32, fontSize: 12 }}>{ctxText}</span>}
        <span className="chip num" style={{ height: 32, fontSize: 12 }}>{stamp.toLocaleDateString()} {stamp.toTimeString().slice(0, 5)}</span>
      </div>
      <button className="btn" disabled={!text.trim()} onClick={save}>{t('fbSave')}</button>
    </Sheet>
  );
}
