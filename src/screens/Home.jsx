import { useState } from 'react';
import { useStore, nextDayId, lastDone, queueOrder } from '../store.jsx';
import { estimateMinutes } from '../lib/estimate.js';
import { useUi, Icon, useNow, useSwipe, DayTag, Sheet } from '../components.jsx';
import { tx, fmtClock } from '../lib/i18n.js';
import { allItems, bringOf, stepsOf } from '../lib/seed.js';
import { sessionDay, substitutions, effItem } from '../lib/session.js';
import { computeTarget, itemHistory, warmupLadder } from '../lib/targets.js';
import { targetText } from './Workout.jsx';
import { useStart, OUTDOOR } from './Picker.jsx';
import { wristOn, WRIST_WEEKS } from '../data/wrist.js';
import { autoDeload } from '../lib/deload.js';
import { singleDays } from '../lib/programs.js';
import { weekStats, thenVsNow, prEvents } from '../lib/motivation.js';
import { dayVars } from '../lib/color.js';
import { SkillReadyCards } from './SkillCard.jsx';
import { fmtW } from '../lib/targets.js';

export function relDays(t, ms) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const d1 = new Date(ms); d1.setHours(0, 0, 0, 0);
  const n = Math.round((d0 - d1) / 864e5);
  return n <= 0 ? t('today') : n === 1 ? t('yesterday') : t('daysAgo', { n });
}

