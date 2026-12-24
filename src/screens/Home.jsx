import { useRef, useState } from 'react';
import { useStore, nextDayId, lastDone, queueOrder } from '../store.jsx';
import { estimateMinutes } from '../lib/estimate.js';
import { useUi, Icon, useNow, useSwipe, BigPlate, Rx, useThemeColor } from '../components.jsx';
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
import { dayVars, plate } from '../lib/color.js';
import { SkillReadyCards } from './SkillCard.jsx';
import { fmtW } from '../lib/targets.js';

export function relDays(t, ms) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const d1 = new Date(ms); d1.setHours(0, 0, 0, 0);
  const n = Math.round((d0 - d1) / 864e5);
  return n <= 0 ? t('today') : n === 1 ? t('yesterday') : t('daysAgo', { n });
}

// "PUSH + Handstand" → a big first word and a smaller second line
function splitTitle(x) {
  const m = x.match(/^(.+?) (\+|–|-|&) (.+)$/);
  return m ? [m[1], /[+&]/.test(m[2]) ? `${m[2]} ${m[3]}` : m[3]] : [x, null];
}
function HeroTitle({ title }) {
  const [main, rest] = splitTitle(title);
  // the longest word fills the space beside the plate, never breaks
  const em = (w) => [...w].reduce((a, c) => a + (/[WM@]/.test(c) ? 0.7 : /[ILJ1ויזן׳']/.test(c) ? 0.34 : /[a-z]/.test(c) ? 0.45 : 0.52), 0);
  const size = Math.max(30, Math.min(main.length > 12 ? 44 : 72, Math.floor(164 / Math.max(...main.split(/\s+/).map(em)))));
  return (
    <h1 className="htitle"><span className="m" style={{ fontSize: size }}>{main}</span>{rest && <span className="r"><bdi>{rest}</bdi></span>}</h1>
  );
}

const dayMonth = (ts, lang) => new Date(ts).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'numeric' });

// The next workout, on its own color from edge to edge. Swipe to roll to the next one.
function Hero({ day, top, picked, swipe, dots, turn, onStart, onReset, deloadAuto, onToggleOutdoor }) {
  const { t, lang, settings } = useStore();
  const wrist = wristOn(settings);
  const subs = substitutions(day, picked?.equip ?? null, wrist);
  // outdoor: band alternatives need a band; machine items replaced don't need theirs
  const outdoorBand = Object.values(subs).some(x => x.needs?.includes('bands') || /^Band /.test(x.name || ''));
  const bring = [...new Set([...bringOf(day), ...(outdoorBand ? ['band'] : [])])];
  return (
    <div className="hero slab" {...swipe.props} style={dayVars(day.color)}>
      {top}
      <div className="herogrid" style={{ transform: swipe.dx ? `translateX(${swipe.dx * 0.35}px)` : undefined, transition: swipe.dx ? 'none' : 'transform .25s' }}>
        <div>
          <HeroTitle title={tx(day.title, lang)} />
          <div className="slabnote" style={{ marginTop: 8 }}>{allItems(day).length} {t('exercises')}</div>
        </div>
        <BigPlate value={estimateMinutes(day)} unit={t('min')} dx={swipe.dx} turn={turn} rtl={lang === 'he'} />
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        <button className={'minichip' + (picked?.equip ? ' on' : '')} onClick={onToggleOutdoor} aria-pressed={!!picked?.equip}>
          <Icon name="tree" size={16} />{t('outdoorBadge')}{picked?.equip ? ' ✓' : ''}
        </button>
        {wrist && <span className="minichip on">{t('wristBadge')} {t('until')} {dayMonth(settings.wrist.until, lang)}</span>}
        {deloadAuto && <span className="minichip on">{t('deloadBadge')} −10%</span>}
        {bring.length > 0 && <span className="minichip" title={t('bringTitle')} style={{ whiteSpace: 'normal' }}>{t('bringTitle')}: {bring.map(b => t('bring_' + b)).join(', ')}</span>}
      </div>
      <button className="btn big" onClick={onStart}>{t('start')}</button>
      {onReset && <button className="link" style={{ color: 'var(--ink)', alignSelf: 'center' }} onClick={onReset}>{t('backToQueue')}</button>}
      {dots}
    </div>
  );
}

// What is in the workout: every block except the warm-up, with today's targets; max 8 lines
function Preview({ day, picked, deloadAuto }) {
  const { t, lang, sessions, settings } = useStore();
  const MAX = 8;
  let used = 0, hidden = 0;
  const subs = substitutions(day, picked?.equip ?? null, wristOn(settings));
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
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('ta-preview') !== '0'; } catch { return true; } });
  if (!blocks.length) return null;
  return (
    <div className="exlist" style={dayVars(day.color)}>
      <button className="row between" style={{ width: '100%', minHeight: 44 }} aria-expanded={open}
        onClick={() => setOpen(o => { try { localStorage.setItem('ta-preview', o ? '0' : '1'); } catch { /* ignore */ } return !o; })}>
        <h2>{t('todayPlan')}</h2>
        <Icon name="down" size={22} style={{ color: 'var(--mu)', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {open && blocks.map((b, bi) => (
        <div key={bi}>
          <div className="bt">{tx(b.title, lang)}</div>
          {b.shown.map(line => {
            const it = line.it;
            let name = line.name, right = null, warm = false;
            if (it) {
              name = (it.tag ? `${it.tag} ` : '') + it.name;
              if (it.unavailable || it.isAlt) {
                right = it.unavailable ? (it.wristSkip ? t('wristSkipShort') : t('noEquip')) : it.lo != null && ['reps', 'time'].includes(it.kind) ? `${it.lo}-${it.hi}` : null;
              } else {
                const tg = ['weighted', 'reps', 'time'].includes(it.kind) ? computeTarget(it, itemHistory(it.id, sessions), { deload: !!deloadAuto }) : null;
                right = tg ? targetText(it, tg, t).replace(' kg', '') : null; // only clean targets on the side
                const first = it.ramp?.after && allItems(day).find(x => x.id === it.ramp.after);
                const prior = first ? computeTarget(first, itemHistory(first.id, sessions), { deload: !!deloadAuto }).w : null;
                warm = warmupLadder(it, tg?.w, { prior }).length > 0;
              }
            }
            return (
              <div key={line.key} className="ln">
                <span className="row" style={{ alignItems: 'baseline', gap: 8, minWidth: 0 }}><span className={'nm wrap' + (line.he ? '' : ' exn')}>{name}</span>{warm && <span className="lbl nw">{t('warmTag')}</span>}</span>
                {right && <span className="tg"><Rx text={right} /></span>}
              </div>
            );
          })}
        </div>
      ))}
      {open && hidden > 0 && <span className="lbl" style={{ paddingTop: 6 }}>{t('moreEx', { n: hidden })}</span>}
    </div>
  );
}

// This week as a barbell: each finished workout is a plate on its day
function WeekBar() {
  const { t, lang, sessions, program, settings } = useStore();
  const w = weekStats(sessions, settings.weeklyGoal || 4);
  const wk0 = new Date(); wk0.setHours(0, 0, 0, 0); wk0.setDate(wk0.getDate() - wk0.getDay());
  const fmt = new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'narrow' });
  const today = new Date().toDateString();
  const week = [...Array(7)].map((_, i) => {
    const d = new Date(wk0); d.setDate(wk0.getDate() + i);
    const ds = sessions.filter(x => x.status === 'done' && x.source !== 'sheet' && new Date(x.startedAt).toDateString() === d.toDateString())
      .map(x => program.days.find(k => k.id === x.dayId)).filter(Boolean).slice(0, 2);
    return { d, ds, now: d.toDateString() === today };
  });
  return (
    <div className="sec">
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <h2>{w.done >= w.goal ? t('weekGoalMet') : t('weekGoalLeft', { n: w.goal - w.done })}</h2>
        <span className="dig nw" style={{ fontSize: 27, fontWeight: 800 }}><bdi dir="ltr">{w.done}/{w.goal}</bdi></span>
      </div>
      <div className="weekbar">
        {week.map(({ d, ds, now }) => (
          <div key={d.toISOString()} className={'c' + (now ? ' now' : '')}>
            <div className="slot">
              {ds.map((x, i) => <span key={i} className={'pl' + (ds.length > 1 ? ' two' : '')} style={{ background: plate(x.color) }}>{x.id}</span>)}
              {!ds.length && now && <span className="pl today" />}
            </div>
            <span className="d">{fmt.format(d)}</span>
          </div>
        ))}
      </div>
      <span className="lbl">{w.streak === 1 ? t('weekStreak1') : w.streak > 0 ? t('weekStreak', { n: w.streak }) : t('weekStreakStart')}</span>
    </div>
  );
}

