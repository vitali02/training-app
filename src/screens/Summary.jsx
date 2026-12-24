import { useMemo, useState } from 'react';
import { SkillReadyCards } from './SkillCard.jsx';
import { useStore } from '../store.jsx';
import { Icon, useBack, BackButton, useThemeColor } from '../components.jsx';
import { dayVars } from '../lib/color.js';
import { tx, fmtClock } from '../lib/i18n.js';
import { allItems } from '../lib/seed.js';
import { effItem, entryOf, sessionStats } from '../lib/session.js';
import { sessionDay } from '../lib/session.js';
import { computeTarget, itemHistory, hitTarget, findPR, doneSets } from '../lib/targets.js';
import { targetText, setText } from './Workout.jsx';
import { sessionScore } from '../lib/motivation.js';
import { log } from '../lib/log.js';
import TimeCard from './TimeCard.jsx';
import { useSync } from './Improvements.jsx';
import { signal } from '../lib/sound.js';
import { useEffect } from 'react';

export default function Summary({ sessionId, onClose }) {
  const { t, lang, sessions, program, settings, saveSession } = useStore();
  const sync = useSync();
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

  useThemeColor(day?.color);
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
    log('workout-end', `${session.dayId} ${Math.round(dur / 60)} min, score ${sc.score}`);
    onClose();
    // the logs go to the Sheet with every finished workout (right after the tap, so Google may refresh its sign-in)
    if (isActive && settings.sheetId) setTimeout(() => sync({ interactive: false, quiet: true }), 100);
  };
  const back = () => { saveSession({ ...session, cursor: { ...session.cursor, finished: false } }); onClose(); };
  backRef.fn = isActive ? back : onClose;

  return (
    <div className="overlay" style={dayVars(day.color)}>
      <div className="screen full" style={{ gap: 22 }}>
        <div className="hero slab" style={{ touchAction: 'auto' }}>
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div className="grow"><div className="slabnote num">{new Date(session.startedAt).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB')}, <bdi dir="ltr">{fmtClock(dur)}</bdi></div>
              <h1 className="wrap" style={{ marginTop: 6 }}>{t('summaryDone', { x: tx(day.title, lang) })}</h1></div>
            {!isActive && <BackButton label={t('back')} onClick={onClose} />}
          </div>
          <div className="grid3">
            {[
              [t('setsDone'), stats.sets],
              stats.volume > 0 ? [t('volume'), stats.volume.toLocaleString()] : [t('duration'), Math.round(dur / 60)],
              judged.length > 0 ? [t('targetsHit'), `${judged.filter(r => r.hit).length}/${judged.length}`] : null
            ].filter(Boolean).map(([k, v]) => (
              <div key={k} className="tile"><span className="big"><bdi dir="ltr">{v}</bdi></span><span className="k">{k}</span></div>
            ))}
          </div>
        </div>
        <ScoreCard sc={sc} t={t} />
        <SkillReadyCards />
        {prs.map(r => (
          <div key={r.it.id} className="card accent pr-pop" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="trophy" size={34} />
            <div className="grow"><h2>{t('newPR')}</h2><div className="exn" style={{ fontWeight: 600 }}>{r.it.name}</div></div>
            <span className="dig nw" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1 }}><bdi dir="ltr">{setText(r.it, r.pr)}</bdi></span>
          </div>
        ))}
        {rows.length > 0 && (
          <div className="table">
            <div className="r h"><span>{t('exercise')}</span><span>{t('did')}</span><span>{t('nextTarget')}</span></div>
            {rows.map(r => (
              <div key={r.it.id} className="r">
                <span className="wrap exn" style={{ fontWeight: 700 }}>{r.it.name}{r.hit ? ' ✓' : ''}</span>
                <span className="dig wrap"><bdi dir="ltr">{r.it.kind === 'weighted' ? `${r.it.load === 'added' ? '+' : ''}${r.sets.map(s => s.w).filter((v, i, a) => a.indexOf(v) === i).join('/')} × ${r.sets.map(s => s.reps).join(',')}` : r.it.kind === 'time' ? `${r.sets.map(s => s.sec).join(', ')} s` : r.sets.map(s => s.reps).join(', ')}</bdi></span>
                <span className="dig wrap" style={{ color: r.next?.dir === 'up' ? 'var(--day)' : undefined }}>
                  <bdi dir="ltr">{r.next ? (r.next.dir === 'up' ? '↑ ' : r.next.dir === 'down' ? '↓ ' : '= ') + targetText(r.it, r.next, t) : '—'}</bdi>
                </span>
              </div>
            ))}
          </div>
        )}
        <TimeCard session={session.endedAt ? session : { ...session, endedAt: Date.now() }} />
        <div className="sec">
          <h2>{t('howFelt')}</h2>
          <div className="grid3" style={{ gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: 8 }}>
            {[1, 2, 3, 4, 5].map(v => <button key={v} className={'chip' + (rating === v ? ' on' : '')} style={{ justifyContent: 'center', padding: 0, minHeight: 50, borderRadius: 14, fontFamily: 'var(--disp)', fontSize: 24, fontWeight: 800 }} onClick={() => setRating(v)}>{v}</button>)}
          </div>
          <div className="row between lbl"><span>1 = {t('hard')}</span><span>5 = {t('easy')}</span></div>
        </div>
        <label className="field"><span className="lbl">{t('sessionNote')}</span>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder={t('notePh')} /></label>
        <button className="btn big" onClick={save}>{t('saveFinish')}</button>
        {isActive && <button className="btn ghost" onClick={back}>{t('resume')}</button>}
      </div>
    </div>
  );
}

export function scoreColor(v) { return v >= 85 ? 'var(--good)' : v >= 65 ? 'var(--tx)' : v >= 40 ? 'var(--warn)' : 'var(--danger)'; }

function ScoreCard({ sc, t }) {
  return (
    <div className="row" style={{ gap: 18 }}>
      <div style={{ position: 'relative', width: 108, height: 108, minWidth: 108 }}>
        <svg viewBox="0 0 108 108" width="108" height="108" fill="none"><circle cx="54" cy="54" r="43" stroke="var(--s2)" strokeWidth="20" />
          <circle cx="54" cy="54" r="43" stroke={scoreColor(sc.score)} strokeWidth="20" pathLength="100" strokeDasharray={`${sc.score} 100`} transform="rotate(-90 54 54)" />
          <circle cx="54" cy="54" r="48" stroke="rgb(0 0 0 / .3)" strokeWidth="1.5" /></svg>
        <div className="dig" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38, fontWeight: 800 }}>{sc.score}</div>
      </div>
      <div className="grow" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <h2 style={{ marginBottom: 2 }}>{t('scoreTitle')}</h2>
        {sc.targets != null && <span className="num" style={{ color: 'var(--mu)' }}>{t('scoreTargets')} <bdi dir="ltr">{Math.round(sc.targets * 100)}%</bdi></span>}
        <span className="num" style={{ color: 'var(--mu)' }}>{t('scoreDone')} <bdi dir="ltr">{Math.round(sc.completion * 100)}%</bdi></span>
        {sc.prs > 0 && <span style={{ fontWeight: 700 }}>{sc.prs} {t('newPR')}</span>}
      </div>
    </div>
  );
}