export function DayCard({ day, onStart, onPick, compact, picked, queued = true, onReset, deloadAuto, onToggleOutdoor, onWrist, swipe, dots }) {
  const { t, lang, sessions, settings } = useStore();
  const wrist = wristOn(settings);
  const items = allItems(day);
  // Preview: every block except the warm-up, with its exercises (cardio shows its options); max 8 lines
  const MAX = 8;
  let used = 0, hidden = 0;
  const subs = substitutions(day, picked?.equip ?? null, wrist);
  const eff = (it) => effItem(it, { subs });
  const blocks = day.blocks.filter(b => b.items.length && !b.items.every(i => i.warm)).map(b => {
    const lines = b.items.map(eff).flatMap(it => (it.kind === 'cardio'
      ? it.options.map(o => ({ key: it.id + o.id, name: tx(o, lang), he: true }))
      : [{ key: it.id, it }]));
    const room = Math.max(0, MAX - used);
    const shown = lines.slice(0, Math.max(room, used === 0 ? 1 : 0));
    used += shown.length; hidden += lines.length - shown.length;
    return { title: b.title, shown };
  }).filter(b => b.shown.length);
  // outdoor: band alternatives need a band; machine items replaced don't need theirs
  const outdoorBand = Object.values(subs).some(x => x.needs?.includes('bands') || /^Band /.test(x.name || ''));
  const bring = [...new Set([...bringOf(day), ...(outdoorBand ? ['band'] : [])])];
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('ta-preview') !== '0'; } catch { return true; } });
  return (
    <div className="card accent" {...(swipe?.props || {})}
      style={{ ...dayVars(day.color), gap: 14, padding: 18, transform: swipe?.dx ? `translateX(${swipe.dx * 0.5}px)` : undefined, transition: swipe?.dx ? 'none' : 'transform .2s', touchAction: 'pan-y' }}>
      {dots}
      <div className="row" style={{ gap: 14 }}>
        <DayTag day={day} size={56} radius={16} />
        <div className="grow"><div className="wrap" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.15 }}>{tx(day.title, lang)}</div>
          <div style={{ fontSize: 14, color: 'var(--day-soft)', marginTop: 2 }}>{estimateMinutes(day)} {t('min')} · {items.length} {t('exercises')}</div></div>
      </div>
      {/* compact row: outdoor switch chip · equipment to bring · deload */}
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {onToggleOutdoor && (
          <button className="minichip" onClick={onToggleOutdoor} aria-pressed={!!picked?.equip}
            style={picked?.equip ? { background: 'var(--warn)', color: '#0F1114', borderColor: 'var(--warn)' } : null}>
            <Icon name="tree" size={14} stroke={2.6} />{t('outdoorBadge')}{picked?.equip ? ' ✓' : ''}
          </button>
        )}
        {onWrist && (
          <button className="minichip" onClick={onWrist} aria-pressed={wrist}
            style={wrist ? { background: '#6BB8FF', color: '#0F1114', borderColor: '#6BB8FF' } : null}>
            🖐 {t('wristBadge')}{wrist ? ` ✓ ${t('until')} ${new Date(settings.wrist.until).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'numeric' })}` : ''}
          </button>
        )}
        {!onToggleOutdoor && picked?.equip && <span className="minichip" style={{ background: 'var(--warn)', color: '#0F1114', borderColor: 'var(--warn)' }}>{t('outdoorBadge')}</span>}
        {deloadAuto && <span className="minichip" style={{ background: '#6BB8FF', color: '#0F1114', borderColor: '#6BB8FF' }}>{t('deloadBadge')} −10%</span>}
        {bring.length > 0 && <span className="minichip" style={{ color: 'var(--warn)', borderColor: 'var(--warn-line)' }} title={t('bringTitle')}>🎒 {bring.map(b => t('bring_' + b)).join(' · ')}</span>}
      </div>
      {blocks.length > 0 && (
        <button className="row between" style={{ width: '100%', color: 'var(--day-soft)', fontSize: 14, fontWeight: 700, padding: '2px 0' }}
          onClick={() => setOpen(o => { try { localStorage.setItem('ta-preview', o ? '0' : '1'); } catch { /* ignore */ } return !o; })} aria-expanded={open}>
          <span>{open ? t('hidePlan') : t('showPlan')}</span>
          <Icon name="down" size={18} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
        </button>
      )}
      {open && blocks.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--day-line)', paddingTop: 12 }}>
          {blocks.map((b, bi) => (
            <div key={bi} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="lbl" style={{ color: 'var(--day-soft)', fontSize: 12, fontWeight: 700 }}>{tx(b.title, lang)}</span>
              {b.shown.map(line => {
                const it = line.it;
                let name = line.name, right = line.right, warm = false;
                if (it) {
                  if (it.unavailable || it.isAlt) {
                    name = (it.tag ? `${it.tag} · ` : '') + it.name;
                    right = it.unavailable ? (it.wristSkip ? t('wristSkipShort') : t('noEquip')) : it.lo != null && ['reps', 'time'].includes(it.kind) ? `${it.lo}-${it.hi}` : null;
                  } else {
                    const tg = ['weighted', 'reps', 'time'].includes(it.kind) ? computeTarget(it, itemHistory(it.id, sessions), { deload: !!deloadAuto }) : null;
                    name = (it.tag ? `${it.tag} · ` : '') + it.name;
                    right = tg ? targetText(it, tg, t).replace(' kg', '') : null; // only clean targets on the right
                    warm = warmupLadder(it, tg?.w).length > 0;
                  }
                }
                return (
                  <div key={line.key} className="row between" style={{ gap: 12, alignItems: 'baseline' }}>
                    <span className="row" style={{ gap: 6, alignItems: 'baseline', minWidth: 0, flexWrap: 'wrap' }}>
                      <span className={'wrap' + (line.he ? '' : ' exn')} style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
                      {warm && <span className="nw" style={{ fontSize: 12, fontWeight: 700, color: 'var(--day-soft)', border: '1px dashed var(--day-line)', borderRadius: 8, padding: '1px 6px' }}>{t('warmTag')}</span>}
                    </span>
                    {right && <span className="dig" style={{ fontSize: 17, fontWeight: 700, color: 'var(--day-soft)', textAlign: 'end', maxWidth: '45%' }}><bdi dir="ltr">{right}</bdi></span>}
                  </div>
                );
              })}
            </div>
          ))}
          {hidden > 0 && <span className="lbl" style={{ color: 'var(--day-soft)' }}>{t('moreEx', { n: hidden })}</span>}
        </div>
      )}
      {!compact && <button className="btn big" onClick={onStart}>{t('start')}</button>}
      {onReset && <button className="link" style={{ color: 'var(--day-soft)', alignSelf: 'center' }} onClick={onReset}>{t('backToQueue')}</button>}
    </div>
  );
}