export default function Home() {
  const { t, lang, sessions, program, user, active, feedback, picked, setPicked, deloadWeek, deloadSuggest, startDeloadWeek, endDeloadWeek, setSettings } = useStore();
  const ui = useUi();
  const start = useStart();
  const h = new Date().getHours();
  const greet = h < 12 ? t('goodMorning') : h < 18 ? t('goodAfternoon') : t('goodEvening');
  const name = (user?.displayName || '').split(' ')[0];
  const nextId = nextDayId(sessions, queueOrder(program));
  const day = program.days.find(d => d.id === homeDayId(program, sessions, picked)) || null;
  const { settings } = useStore();
  const wristNow = wristOn(settings);
  const wristEnded = !!settings.wrist && !wristNow;
  const setWrist = (weeks) => setSettings({ wrist: weeks ? { until: Math.max(Date.now(), wristNow ? settings.wrist.until : 0) + weeks * 7 * 864e5 } : null });
  // Swipe the workout card to browse the program (the queue workout first, then the next ones)
  const order = [...queueOrder(program), ...singleDays(program).map(d => d.id)];
  const showDay = (id) => setPicked(id === nextId && !picked?.equip && picked?.deload == null ? null : { dayId: id, equip: picked?.equip ?? null, deload: picked?.deload ?? null });
  const turn = useRef(0); // the plate keeps rolling the way you swipe
  const step = (k) => {
    if (!day) return;
    turn.current += (document.documentElement.dir === 'rtl' ? 1 : -1) * k;
    const i = order.indexOf(day.id);
    const j = i < 0 ? 0 : (i + k + order.length) % order.length;
    showDay(order[j]);
  };
  const swipe = useSwipe({ onNext: () => step(1), onPrev: () => step(-1) });
  const dots = day && order.includes(day.id) && order.length > 1
    ? <div className="dots" aria-hidden="true">{order.map(id => <i key={id} className={id === day.id ? 'on' : ''} />)}</div> : null;
  const last = lastDone(sessions);
  const lastDay = last && program.days.find(d => d.id === last.dayId);

  const dateFmt = new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  const slabDay = active ? sessionDay(active, program) : day;
  useThemeColor(slabDay?.color);
  const top = (
    <div className="row between htop">
      <div className="grow">
        <div style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.2 }}>{greet}{name ? `, ${name}` : ''}</div>
        <div className="lbl">{dateFmt.format(new Date())}</div>
      </div>
      <button className="ib" aria-label={t('settings')} onClick={() => ui.setTab('settings')}><Icon name="gear" /></button>
    </div>
  );
  const deloadAuto = day && (picked?.deload ?? autoDeload(deloadWeek, day.id));

  return (
    <div className="screen" style={{ gap: 22 }}>
      {active ? <ActiveCard top={top} onOpen={() => ui.open('workout')} /> : !day ? (
        <div className="hero slab">
          {top}
          <h1>{t('noQueue')}</h1>
          <button className="btn big" onClick={() => ui.open('picker')}>{t('pickTitle')}</button>
        </div>
      ) : (
        <Hero day={day} top={top} picked={picked} swipe={swipe} dots={dots} turn={turn.current} deloadAuto={deloadAuto}
          onStart={() => { if (start(day.id, { equip: picked?.equip ?? null, deload: picked?.deload ?? undefined })) { setPicked(null); ui.open('workout'); } }}
          onReset={picked ? () => setPicked(null) : null}
          onToggleOutdoor={() => {
            const next = { dayId: day.id, equip: picked?.equip ? null : OUTDOOR, deload: picked?.deload ?? null };
            setPicked(next.dayId === nextId && !next.equip && next.deload == null ? null : next);
          }} />
      )}

      <WeekBar />

      {deloadWeek && !active && (
        <div className="card">
          <div className="row between"><h2>{t('deloadWeekOn')}</h2>
            <span className="dig" style={{ fontWeight: 800, fontSize: 24 }}><bdi dir="ltr">{deloadWeek.done}/{deloadWeek.total}</bdi></span></div>
          <div className="segs" style={{ flex: 'none' }}>{deloadWeek.program.dayIds.map(id => <div key={id} className={deloadWeek.remaining.includes(id) ? '' : 'd'} />)}</div>
          <span className="lbl">{t('deloadWeekSub')}</span>
          <button className="link" style={{ alignSelf: 'flex-start' }} onClick={endDeloadWeek}>{t('deloadWeekEnd')}</button>
        </div>
      )}
      {deloadSuggest && !active && (
        <div className="card">
          <h2>{t('deloadSuggestTitle')}</h2>
          <span>{deloadSuggest.reason === 'weeks' ? t('deloadSuggestWeeks', { n: deloadSuggest.weeks }) : t('deloadSuggestStall', { x: deloadSuggest.items.join(', ') })}</span>
          <div className="grid2">
            <button className="btn" style={{ height: 50, fontSize: 19 }} onClick={() => startDeloadWeek(program.activeProgram)}>{t('deloadWeekStart')}</button>
            <button className="btn ghost" onClick={() => setSettings({ deloadSnoozeUntil: Date.now() + 7 * 864e5 })}>{t('notNow')}</button>
          </div>
        </div>
      )}
      {wristEnded && !active && (
        <div className="card">
          <h2>{t('wristEndedTitle')}</h2>
          <span>{t('wristEndedSub')}</span>
          <div className="grid2">
            <button className="btn" style={{ height: 50, fontSize: 19 }} onClick={() => setWrist(0)}>{t('wristBack')}</button>
            <button className="btn ghost" onClick={() => setWrist(1)}>{t('wristMore')}</button>
          </div>
        </div>
      )}
      {!active && day && <Preview day={day} picked={picked} deloadAuto={deloadAuto} />}
      <SkillReadyCards />
      <Highlights />
      {lastDay && <div className="lbl">{t('last')}: {tx(lastDay.title, lang)}, {relDays(t, last.startedAt)}{last.score ? `, ${t('scoreShort')} ${last.score}` : ''}</div>}
      <button className="btn ghost" style={{ justifyContent: 'flex-start', paddingInline: 16, minHeight: 58 }} onClick={() => ui.open('timer', {})}>
        <Icon name="timer" /><span className="grow" style={{ textAlign: 'start' }}>{t('timerOnly')}</span><span className="lbl" style={{ fontFamily: 'var(--body)' }}>EMOM, AMRAP, Tabata</span></button>
    </div>
  );
}

