import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Sheet, useUi, Icon, DayTag } from '../components.jsx';
import { tx, fmtClock } from '../lib/i18n.js';
import { allItems } from '../lib/seed.js';
import { effItem, entryOf, sessionStats, sessionDay } from '../lib/session.js';
import { doneSets, fmtW } from '../lib/targets.js';
import { setText } from './Workout.jsx';
import { scoreColor } from './Summary.jsx';
import TimeCard from './TimeCard.jsx';
import { dayVars } from '../lib/color.js';
import { prEvents } from '../lib/motivation.js';
import Stats from './Stats.jsx';
import { pastVsNow } from '../lib/stats.js';
import { PAST_SOURCES } from '../data/pastRecords.js';

export default function History() {
  const { t, lang, sessions, program } = useStore();
  const ui = useUi();
  const [tab, setTab] = useState('s');
  const [open, setOpen] = useState(null);
  const list = sessions.filter(s => s.status === 'done').sort((a, b) => b.startedAt - a.startedAt);
  const dayOf = (id) => program.days.find(d => d.id === id);
  const dayOfS = (s) => sessionDay(s, program);
  const when = (s) => (s.source === 'sheet' ? t('sheetWeek', { n: s.week }) : new Date(s.startedAt).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'numeric' }));
  const tracked = program.days.flatMap(d => allItems(d).filter(i => ['weighted', 'reps', 'time'].includes(i.kind)).map(i => ({ i, d })));
  const sel = open && sessions.find(s => s.id === open);

  return (
    <div className="screen">
      <h1>{t('histTitle')}</h1>
      <div className="seg2">
        <button className={tab === 's' ? 'on' : ''} onClick={() => setTab('s')}>{t('sessionsTab')}</button>
        <button className={tab === 'st' ? 'on' : ''} onClick={() => setTab('st')}>{t('statsTab')}</button>
        <button className={tab === 'e' ? 'on' : ''} onClick={() => setTab('e')}>{t('exercisesTab')}</button>
        <button className={tab === 'r' ? 'on' : ''} onClick={() => setTab('r')}>{t('recordsTab')}</button>
      </div>
      {tab === 's' && (list.length === 0 ? <div className="empty">{t('noHistory')}</div> : list.map(s => {
        const d = dayOfS(s);
        if (!d) return null;
        const st = sessionStats(s, d);
        return (
          <button key={s.id} className="li" onClick={() => setOpen(s.id)}>
            <DayTag day={d} />
            <span className="grow">
              <span className="t big wrap" style={{ display: 'block' }}>{tx(d.title, lang)}</span>
              <span className="lbl num">{[when(s), s.durationSec ? t('minutes', { n: Math.round(s.durationSec / 60) }) : null, `${st.sets} ${t('sets')}`, s.deload ? t('deloadBadge') : null].filter(Boolean).join(', ')}</span>
            </span>
            {s.score ? <span className="dig" style={{ fontWeight: 800, fontSize: 32, lineHeight: 1, color: scoreColor(s.score) }}>{s.score}</span> : null}
            <Icon name="next" className="flip" style={{ color: 'var(--dim)' }} />
          </button>
        );
      }))}
      {tab === 'r' && <Records when={when} />}
      {tab === 'st' && <Stats />}
      {tab === 'e' && tracked.map(({ i, d }) => (
        <button key={i.id} className="li" onClick={() => ui.open('info', { itemId: i.id, dayId: d.id, tab: 'hist' })}>
          <DayTag day={d} size={34} />
          <span className="grow t wrap exn">{i.name}</span>
          <Icon name="next" className="flip" style={{ color: 'var(--dim)' }} />
        </button>
      ))}
      {sel && (
        <Sheet onClose={() => setOpen(null)} label={t('history')}>
          <div className="row" style={{ gap: 14 }}>{dayOfS(sel) && <DayTag day={dayOfS(sel)} />}<div className="grow"><h2>{tx(dayOfS(sel)?.title, lang)}</h2>
          <div className="lbl num">{when(sel)}{sel.durationSec ? <>, <bdi dir="ltr">{fmtClock(sel.durationSec)}</bdi></> : ''}{sel.rating ? `, ${sel.rating}/5` : ''}</div></div></div>
          {allItems(dayOfS(sel)).map(raw => {
            const it = effItem(raw, sel);
            const e = entryOf(sel, it.id);
            const sets = doneSets(e);
            if (!sets.length && !e.cardio && !e.timer) return null;
            return (
              <div key={it.id} className="row between" style={{ alignItems: 'flex-start', gap: 12 }}>
                <span className="wrap exn" style={{ fontWeight: 700 }}>{it.name}</span>
                <span className="dig wrap" style={{ textAlign: 'end', fontSize: 19, fontWeight: 700, lineHeight: 1.15 }}>
                  {e.cardio ? [e.cardio.min && `${e.cardio.min}′`, e.cardio.km && `${e.cardio.km} km`, e.cardio.hr && `♥${e.cardio.hr}`].filter(Boolean).join(', ') || '✓'
                    : e.timer ? fmtClock(e.timer.seconds) : <bdi dir="ltr">{sets.map(s => setText(it, s)).join(', ')}</bdi>}
                </span>
              </div>
            );
          })}
          {sel.note && <div className="lbl">“{sel.note}”</div>}
          <div style={dayVars(dayOfS(sel)?.color)}><TimeCard session={sel} /></div>
        </Sheet>
      )}
    </div>
  );
}