export default function Home() {
  const { t, lang, sessions, program, user, active, feedback, picked, setPicked, deloadWeek, deloadSuggest, startDeloadWeek, endDeloadWeek, setSettings } = useStore();
  const ui = useUi();
  const start = useStart();
  const h =new Date().getHours();
  const greet = h < 12 ? t('goodMorning') : h < 18 ? t('goodAfternoon') : t('goodEvening');
  const name = (user?.displayName || '').split(' ')[0];
  const nextId = nextDayId(sessions, queueOrder(program));
  const day = program.days.find(d => d.id === homeDayId(program, sessions, picked)) || null;
  const [wristSheet, setWristSheet] = useState(false);
  const { settings } = useStore();
  const wristNow = wristOn(settings);
  const wristEnded = !!settings.wrist && !wristNow;
  const setWrist = (weeks) => { setSettings({ wrist: weeks ? { until: Math.max(Date.now(), wristNow ? settings.wrist.until : 0) + weeks * 7 * 864e5 } : null }); setWristSheet(false); };
  // Swipe the workout card to browse the program (the queue workout first, then the next ones)
  const order = [...queueOrder(program), ...singleDays(program).map(d => d.id)];
  const showDay = (id) => setPicked(id === nextId && !picked?.equip && picked?.deload == null ? null : { dayId: id, equip: picked?.equip ?? null, deload: picked?.deload ?? null });
  const step = (k) => {
    if (!day) return;
    const i = order.indexOf(day.id);
    const j = i < 0 ? 0 : (i + k + order.length) % order.length;
    showDay(order[j]);
  };
  const swipe = useSwipe({ onNext: () => step(1), onPrev: () => step(-1) });
  const dots = day && order.includes(day.id) && order.length > 1 ? (
    <div className="row" style={{ justifyContent: 'center', gap: 6 }} aria-hidden="true">
      {order.map(id => <span key={id} style={{ width: id === day.id ? 18 : 6, height: 6, borderRadius: 3, background: id === day.id ? 'var(--day)' : 'var(--day-line)', transition: 'width .2s' }} />)}
    </div>
  ) : null;
  const last = lastDone(sessions);
  const lastDay = last && program.days.find(d => d.id === last.dayId);

  // this week (Sun–Sat)
  const wk0 = new Date(); wk0.setHours(0, 0, 0, 0); wk0.setDate(wk0.getDate() - wk0.getDay());
  const week = [...Array(7)].map((_, i) => {
    const d = new Date(wk0); d.setDate(wk0.getDate() + i);
    const s = sessions.find(x => x.status === 'done' && x.source !== 'sheet' && new Date(x.startedAt).toDateString() === d.toDateString());
    return { d, s, today: d.toDateString() === new Date().toDateString() };
  });
  const dayFmt = new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'narrow' });
  const dateFmt = new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="screen">
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="grow">
          <div className="lbl">{dateFmt.format(new Date())}</div>
          <h1 style={{ marginTop: 2 }}>{greet}{name ? `, ${name}` : ''}</h1>
        </div>
        <button className="ib" aria-label={t('settings')} onClick={() => ui.setTab('settings')}><Icon name="gear" /></button>
      </div>

      <WeekGoal />

      <div className="week">
        {week.map(({ d, s, today }) => {
          const dd = s && program.days.find(x => x.id === s.dayId);
          return (
            <div key={d.toISOString()} className={today ? 'today' : ''}>
              <div className="lbl" style={today ? { color: 'var(--day)' } : null}>{dayFmt.format(d)}</div>
              {dd ? <div className="d" style={{ background: dd.color }}>{dd.id}</div> : <div style={{ fontSize: 13, color: 'var(--dim)', marginTop: 4 }}>·</div>}
            </div>
          );
        })}
      </div>

      {deloadWeek && !active && (
        <div className="card" style={{ background: '#16222E', border: '1px solid #2B4A66', gap: 8 }}>
          <div className="row between"><span style={{ fontWeight: 800, color: '#6BB8FF' }}>{t('deloadWeekOn')}</span>
            <span className="num" style={{ fontWeight: 800, color: '#6BB8FF' }}><bdi dir="ltr">{deloadWeek.done}/{deloadWeek.total}</bdi></span></div>
          <div className="segs">{deloadWeek.program.dayIds.map(id => <div key={id} className={deloadWeek.remaining.includes(id) ? '' : 'd'} style={deloadWeek.remaining.includes(id) ? null : { background: '#6BB8FF' }} />)}</div>
          <span className="lbl">{t('deloadWeekSub')}</span>
          <button className="link" style={{ alignSelf: 'flex-start', color: 'var(--mu)' }} onClick={endDeloadWeek}>{t('deloadWeekEnd')}</button>
        </div>
      )}
      {deloadSuggest && !active && (
        <div className="card" style={{ background: '#16222E', border: '1px solid #2B4A66', gap: 10 }}>
          <span style={{ fontWeight: 800, color: '#6BB8FF' }}>{t('deloadSuggestTitle')}</span>
          <span style={{ fontSize: 14 }}>{deloadSuggest.reason === 'weeks' ? t('deloadSuggestWeeks', { n: deloadSuggest.weeks }) : t('deloadSuggestStall', { x: deloadSuggest.items.join(', ') })}</span>
          <div className="grid2">
            <button className="btn" style={{ background: '#6BB8FF', height: 46, fontSize: 15 }} onClick={() => startDeloadWeek(program.activeProgram)}>{t('deloadWeekStart')}</button>
            <button className="btn ghost" style={{ minHeight: 46 }} onClick={() => setSettings({ deloadSnoozeUntil: Date.now() + 7 * 864e5 })}>{t('notNow')}</button>
          </div>
        </div>
      )}
      {wristEnded && !active && (
        <div className="card" style={{ background: '#16222E', border: '1px solid #2B4A66', gap: 10 }}>
          <span style={{ fontWeight: 800, color: '#6BB8FF' }}>🖐 {t('wristEndedTitle')}</span>
          <span style={{ fontSize: 14 }}>{t('wristEndedSub')}</span>
          <div className="grid2">
            <button className="btn ghost" style={{ minHeight: 46 }} onClick={() => setWrist(1)}>{t('wristMore')}</button>
            <button className="btn" style={{ background: '#6BB8FF', height: 46, fontSize: 15 }} onClick={() => setWrist(0)}>{t('wristBack')}</button>
          </div>
        </div>
      )}
      {wristSheet && (
        <Sheet onClose={() => setWristSheet(false)} label={t('wristTitle')}>
          <h2>🖐 {t('wristTitle')}</h2>
          <span className="lbl">{t('wristSub')}</span>
          {wristNow ? <>
            <button className="btn ghost" onClick={() => setWrist(1)}>{t('wristMore')}</button>
            <button className="btn" style={{ background: '#6BB8FF' }} onClick={() => setWrist(0)}>{t('wristOff')}</button>
          </> : <>
            <button className="btn" style={{ background: '#6BB8FF' }} onClick={() => setWrist(WRIST_WEEKS)}>{t('wristOn', { n: WRIST_WEEKS })}</button>
            <button className="btn ghost" onClick={() => setWrist(2)}>{t('wristOn', { n: 2 })}</button>
          </>}
        </Sheet>
      )}
      <div style={{ flex: 1, minHeight: 4 }} />
      {active ? (
        <ActiveCard onOpen={() => ui.open('workout')} />
      ) : (
        !day ? (
          <div className="card accent" style={{ alignItems: 'stretch' }}>
            <span style={{ fontWeight: 700, color: 'var(--day-soft)' }}>{t('noQueue')}</span>
            <button className="btn big" onClick={() => ui.open('picker')}>{t('pickTitle')}</button>
          </div>
        ) :
        <DayCard day={day} picked={picked} queued={!picked} swipe={swipe} dots={dots}
          onStart={() => { if (start(day.id, { equip: picked?.equip ?? null, deload: picked?.deload ?? undefined })) { setPicked(null); ui.open('workout'); } }}
          deloadAuto={picked?.deload ?? autoDeload(deloadWeek, day.id)}
          onPick={() => ui.open('picker')} onReset={picked ? () => setPicked(null) : null}
          onWrist={() => setWristSheet(true)}
          onToggleOutdoor={() => {
            const next = { dayId: day.id, equip: picked?.equip ? null : OUTDOOR, deload: picked?.deload ?? null };
            setPicked(next.dayId === nextId && !next.equip && next.deload == null ? null : next);
          }} />
      )}
      <div style={{ flex: 1, minHeight: 4 }} />
      <SkillReadyCards />
      <Highlights />
      {lastDay && <div className="lbl">{t('last')}: {lastDay.id} · {tx(lastDay.title, lang)} · {relDays(t, last.startedAt)}{last.score ? ` · ${t('scoreShort')} ${last.score}` : ''}</div>}

      <button className="li" onClick={() => ui.open('timer', {})}><Icon name="timer" /><span className="t grow">{t('timerOnly')}</span><span className="lbl">EMOM · AMRAP · Tabata</span></button>
    </div>
  );
}

