import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon, useBack, BackButton } from '../components.jsx';
import { tx, fmtClock } from '../lib/i18n.js';
import { allItems } from '../lib/seed.js';
import { effItem, entryOf, sessionStats } from '../lib/session.js';
import { sessionDay } from '../lib/session.js';
import { computeTarget, itemHistory, hitTarget, findPR, doneSets } from '../lib/targets.js';
import { targetText, setText } from './Workout.jsx';

export default function Summary({ sessionId, onClose }) {
  const { t, lang, sessions, program, saveSession } = useStore();
  const session = sessions.find(s => s.id === sessionId);
  const [rating, setRating] = useState(session?.rating ?? null);
  const [note, setNote] = useState(session?.note ?? '');
  const day = session && sessionDay(session, program);

  const rows = useMemo(() => {
    if (!session) return [];
    const others = sessions.filter(s => s.id !== session.id);
    const withThis = [...others, { ...session, status: 'done' }];
    return allItems(day).map(raw => {
      const it = effItem(raw, session);
      const e = entryOf(session, it.id);
      const sets = doneSets(e);
      if (!sets.length || !['weighted', 'reps', 'time'].includes(it.kind)) return null;
      const hist = itemHistory(it.id, others);
      return {
        it, sets,
        hit: hitTarget(it, session.targets?.[it.id], e),
        pr: it.isAlt ? null : findPR(it, e, hist),
        next: it.isAlt ? null : computeTarget(it, itemHistory(it.id, withThis))
      };
    }).filter(Boolean);
  }, [session, sessions, day]);

  const backRef = { fn: null };
  useBack(() => backRef.fn && backRef.fn());
  if (!session) return null;
  const stats = sessionStats(session, day);
  const judged = rows.filter(r => r.hit != null);
  const dur = ((session.endedAt || Date.now()) - session.startedAt) / 1000;
  const prs = rows.filter(r => r.pr);
  const isActive = session.status === 'active';

  const save = () => {
    saveSession({ ...session, status: 'done', endedAt: session.endedAt || Date.now(), durationSec: Math.round(dur), rest: null, rating, note });
    onClose();
  };
  const back = () => { saveSession({ ...session, cursor: { ...session.cursor, finished: false } }); onClose(); };
  backRef.fn = isActive ? back : onClose;

  return (
    <div className="overlay">
      <div className="screen full">
        <div className="row between">
          <div className="grow"><div className="lbl num">{new Date(session.startedAt).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB')} · {fmtClock(dur)}</div>
            <h1 className="wrap">{t('summaryDone', { x: `${day.id} · ${tx(day.title, lang)}` })}</h1></div>
          {!isActive && <BackButton label={t('back')} onClick={onClose} />}
        </div>
        <div className="grid3">
          {[
            [t('setsDone'), stats.sets],
            stats.volume > 0 ? [t('volume'), stats.volume.toLocaleString()] : [t('duration'), Math.round(dur / 60)],
            judged.length > 0 ? [t('targetsHit'), `${judged.filter(r => r.hit).length}/${judged.length}`] : null
          ].filter(Boolean).map(([k, v]) => (
            <div key={k} className="card" style={{ padding: 12 }}><div className="lbl">{k}</div><div className="num" style={{ fontSize: 28, fontWeight: 900 }}>{v}</div></div>
          ))}
        </div>
        {prs.map(r => (
          <div key={r.it.id} className="card accent" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <span style={{ fontSize: 26 }}>🏆</span>
            <div><div style={{ fontWeight: 800 }}>{t('newPR')}</div><div className="num lbl" style={{ color: 'var(--ac-soft)' }}><bdi dir="ltr">{r.it.name} · {setText(r.it, r.pr)}</bdi></div></div>
          </div>
        ))}
        {rows.length > 0 && (
          <div className="card table">
            <div className="r h"><span>{t('exercise')}</span><span>{t('did')}</span><span>{t('nextTarget')}</span></div>
            {rows.map(r => (
              <div key={r.it.id} className="r num">
                <span className="wrap exn" style={{ fontWeight: 700 }}>{r.it.name}{r.hit ? ' ✓' : ''}</span>
                <span className="wrap"><bdi dir="ltr">{r.it.kind === 'weighted' ? `${r.it.load === 'added' ? '+' : ''}${r.sets.map(s => s.w).filter((v, i, a) => a.indexOf(v) === i).join('/')} × ${r.sets.map(s => s.reps).join(',')}` : r.it.kind === 'time' ? `${r.sets.map(s => s.sec).join(', ')} s` : r.sets.map(s => s.reps).join(', ')}</bdi></span>
                <span className="wrap" style={{ color: r.next?.dir === 'up' ? 'var(--ac)' : r.next?.dir === 'down' ? 'var(--warn)' : undefined }}>
                  <bdi dir="ltr">{r.next ? (r.next.dir === 'up' ? '↑ ' : r.next.dir === 'down' ? '↓ ' : '= ') + targetText(r.it, r.next, t) : '—'}</bdi>
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="card">
          <div style={{ fontWeight: 800 }}>{t('howFelt')}</div>
          <div className="grid3" style={{ gridTemplateColumns: 'repeat(5, minmax(0,1fr))' }}>
            {[1, 2, 3, 4, 5].map(v => <button key={v} className={'chip' + (rating === v ? ' on' : '')} style={{ justifyContent: 'center', padding: 0 }} onClick={() => setRating(v)}>{v}</button>)}
          </div>
          <div className="row between lbl"><span>1 · {t('hard')}</span><span>5 · {t('easy')}</span></div>
        </div>
        <label className="field"><span className="lbl">{t('sessionNote')}</span>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder={t('notePh')} /></label>
        <button className="btn big" onClick={save}>{t('saveFinish')}</button>
        {isActive && <button className="btn ghost" onClick={back}>{t('resume')}</button>}
      </div>
    </div>
  );
}