function PastRecords() {
  const { t, lang, sessions } = useStore();
  const rows = pastVsNow(sessions);
  const fmt = (r, x) => (r.bw ? `${x.reps}` : `${r.added ? '+' : ''}${fmtW(x.w)} × ${x.repsTxt || x.reps}`);
  return (
    <div className="sec" style={{ gap: 14 }}>
      <h2>{t('pastTitle')}</h2>
      <span className="lbl">{t('pastSub')}</span>
      {rows.map(r => (
        <div key={r.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="row between" style={{ gap: 8, alignItems: 'baseline' }}>
            <span className="exn" style={{ fontWeight: 700, fontSize: 17 }}>{r.name}</span>
            {r.pct != null && <span className="dig nw" style={{ fontSize: 24, lineHeight: 1, fontWeight: 800, color: r.pct >= 100 ? 'var(--good)' : 'var(--tx)' }}><bdi dir="ltr">{r.pct}%</bdi></span>}
          </div>
          <div className="pastbar"><div className={r.pct >= 100 ? 'full' : ''} style={{ width: `${Math.min(100, r.pct || 0)}%` }} /></div>
          <span className="lbl">
            {t('pastThen')} <bdi dir="ltr">{fmt(r, r)}{r.note ? ` (${r.note})` : ''}</bdi>, {tx(PAST_SOURCES[r.src], lang)}
            {'. '}{r.best ? <>{t('pastNow')} <bdi dir="ltr">{fmt(r, r.best)}</bdi></> : t('pastNone')}
          </span>
        </div>
      ))}
    </div>
  );
}

function Records({ when }) {
  const { t, program, sessions } = useStore();
  const ev = prEvents(program, sessions);
  return <>
    <PastRecords />
    {!ev.length && <div className="empty">{t('noRecords')}</div>}
    {ev.map((e, i) => (
    <div key={i} className="li" style={{ alignItems: 'flex-start' }}>
      <Icon name="trophy" size={24} style={{ color: 'var(--mu)', marginTop: 2 }} />
      <span className="grow">
        <span className="t wrap exn" style={{ display: 'block' }}>{e.item.name}</span>
        <span className="dig" style={{ display: 'block', fontSize: 20, fontWeight: 700 }}><bdi dir="ltr"><span style={{ color: 'var(--mu)' }}>{setText(e.item, e.prev)} → </span>{setText(e.item, e.set)}</bdi></span>
        <span className="lbl num">{when(e.session)}</span>
      </span>
      {e.gain > 0 && <span className="dig nw" style={{ fontWeight: 800, fontSize: 28, lineHeight: 1 }}><bdi dir="ltr">+{Math.round(e.gain * 100)}%</bdi></span>}
    </div>
    ))}
  </>;
}