function ActiveCard({ top, onOpen }) {
  const { t, lang, active, program } = useStore();
  const now = useNow(500);
  const day = sessionDay(active, program);
  const steps = stepsOf(day);
  const step = steps[Math.min(active.cursor.step, steps.length - 1)];
  const cur = step?.items[Math.min(active.cursor.sub || 0, step.items.length - 1)];
  const rest = active.rest ? (active.rest.endsAt - now) / 1000 : null;
  const resting = rest != null && rest > 0;
  return (
    <div className="hero slab" style={dayVars(day.color)}>
      {top}
      <div>
        <div className="slabnote">{t('inProgress')}</div>
        <div className="row between" style={{ alignItems: 'flex-end', gap: 14, marginTop: 4 }}>
          <div className="grow"><HeroTitle title={tx(day.title, lang)} /></div>
          <span className="dig" style={{ fontWeight: 800, fontSize: 72, lineHeight: .84 }}><bdi dir="ltr">{fmtClock(resting ? rest : (now - active.startedAt) / 1000)}</bdi></span>
        </div>
        <div className="row between slabnote" style={{ marginTop: 8 }}><span className="wrap exn">{cur?.name}</span>{resting && <span className="nw">{t('restTitle')}</span>}</div>
      </div>
      <button className="btn big" onClick={onOpen}>{t('resume')}</button>
    </div>
  );
}

