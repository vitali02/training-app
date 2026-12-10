import { useMemo, useState } from 'react';
import { SkillReadyCards } from './SkillCard.jsx';
import { useStore } from '../store.jsx';
import { Icon, useBack, BackButton } from '../components.jsx';
import { tx, fmtClock } from '../lib/i18n.js';
import { allItems } from '../lib/seed.js';
import { effItem, entryOf, sessionStats } from '../lib/session.js';
import { sessionDay } from '../lib/session.js';
import { computeTarget, itemHistory, hitTarget, findPR, doneSets } from '../lib/targets.js';
import { targetText, setText } from './Workout.jsx';
import { sessionScore } from '../lib/motivation.js';
import { signal } from '../lib/sound.js';
import { useEffect } from 'react';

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
      // a swapped-in exercise keeps its own history (outdoor stand-ins don't)
      const hid = it.swapId || (it.isAlt ? null : it.id);
      const hist = hid ? itemHistory(hid, others) : [];
      return {
        it, sets,
        hit: hitTarget(it, session.targets?.[it.id], e),
        pr: hid ? findPR(it, { ...e, alt: undefined }, hist) : null,
        next: hid ? computeTarget({ ...it, id: hid }, itemHistory(hid, withThis)) : null
      };
    }).filter(Boolean);
  }, [session, sessions, day]);

  const backRef = { fn: null };
  useBack(() => backRef.fn && backRef.fn());
  const prCount = rows.filter(r => r.pr).length;
  useEffect(() => {
    if (!prCount || !session || session.status !== 'active') return;
    signal('pr', { muted: false, vib: true }); // double short buzz for a record
  }, [prCount > 0]);
  if (!session) return null;
  const stats = sessionStats(session, day);
  const judged = rows.filter(r => r.hit != null);
  const dur = ((session.endedAt || Date.now()) - session.startedAt) / 1000;
  const prs = rows.filter(r => r.pr);
  const isActive = session.status === 'active';

  const sc = sessionScore(session, day, sessions);
  const save = () => {
    saveSession({ ...session, status: 'done', endedAt: session.endedAt || Date.now(), durationSec: Math.round(dur), rest: null, rating, note, score: sc.score });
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
        <ScoreCard sc={sc} t={t} />
        <SkillReadyCards />
        {prs.map(r => (
          <div key={r.it.id} className="card accent pr-pop" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <span style={{ fontSize: 26 }}>🏆</span>
            <div><div style={{ fontWeight: 800 }}>{t('newPR')}</div><div className="num lbl" style={{ color: 'var(--day-soft)' }}><bdi dir="ltr">{r.it.name} · {setText(r.it, r.pr)}</bdi></div></div>
          </div>
        ))}
        {rows.length > 0 && (
          <div className="card table">
            <div className="r h"><span>{t('exercise')}</span><span>{t('did')}</span><span>{t('nextTarget')}</span></div>
            {rows.map(r => (
              <div key={r.it.id} className="r num">
                <span className="wrap exn" style={{ fontWeight: 700 }}>{r.it.name}{r.hit ? ' ✓' : ''}</span>
                <span className="wrap"><bdi dir="ltr">{r.it.kind === 'weighted' ? `${r.it.load === 'added' ? '+' : ''}${r.sets.map(s => s.w).filter((v, i, a) => a.indexOf(v) === i).join('/')} × ${r.sets.map(s => s.reps).join(',')}` : r.it.kind === 'time' ? `${r.sets.map(s => s.sec).join(', ')} s` : r.sets.map(s => s.reps).join(', ')}</bdi></span>
                <span className="wrap" style={{ color: r.next?.dir === 'up' ? 'var(--day)' : r.next?.dir === 'down' ? 'var(--warn)' : undefined }}>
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

export function scoreColor(v) { return v >= 85 ? 'var(--ac)' : v >= 65 ? '#E5E36B' : v >= 40 ? 'var(--warn)' : 'var(--danger)'; }

function ScoreCard({ sc, t }) {
  const c = 2 * Math.PI * 34;
  return (
    <div className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <div style={{ position: 'relative', width: 84, height: 84, minWidth: 84 }}>
        <svg viewBox="0 0 84 84" width="84" height="84"><circle cx="42" cy="42" r="34" fill="none" stroke="var(--s3)" strokeWidth="8" />
          <circle cx="42" cy="42" r="34" fill="none" stroke={scoreColor(sc.score)} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - sc.score / 100)} transform="rotate(-90 42 42)" /></svg>
        <div className="num" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 900 }}>{sc.score}</div>
      </div>
      <div className="grow" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ fontWeight: 800, fontSize: 17 }}>{t('scoreTitle')}</span>
        {sc.targets != null && <span className="lbl num">{t('scoreTargets')} <bdi dir="ltr">{Math.round(sc.targets * 100)}%</bdi></span>}
        <span className="lbl num">{t('scoreDone')} <bdi dir="ltr">{Math.round(sc.completion * 100)}%</bdi></span>
        {sc.prs > 0 && <span className="lbl num" style={{ color: 'var(--day)' }}>🏆 {sc.prs} {t('newPR')}</span>}
      </div>
    </div>
  );
}
