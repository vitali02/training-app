import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Sheet, useUi, Icon, DayTag } from '../components.jsx';
import { tx, fmtClock } from '../lib/i18n.js';
import { allItems } from '../lib/seed.js';
import { effItem, entryOf, sessionStats, sessionDay } from '../lib/session.js';
import { doneSets } from '../lib/targets.js';
import { setText } from './Workout.jsx';
import { scoreColor } from './Summary.jsx';
import { prEvents } from '../lib/motivation.js';
import Stats from './Stats.jsx';

export default function History() {
  const { t, lang, sessions, program } = useStore();
  const ui = useUi();
  const [tab, setTab] = useState('s');
  const [open, setOpen] = useState(null);
  const list = sessions.filter(s => s.status === 'done').sort((a, b) => b.startedAt - a.startedAt);
  const dayOf = (id) => program.days.find(d => d.id === id);
  const dayOfS = (s) => sessionDay(s, program);
  const when = (s) => (s.source === 'sheet' ? t('sheetWeek', { n: s.week }) : new Date(s.startedAt).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }));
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
              <span className="t wrap" style={{ display: 'block' }}>{tx(d.title, lang)}</span>
              <span className="lbl num">{when(s)}{s.durationSec ? ` · ${t('minutes', { n: Math.round(s.durationSec / 60) })}` : ''} · {st.sets} {t('sets')}{s.deload ? ` · ${t('deloadBadge')}` : ''}{s.rating ? ` · ${s.rating}/5` : ''}</span>
            </span>
            {s.score ? <span className="num" style={{ fontWeight: 900, fontSize: 18, color: scoreColor(s.score) }}>{s.score}</span> : null}
            <Icon name="next" className="flip" />
          </button>
        );
      }))}
      {tab === 'r' && <Records when={when} />}
      {tab === 'st' && <Stats />}
      {tab === 'e' && tracked.map(({ i, d }) => (
        <button key={i.id} className="li" onClick={() => ui.open('info', { itemId: i.id, dayId: d.id, tab: 'hist' })}>
          <span className="tag" style={{ background: d.color }}>{d.id}</span>
          <span className="grow t wrap exn">{i.name}</span>
          <Icon name="next" className="flip" />
        </button>
      ))}
      {sel && (
        <Sheet onClose={() => setOpen(null)} label={t('history')}>
          <h2>{sel.dayId} · {tx(dayOfS(sel)?.title, lang)}</h2>
          <div className="lbl num">{when(sel)}{sel.durationSec ? ` · ${fmtClock(sel.durationSec)}` : ''}</div>
          {allItems(dayOfS(sel)).map(raw => {
            const it = effItem(raw, sel);
            const e = entryOf(sel, it.id);
            const sets = doneSets(e);
            if (!sets.length && !e.cardio && !e.timer) return null;
            return (
              <div key={it.id} className="row between" style={{ alignItems: 'flex-start', gap: 12 }}>
                <span className="wrap exn" style={{ fontWeight: 700 }}>{it.name}</span>
                <span className="num lbl wrap" style={{ textAlign: 'end' }}>
                  {e.cardio ? [e.cardio.min && `${e.cardio.min}′`, e.cardio.km && `${e.cardio.km} km`, e.cardio.hr && `♥${e.cardio.hr}`].filter(Boolean).join(' · ') || '✓'
                    : e.timer ? fmtClock(e.timer.seconds) : <bdi dir="ltr">{sets.map(s => setText(it, s)).join(', ')}</bdi>}
                </span>
              </div>
            );
          })}
          {sel.note && <div className="lbl">“{sel.note}”</div>}
        </Sheet>
      )}
    </div>
  );
}

function Records({ when }) {
  const { t, program, sessions } = useStore();
  const ev = prEvents(program, sessions);
  if (!ev.length) return <div className="empty">{t('noRecords')}</div>;
  return ev.map((e, i) => (
    <div key={i} className="li" style={{ alignItems: 'flex-start' }}>
      <span style={{ fontSize: 22 }}>🏆</span>
      <span className="grow">
        <span className="t wrap exn" style={{ display: 'block' }}>{e.item.name}</span>
        <span className="lbl num"><bdi dir="ltr">{setText(e.item, e.prev)} → {setText(e.item, e.set)}</bdi> · {when(e.session)}</span>
      </span>
      {e.gain > 0 && <span className="num nw" style={{ fontWeight: 900, color: 'var(--day)' }}><bdi dir="ltr">+{Math.round(e.gain * 100)}%</bdi></span>}
    </div>
  ));
}