function ActiveCard({ onOpen }) {
  const { t, lang, active, program } = useStore();
  const now = useNow(500);
  const day = sessionDay(active, program);
  const steps = stepsOf(day);
  const step = steps[Math.min(active.cursor.step, steps.length - 1)];
  const cur = step?.items[Math.min(active.cursor.sub || 0, step.items.length - 1)];
  const rest = active.rest ? (active.rest.endsAt - now) / 1000 : null;
  return (
    <div className="card accent" style={{ ...dayVars(day.color), gap: 14, padding: 18 }}>
      <div className="row between"><span className="lbl" style={{ color: 'var(--day-soft)' }}>{t('inProgress')}</span>
        <span className="num" style={{ fontWeight: 800, color: 'var(--day)' }}><bdi dir="ltr">{fmtClock((now - active.startedAt) / 1000)}</bdi></span></div>
      <div className="row" style={{ gap: 14 }}>
        <DayTag day={day} size={56} radius={16} />
        <div className="grow"><div className="wrap" style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.15 }}>{tx(day.title, lang)}</div>
          {cur && <div className="wrap exn" style={{ fontSize: 15, color: 'var(--day-soft)', marginTop: 2 }}>{cur.name}</div>}</div>
      </div>
      {rest != null && rest > 0 && <div className="row between" style={{ fontWeight: 800 }}><span>{t('restTitle')}</span><span className="num" style={{ color: 'var(--day)', fontSize: 22 }}><bdi dir="ltr">{fmtClock(rest)}</bdi></span></div>}
      <button className="btn big" onClick={onOpen}>{t('resume')}</button>
    </div>
  );
}