// The latest record and the biggest gain in ~4 weeks
function Highlights() {
  const { t, program, sessions, lang } = useStore();
  const pr = prEvents(program, sessions)[0];
  const gain = thenVsNow(program, sessions, { max: 1 })[0];
  if (!pr && !gain) return null;
  const txt = (it, s) => (it.kind === 'weighted' ? `${it.load === 'added' ? '+' : ''}${fmtW(s.w)} × ${s.reps}` : it.kind === 'time' ? `${s.sec} s` : `× ${s.reps}`);
  const when = (s) => (s.source === 'sheet' ? t('weekN', { n: s.week }) : new Date(s.startedAt).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'short' }));
  const Fact = ({ label, sub, name, value }) => (
    <div className="fact">
      <span className="lbl">{label}</span>
      <span className="v"><bdi dir="ltr">{value}</bdi></span>
      <span className="n exn wrap">{name}</span>
      <span className="lbl">{sub}</span>
    </div>
  );
  return (
    <div className="two">
      {pr && <Fact label={t('lastRecord')} sub={when(pr.session)} name={pr.item.name} value={txt(pr.item, pr.set)} />}
      {gain && <Fact label={t('progressTitle')} sub={gain.then.session.source === 'sheet' ? t('sinceSheet') : t('weeksAgo', { n: gain.weeks })} name={gain.item.name} value={`+${Math.round(gain.gain * 100)}%`} />}
    </div>
  );
}

// The workout shown on Home (and started by the center button): the chosen one, else the next in the queue
export function homeDayId(program, sessions, picked) {
  return program.days.some(d => d.id === picked?.dayId) ? picked.dayId : nextDayId(sessions, queueOrder(program));
}