function WeekGoal() {
  const { t, sessions, settings } = useStore();
  const w = weekStats(sessions, settings.weeklyGoal || 4);
  const frac = Math.min(1, w.done / w.goal);
  const c = 2 * Math.PI * 22;
  const met = w.done >= w.goal;
  return (
    <div className="row" style={{ gap: 14 }}>
      <div style={{ position: 'relative', width: 56, height: 56, minWidth: 56 }}>
        <svg viewBox="0 0 56 56" width="56" height="56"><circle cx="28" cy="28" r="22" fill="none" stroke="var(--s2)" strokeWidth="6" />
          <circle cx="28" cy="28" r="22" fill="none" stroke="var(--day)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 28 28)" /></svg>
        <div className="num" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 16 }}><bdi dir="ltr">{w.done}/{w.goal}</bdi></div>
      </div>
      <div className="grow">
        <div style={{ fontWeight: 800, fontSize: 16 }}>{met ? t('weekGoalMet') : t('weekGoalLeft', { n: w.goal - w.done })}</div>
        <div className="lbl">{w.streak > 0 ? t('weekStreak', { n: w.streak }) : t('weekStreakStart')}</div>
      </div>
    </div>
  );
}

// Two small cards that fill the bottom of Home: the latest record and the biggest gain in ~4 weeks
function Highlights() {
  const { t, program, sessions, lang } = useStore();
  const pr = prEvents(program, sessions)[0];
  const gain = thenVsNow(program, sessions, { max: 1 })[0];
  if (!pr && !gain) return null;
  const txt = (it, s) => (it.kind === 'weighted' ? `${it.load === 'added' ? '+' : ''}${fmtW(s.w)} × ${s.reps}` : it.kind === 'time' ? `${s.sec} s` : `× ${s.reps}`);
  const when = (s) => (s.source === 'sheet' ? t('weekN', { n: s.week }) : new Date(s.startedAt).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'short' }));
  const Card = ({ icon, color, label, sub, name, value }) => (
    <div className="card" style={{ padding: 12, gap: 2, minWidth: 0 }}>
      <div className="row" style={{ gap: 6 }}><Icon name={icon} size={18} style={{ color }} /><span className="lbl nw">{label}</span></div>
      <span className="exn wrap" style={{ fontWeight: 800, fontSize: 15, marginTop: 4 }}>{name}</span>
      <div className="row between" style={{ gap: 6, alignItems: 'baseline' }}>
        <span className="dig nw" style={{ fontSize: 26, fontWeight: 700 }}><bdi dir="ltr">{value}</bdi></span>
        <span className="lbl nw" style={{ fontSize: 12 }}>{sub}</span>
      </div>
    </div>
  );
  const cards = [
    pr && <Card key="pr" icon="trophy" color="var(--warn)" label={t('lastRecord')} sub={when(pr.session)} name={pr.item.name} value={txt(pr.item, pr.set)} />,
    gain && <Card key="g" icon="trend" color="#6BB8FF" label={t('progressTitle')} sub={gain.then.session.source === 'sheet' ? t('sinceSheet') : t('weeksAgo', { n: gain.weeks })} name={gain.item.name} value={`+${Math.round(gain.gain * 100)}%`} />
  ].filter(Boolean);
  return <div className={cards.length > 1 ? 'grid2' : ''} style={cards.length > 1 ? null : { display: 'flex', flexDirection: 'column' }}>{cards}</div>;
}

// The workout shown on Home (and started by the center button): the chosen one, else the next in the queue
export function homeDayId(program, sessions, picked) {
  return program.days.some(d => d.id === picked?.dayId) ? picked.dayId : nextDayId(sessions, queueOrder(program));
}
