import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { swapOptions, swapInSession, unswap, swapInProgram } from '../lib/swap.js';
import { MUSCLE_NAMES } from '../data/muscles.js';

const SwapCtx = createContext(null);
import { useStore } from '../store.jsx';
import { Icon, Sheet, Stepper, Ring, useNow, useUi, useBack, useSwipe, MuscleMap, useWakeLock } from '../components.jsx';
import { musclesOf } from '../data/muscles.js';
import { ladderOf } from '../data/skills.js';
import { isHandstand, HANDSTAND_RULES } from '../data/handstand.js';
import { howtoFor } from '../data/howto/index.js';
import { goalText } from './SkillCard.jsx';
import { tx, fmtClock, isSetsRx } from '../lib/i18n.js';
import { dayVars } from '../lib/color.js';
import { vibrate } from '../lib/sound.js';
import { stepsOf } from '../lib/seed.js';
import { fmtW, warmupLadder, itemHistory } from '../lib/targets.js';
import {
  effItem, entryOf, finishSet, completeWarm, finishRamp, restFactor, skipRamp, completeItem, asPlanned, skipStep, goTo, itemDone, stepDone, targetSets,
  anyLogged, setDeload, editSet
} from '../lib/session.js';
import { sessionDay } from '../lib/session.js';
import { signal } from '../lib/sound.js';
import { describe } from '../lib/timerEngine.js';

const sideTxt = (it, t) => (it.side ? ` · ${t('sideNote')}` : '');

export function targetText(item, tg, t) {
  if (!tg) return '';
  if (item.kind === 'weighted') {
    const unit = item.load === 'added' ? '+' : '';
    if (tg.w == null) return `${tg.lo}-${tg.hi} ${t('reps')}`;
    if (item.load === 'added' && !tg.w) return `BW × ${tg.reps}`;
    return `${unit}${fmtW(tg.w)} kg × ${tg.reps}`;
  }
  if (item.kind === 'reps') return `${tg.reps} ${t('reps')}`;
  if (item.kind === 'time') return `${tg.sec} s`;
  return '';
}

export function setText(item, s) {
  if (!s) return '—';
  if (item.kind === 'weighted') return item.load === 'added' && !s.w ? `BW × ${s.reps ?? '—'}` : `${item.load === 'added' ? '+' : ''}${fmtW(s.w)} × ${s.reps ?? '—'}`;
  if (item.kind === 'reps') return `× ${s.reps}`;
  if (item.kind === 'time') return `${s.sec} s`;
  return '✓';
}

// Countdown with "get ready". Per side: side 1 → wait for me → (I tap) get ready → side 2.
// Each side counts only its own time – the get-ready seconds are separate.
function useSideTimer(dur, side, onEnd) {
  const store = useStore();
  const [st, setSt] = useState(null); // { phase: 'prep' | 'run' | 'wait', side: 1 | 2, at }
  useWakeLock(st != null);
  const now = useNow(200, st != null && st.phase !== 'wait');
  const left = !st ? 0 : st.phase === 'prep' ? PREP_MS / 1000 - (now - st.at) / 1000 : st.phase === 'run' ? dur - (now - st.at) / 1000 : 0;
  const ticked = useRef(null);
  useEffect(() => {
    if (!st || st.phase === 'wait') return;
    const m = { muted: store.settings.muted, vib: store.settings.vib !== false };
    if (st.phase === 'prep' && left <= 0) { signal('phase', m); setSt({ phase: 'run', side: st.side, at: st.at + PREP_MS }); return; }
    if (st.phase === 'run' && left <= 0) {
      signal('end', m);
      if (side && st.side === 1) setSt({ phase: 'wait', side: 2 });
      else { setSt(null); onEnd(); }
      return;
    }
    const key = st.phase + st.side + Math.ceil(left);
    if (ticked.current === key) return;
    ticked.current = key;
    if (st.phase === 'prep' || Math.ceil(left) <= 3) signal('tick', { muted: m.muted });
  }, [now, st]);
  const go = (n) => { ticked.current = null; setSt({ phase: 'prep', side: n, at: Date.now() }); };
  return { st, left, start: () => go(1), next: () => go(2), stop: () => setSt(null) };
}

function SideTimerView({ timer, dur, side, t }) {
  const { st, left } = timer;
  const sideLbl = side && st ? <div className="lbl" style={{ fontWeight: 800, fontSize: 15 }}>{t('sideN', { n: st.side })}</div> : null;
  if (st?.phase === 'prep') return (
    <div style={{ textAlign: 'center' }}>{sideLbl}<GetReady n={Math.ceil(left)} t={t} /><button className="btn ghost" onClick={timer.stop}>{t('cancel')}</button></div>
  );
  if (st?.phase === 'run') return (
    <div style={{ textAlign: 'center' }}>
      {sideLbl}
      <div className="dig" style={{ fontSize: 96, fontWeight: 800, color: 'var(--day)' }}>{fmtClock(Math.max(0, Math.ceil(left)))}</div>
      <button className="btn ghost" onClick={timer.stop}>{t('stop')}</button>
    </div>
  );
  if (st?.phase === 'wait') return (
    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontWeight: 800, fontSize: 18 }}>✓ {t('side1Done')}</div>
      <button className="btn dark" onClick={timer.next}><Icon name="timer" />{t('startSide2', { t: fmtClock(dur) })}</button>
      <button className="link" style={{ alignSelf: 'center', minHeight: 40 }} onClick={timer.stop}>{t('cancel')}</button>
    </div>
  );
  return <button className="btn dark" onClick={timer.start}><Icon name="timer" />{t('startTimer', { t: fmtClock(dur) + (side ? ' × 2' : '') })}</button>;
}

// The key technique cues of an exercise, shown as it starts
function CueSheet({ item, t, lang, onClose, onMore, onHide }) {
  const hw = howtoFor(item);
  const h = hw && (hw[lang] || hw.en);
  if (!h) return null;
  return (
    <Sheet onClose={onClose} label={item.name}>
      <span className="lbl">{t('cueTitle')}</span>
      <h2 className="exn" style={{ margin: 0 }}>{item.name}</h2>
      {isHandstand(item) && <HandstandRules lang={lang} />}
      <ul className="cuelist">
        {h.cues.map((x, i) => <li key={i} className="ok">{x}</li>)}
        {h.err.slice(0, 2).map((x, i) => <li key={'e' + i} className="no">{x}</li>)}
      </ul>
      {h.breath && <div className="lbl" style={{ fontSize: 14 }}>≋ {h.breath}</div>}
      <button className="btn" style={{ background: 'var(--tx)', color: '#0F1114' }} onClick={onClose}>{t('cueGot')}</button>
      <div className="row between">
        <button className="link" onClick={onMore}>{t('howTo')}</button>
        <button className="link" onClick={onHide}>{t('cueHide')}</button>
      </div>
    </Sheet>
  );
}

// my handstand rules, always in sight on handstand work
function HandstandRules({ lang, big }) {
  return (
    <ol className={'hsrules' + (big ? ' big' : '')}>
      {(HANDSTAND_RULES[lang] || HANDSTAND_RULES.en).map((r, i) => <li key={i}>{Array.isArray(r) ? <>{r[0]}<ul>{r.slice(1).map((x, j) => <li key={j}>{x}</li>)}</ul></> : r}</li>)}
    </ol>
  );
}

const PREP_MS = 5000; // "get ready" before a hold / timed exercise
function GetReady({ n, t, label, item, lang }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div className="lbl" style={{ fontWeight: 800, color: 'var(--warn)' }}>{label || t('getReady')}</div>
      <div key={n} className="dig prepnum" style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, color: 'var(--warn)' }}>{n}</div>
    </div>
  );
}
// small clocks of their own, so only they tick
function Elapsed({ from }) {
  const now = useNow(500);
  return <bdi dir="ltr">{fmtClock((now - from) / 1000)}</bdi>;
}
function RestLeft({ endsAt }) {
  const now = useNow(500);
  return <bdi dir="ltr">{fmtClock(Math.max(0, (endsAt - now) / 1000))}</bdi>;
}
function RestExpiry({ endsAt, onEnd }) { // rest minimised: clear it when the time is up
  const now = useNow(500);
  useEffect(() => { if (now >= endsAt) onEnd(); }, [now]);
  return null;
}
const dirIcon = { up: 'up', down: 'arrowDown', hold: 'equal', deload: 'arrowDown' };

export default function Workout({ onMinimize, onFinish }) {
  const store = useStore();
  const { t, lang, active: session, program, sessions, saveSession, settings, setSettings } = store;
  const ui = useUi();
  const day = sessionDay(session, program);
  const steps = useMemo(() => stepsOf(day), [day]);
  const [sheet, setSheet] = useState(null); // 'exit' | 'overview' | {edit}
  const [restHidden, setRestHidden] = useState(false);
  const update = (fn) => saveSession(fn(session));
  useBack(() => { if (session.rest && !restHidden) setRestHidden(true); else onMinimize(); });

  const ci = Math.min(session.cursor.step, steps.length - 1);
  const step = steps[ci];
  const sub = Math.min(session.cursor.sub || 0, step.items.length - 1);
  const item = effItem(step.items[sub], session);
  const tg = session.targets?.[item.id];

  useEffect(() => { if (session.rest) setRestHidden(false); }, [session.rest?.startedAt]);
  useEffect(() => { if (session.cursor.finished) onFinish(session.id); }, [session.cursor.finished]);

  // swipe sideways: previous / next exercise (nothing is marked as skipped)
  const swipe = useSwipe({
    onNext: () => { if (ci < steps.length - 1) update(s => goTo(s, day, ci + 1)); },
    onPrev: () => { if (ci > 0) update(s => goTo(s, day, ci - 1)); }
  });
  const prevPos = useRef(ci * 10 + sub);
  const pos = ci * 10 + sub;
  const dirRef = useRef(0);
  if (pos !== prevPos.current) { dirRef.current = pos > prevPos.current ? 1 : -1; prevPos.current = pos; }
  const rtl = document.documentElement.dir === 'rtl';
  const fx = `${dirRef.current * (rtl ? -1 : 1) * 56}px`;
  const restOn = session.rest && !restHidden;
  // key cues pop up once per exercise in a workout, before its first set (can be turned off per exercise / in settings)
  const cueSeen = useRef(new Set());
  useEffect(() => {
    if (restOn || sheet || store.settings.cuePopups === false) return;
    const hw = howtoFor(item);
    if (!hw || cueSeen.current.has(item.id) || (store.settings.cueHide || {})[item.cue || item.swapId || item.id]) return;
    if ((entryOf(session, item.id).sets || []).some(x => x.done) || item.unavailable || item.warm || ['cardio', 'timer'].includes(item.kind)) return;
    cueSeen.current.add(item.id);
    setSheet({ cues: item });
  }, [pos, !!restOn]);

  const fbCtx = { dayId: day.id, itemId: item.id, itemName: item.name, set: (entryOf(session, item.id).sets || []).length + 1, screen: restOn ? 'rest' : 'workout' };

  const nextStep = steps.slice(ci + 1).find(s => !stepDone(s, session)) || null;

  return (
    <div className="overlay ovin" style={dayVars(day.color)}>
      <div className="wtint" style={{ paddingBottom: 10 }}>
        <div className="wtop" style={{ paddingBottom: 6 }}>
          <button className="ib" aria-label={t('minimize')} onClick={onMinimize}><Icon name="down" /></button>
          <div className="wtitle row" style={{ justifyContent: 'center', gap: 8, color: 'var(--tx)', fontSize: 16 }}>
            {day.icon && <Icon name={day.icon} size={20} style={{ color: 'var(--day)' }} />}{day.id} · {tx(day.title, 'en').split(/ [–+] /)[0]}
          </div>
          <button className="ib" aria-label={t('workoutOptions')} onClick={() => setSheet('exit')}><Icon name="dots" /></button>
        </div>
        <div className="row" style={{ padding: '0 16px', gap: 10 }}>
          <button className="row grow" style={{ gap: 10, minHeight: 32 }} onClick={() => setSheet('overview')} aria-label={t('overview')}>
            <div className="segs">
              {steps.map((s, i) => <div key={i} className={i === ci ? 'c' : stepDone(s, session) ? (s.items.every(it => entryOf(session, it.id).skipped) ? 'k' : 'd') : ''} />)}
            </div>
            <span className="dig nw ltr" style={{ fontSize: 16, color: 'var(--day-soft)' }}>{ci + 1}/{steps.length}</span>
          </button>
          <span className="dig nw" style={{ fontSize: 18, fontWeight: 700 }}><Elapsed from={session.startedAt} /></span>
          <button aria-label={t('fbTitle')} onClick={() => ui.open('feedback', fbCtx)} style={{ color: 'var(--day-soft)', minWidth: 36, minHeight: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="note" size={18} /></button>
        </div>
      </div>

      <div key={pos} className={'screen full' + (dirRef.current ? ' exin' : '')} {...swipe.props} style={{ '--fx': fx, paddingTop: 'var(--wk-pad)', gap: 'var(--wk-gap)', paddingBottom: session.rest && restHidden ? 100 : undefined, touchAction: 'pan-y',
        transform: swipe.dx ? `translateX(${swipe.dx * 0.35}px)` : undefined, transition: swipe.dx ? 'none' : 'transform .2s' }}>
        {step.warm ? (
          <WarmPanel step={step} session={session} t={t} lang={lang} onInfo={(it) => ui.open('info', { itemId: it.swapId || it.id, dayId: day.id, item: it })}
            onDone={() => update(s => completeWarm(s, day))} />
        ) : <>
        {step.items.length > 1 && (
          <div className="superbox">
            <div className="superhead"><Icon name="swap" size={16} />{t('superset')} · {t('supersetHint', { n: step.items.length })}</div>
            <div className="supertabs">
              {step.items.map((raw, j) => {
                const it = effItem(raw, session);
                const n = (entryOf(session, it.id).sets || []).filter(x => x.done).length;
                const done = itemDone(it, session);
                return (
                  <button key={it.id} className={(j === sub ? 'on' : '') + (done ? ' done' : '')} onClick={() => update(s => ({ ...s, cursor: { step: ci, sub: j } }))}>
                    <span className="tg"><span>{it.tag}{j === sub ? ` · ${t('now')}` : ''}</span><span className="num">{n}/{targetSets(it, session)}{done ? ' ✓' : ''}</span></span>
                    <span className="n">{it.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <SwapCtx.Provider value={() => setSheet({ swap: step.items[sub] })}>
        <ItemPanel key={item.id + ':' + ci + ':' + item.name} item={item} tg={tg} step={step} session={session} day={day} update={update} t={t} lang={lang}
          onEdit={(idx) => setSheet({ edit: idx, item })} onInfo={() => ui.open('info', { itemId: item.swapId || step.items[sub].id, dayId: day.id, item })} sessions={sessions} />
        </SwapCtx.Provider>
        </>}

        {nextStep && <NextCard step={nextStep} session={session} t={t} onNext={() => update(s => skipStep(s, day))} />}
        {sessions.filter(x => x.status === 'done' && x.source !== 'sheet').length < 3 && <div className="lbl" style={{ textAlign: 'center', fontSize: 12 }}>↔ {t('exSwipeHint')}</div>}
        {!nextStep && (
          <button className="btn ghost" onClick={() => update(s => ({ ...skipStep(s, day), cursor: { ...s.cursor, finished: true } }))}>{t('finish')} ›</button>
        )}
      </div>

      {session.rest && restHidden && <RestExpiry endsAt={session.rest.endsAt} onEnd={() => update(s => ({ ...s, rest: null }))} />}
      {restOn && <RestView dayColor={day.color} session={session} item={item} tg={tg} t={t} settings={settings} setSettings={setSettings}
        onHide={() => setRestHidden(true)} onDone={() => update(s => ({ ...s, rest: null }))}
        onAdjust={(d) => update(s => ({ ...s, rest: { ...s.rest, endsAt: Math.max(Date.now(), s.rest.endsAt + d * 1000), total: Math.max(1, s.rest.total + d) } }))}
        onNextExercise={() => update(s => skipStep({ ...s, rest: null }, day))}
        onFeedback={() => ui.open('feedback', { ...fbCtx, screen: 'rest' })} />}
      {session.rest && restHidden && (
        <button className="minibar" style={{ bottom: 'calc(16px + var(--safe-b))' }} onClick={() => setRestHidden(false)}>
          <span className="grow" style={{ textAlign: 'start', fontWeight: 800 }}>{t('restTitle')}</span>
          <span className="num" style={{ fontSize: 22, fontWeight: 900, color: 'var(--day)' }}><RestLeft endsAt={session.rest.endsAt} /></span>
        </button>
      )}

      {sheet?.cues && <CueSheet item={sheet.cues} t={t} lang={lang} onClose={() => setSheet(null)}
        onMore={() => { setSheet(null); ui.open('info', { itemId: sheet.cues.swapId || sheet.cues.id, dayId: day.id, item: sheet.cues }); }}
        onHide={() => { store.setSettings({ cueHide: { ...(store.settings.cueHide || {}), [sheet.cues.cue || sheet.cues.swapId || sheet.cues.id]: true } }); setSheet(null); }} />}
      {sheet?.swap && <SwapSheet raw={sheet.swap} item={effItem(sheet.swap, session)} session={session} day={day} sessions={sessions} update={update} t={t} lang={lang} onClose={() => setSheet(null)} />}
      {sheet === 'exit' && <ExitSheet session={session} day={day} t={t} onClose={() => setSheet(null)} onMinimize={onMinimize} onFinish={onFinish} />}
      {sheet === 'overview' && (
        <Sheet onClose={() => setSheet(null)} label={t('overview')}>
          <h2>{t('overview')}</h2>
          {steps.map((s, i) => (
            <button key={i} className="li" style={i === ci ? { outline: '2px solid var(--day)' } : null}
              onClick={() => { update(x => goTo(x, day, i)); setSheet(null); }}>
              <span className={'check' + (stepDone(s, session) ? ' on' : '')}>{stepDone(s, session) ? '✓' : ''}</span>
              <span className="grow">
                <span className="lbl">{tx(s.block.title, lang)}</span>
                {s.items.map(r => { const it = effItem(r, session); const e = entryOf(session, it.id); return (
                  <span key={it.id} className="wrap exn" style={{ display: 'block', fontWeight: 700, color: e.skipped ? 'var(--dim)' : undefined, textDecoration: e.skipped ? 'line-through' : undefined }}>
                    {it.tag ? it.tag + ' · ' : ''}{it.name}
                  </span>); })}
              </span>
            </button>
          ))}
        </Sheet>
      )}
      {sheet?.edit != null && <EditSetSheet item={sheet.item} idx={sheet.edit} session={session} t={t} onClose={() => setSheet(null)}
        onSave={(patch) => { update(s => editSet(s, sheet.item, sheet.edit, patch)); setSheet(null); }}
        onDelete={() => { update(s => { const e = entryOf(s, sheet.item.id); return { ...s, log: { ...s.log, [sheet.item.id]: { ...e, done: false, sets: e.sets.filter((_, i) => i !== sheet.edit) } } }; }); setSheet(null); }} />}
    </div>
  );
}

function Header({ item, step, tg, t, lang, onInfo, session }) {
  const onSwap = useContext(SwapCtx);
  const rx = item.rx ? tx(item.rx, lang) : null;
  const lad = item.isAlt ? null : ladderOf(item.id);
  const showTarget = tg && tg.dir !== 'none' && targetText(item, tg, t);
  const arrow = tg && { up: 'up', down: 'arrowDown', deload: 'arrowDown' }[tg.dir];
  const pills = lad || (item.best && tg);
  return (
    <div className="exhdr">
      <div className="row hdrrow" style={{ alignItems: 'center' }}>
        <div className="row grow" style={{ minWidth: 0 }}>
          {step.items.length < 2 && <span className="tag blk" style={{ background: 'transparent', color: 'var(--day)', border: '1px solid var(--day-line)' }}>{tx(step.block.title, lang).split(/ \+ | – /)[0]}</span>}
          {item.isAlt && <span className="tag" style={{ background: 'var(--warn)' }}>{t('alt')}</span>}
          {session.deload && <span className="tag" style={{ background: '#6BB8FF' }}>{t('deloadBadge')}</span>}
          <button className="link nw" onClick={onInfo}>{t('howTo')}</button>
          {onSwap && !(entryOf(session, item.id).sets || []).some(x => x.done) && ['weighted', 'reps', 'time', 'plain'].includes(item.kind) && (
            <button className="link row nw" style={{ gap: 4 }} onClick={onSwap}><Icon name="swap" size={16} />{t('swapEx')}</button>
          )}
        </div>
        {showTarget && (
          <span className="targetchip num" aria-label={t('target')}>
            {arrow && <Icon name={arrow} size={16} stroke={3} />}
            <bdi dir="ltr">{targetText(item, tg, t).replace(' kg', '')}</bdi>
          </span>
        )}
      </div>
      <div className="row" style={{ gap: 12, alignItems: 'center' }}>
        <h1 className={'exname grow' + (item.name.length > 24 ? ' long' : '')}>{item.name}</h1>
        <MuscleMap muscles={musclesOf(item)} height={72} maxWidth={94} onClick={onInfo} label={t('howTo')} />
      </div>
      {item.note && !pills && <div className="lbl" style={{ fontSize: 14 }}>{tx(item.note, lang)}</div>}
      {isHandstand(item) && <HandstandRules lang={lang} />}
      {pills && (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {item.note && <span className="lbl" style={{ fontSize: 14 }}>{tx(item.note, lang)}</span>}
          {lad && <span className="skillpill">{t('stageOf', { i: lad.idx + 1, n: lad.ladder.stages.length })}{lad.next ? <> · {t('goalL')} <bdi dir="ltr">{goalText(lad.stage, item.sets)}</bdi></> : ` · ${t('skillFinal')}`}</span>}
          {item.best && tg && <span className="skillpill">{tg.best ? t('bestHold', { s: tg.best }) : t('firstTime').split(' –')[0]} · {t('goalL')} <bdi dir="ltr">{tg.sec} s</bdi></span>}
        </div>
      )}
      {rx && <div className="target wrap" style={{ fontSize: 20 }}>{isSetsRx(rx) ? <bdi dir="ltr">{rx}</bdi> : rx}</div>}
    </div>
  );
}

function SetChips({ item, session, onEdit, t, prevSets, warming }) {
  const e = entryOf(session, item.id);
  const sets = (e.sets || []).filter(x => x.done);
  const n = Math.max(targetSets(item, session), sets.length + (itemDone(item, session) ? 0 : 1));
  const tg = session.targets?.[item.id];
  const many = n > 4;
  const cols = Math.min(n, many ? 6 : 4);
  return (
    <div className={'setchips' + (many ? ' many' : '')} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {[...Array(n)].map((_, i) => {
        const s = sets[i];
        const cur = !s && i === sets.length && !warming;
        return (
          <button key={i + (s ? 'd' : '')} className={'setchip' + (cur ? ' cur' : s ? ' done' + (Date.now() - (s.at || 0) < 1500 ? ' fresh' : '') : ' future')} onClick={() => s && onEdit(e.sets.indexOf(s))} aria-disabled={!s}>
            <div className="lbl">{many ? '' : `${t('set')} `}{i + 1}{s ? ' ✓' : cur && !many ? ` · ${t('now')}` : ''}</div>
            <div className="v num"><bdi dir="ltr">{s ? setText(item, s) : item.kind === 'plain' || item.best ? '—' : (cur ? '—' : targetText(item, tg, t).replace(' kg', '') || '—')}</bdi></div>
            {prevSets?.[i] && (
              <div className="prevset num">{!many && <><span>{t('prevShort')}</span> </>}<bdi dir="ltr">{setText(item, prevSets[i])}</bdi></div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function ItemPanel(props) {
  const { item } = props;
  if (item.unavailable) return <Unavailable {...props} />;
  if (item.kind === 'plain') return <PlainPanel {...props} />;
  if (item.kind === 'cardio') return <CardioPanel {...props} />;
  if (item.kind === 'timer') return <TimerPanel {...props} />;
  return <StrengthPanel {...props} />;
}

// Machine busy / spot taken: pick another exercise for the same muscles
function SwapSheet({ raw, item, session, day, sessions, update, t, lang, onClose }) {
  const store = useStore();
  const opts = useMemo(() => swapOptions(item, day, store.program, session.equip), [item.id, item.name]);
  const swapped = !!session.subs?.[raw.id]?.swapId;
  const choose = (alt, always) => {
    update(s => swapInSession(s, raw, alt, sessions));
    if (always) { store.saveProgram(swapInProgram(store.program, day.id, raw.id, alt)); store.showToast(t('swapSaved', { x: alt.name })); }
    onClose();
  };
  return (
    <Sheet onClose={onClose} label={t('swapTitle', { x: item.name })}>
      <h2 className="exn">{t('swapTitle', { x: item.name })}</h2>
      <span className="lbl">{t('swapSub')}</span>
      {swapped && <button className="btn ghost" onClick={() => { update(s => unswap(s, raw, sessions)); onClose(); }}>↩ {t('swapBack', { x: raw.name })}</button>}
      {opts.length === 0 && <div className="lbl">{t('swapNone')}</div>}
      {opts.map(alt => {
        const m = musclesOf(alt);
        return (
          <div key={alt.id} className="li" style={{ gap: 10, alignItems: 'center' }}>
            <MuscleMap muscles={m} height={48} maxWidth={56} />
            <button className="grow" style={{ textAlign: 'start', minWidth: 0 }} onClick={() => choose(alt, false)}>
              <div className="exn" style={{ fontWeight: 800, fontSize: 16 }}>{alt.name}</div>
              <div className="lbl" style={{ fontSize: 12 }}>{m.primary.map(k => MUSCLE_NAMES[lang][k]).join(' · ')}</div>
            </button>
            <button className="chip" style={{ height: 34, fontSize: 12 }} onClick={() => choose(alt, true)}>{t('swapAlways')}</button>
          </div>
        );
      })}
    </Sheet>
  );
}

function Unavailable({ item, step, session, day, update, t, lang, onInfo, tg }) {
  return (
    <>
      <Header item={item} step={step} tg={null} t={t} lang={lang} onInfo={onInfo} session={session} />
      <div className="card"><span style={{ fontWeight: 800, color: 'var(--warn)' }}>{item.wristSkip ? t('wristSkip') : t('noEquip')}</span></div>
      <button className="btn ghost" onClick={() => update(s => skipStep(s, day))}>{t('nextEx')}</button>
    </>
  );
}

function StrengthPanel({ item, tg, step, session, day, update, t, lang, onEdit, onInfo, sessions }) {
  const e = entryOf(session, item.id);
  const doneSets = (e.sets || []).filter(x => x.done);
  const lastThis = doneSets[doneSets.length - 1];
  const histId = item.swapId || (item.isAlt ? null : item.id);
  const hist = useMemo(() => (histId ? itemHistory(histId, sessions.filter(s => s.id !== session.id)) : []), [histId, sessions.length]);
  const prev = hist[0];
  const [w, setW] = useState(lastThis?.w ?? tg?.w ?? prev?.sets?.[0]?.w ?? 0);
  const [reps, setReps] = useState(tg?.reps ?? item.hi ?? 8);
  const [sec, setSec] = useState(item.best ? (lastThis?.sec ?? 0) : (tg?.sec ?? item.hi ?? 30));
  const [rir, setRir] = useState(null);
  const [hold, setHold] = useState(null); // hold timer start (time items)
  const [side1, setSide1] = useState(null); // per-side holds: seconds of the first side
  const sideTimer = useSideTimer(sec, true, () => { vibrate(30); update(s => finishSet(s, day, item, { sec })); });
  useWakeLock(hold != null);
  const [review, setReview] = useState(false); // after stopping a hold: correct the seconds, then finish
  const now = useNow(200, hold != null);
  const store = useStore();
  const beeped = useRef({});
  useEffect(() => {
    if (hold == null || item.kind !== 'time') return;
    const el = (now - hold) / 1000;
    const target = tg?.sec ?? item.hi;
    const left = Math.ceil(target - el);
    const m = { muted: store.settings.muted, vib: store.settings.vib !== false };
    if (el < 0) { const p = Math.ceil(-el); if (beeped.current.p !== p) { beeped.current.p = p; signal('tick', m); } return; }
    if (!beeped.current.go) { beeped.current.go = true; signal('phase', m); }
    if (left <= 3 && left > 0 && beeped.current.t !== left) { beeped.current.t = left; signal('tick', m); }
    if (el >= target && !beeped.current.done) { beeped.current.done = true; signal('end', m); }
  }, [now]);
  const done = itemDone(item, session);
  const n = doneSets.length + 1;

  useEffect(() => { setRir(null); }, [doneSets.length]);

  const finish = () => {
    let set;
    if (item.kind === 'weighted') set = { w, reps, ...(rir != null ? { rir } : {}) };
    else if (item.kind === 'reps') set = { reps };
    else {
      if (hold != null && Date.now() < hold) { // stopped during "get ready" / "switch side"
        if (side1 != null) { setSec(side1); setSide1(null); setHold(null); setReview(true); } else setHold(null);
        return;
      }
      if (hold != null && item.side && side1 == null) { // first side done → switch sides, the second starts by itself
        setSide1(Math.floor((Date.now() - hold) / 1000));
        beeped.current = {}; setHold(Date.now() + PREP_MS);
        return;
      }
      if (hold != null) { // stop the hold first, let me fix the seconds (reaction delay), then finish
        const s2 = Math.floor((Date.now() - hold) / 1000);
        setSec(side1 != null ? Math.min(side1, s2) : s2); setSide1(null);
        setHold(null); setReview(true);
        return;
      }
      set = { sec };
    }
    setReview(false);
    vibrate(30);
    update(s => finishSet(s, day, item, set));
  };

  // warm-up ladder before the first working set
  const ladder = item.kind === 'weighted' && doneSets.length === 0 && !e.rampSkip ? warmupLadder(item, tg?.w) : [];
  const ramp = e.ramp || [];
  const warmIdx = ladder.length && ramp.length < ladder.length ? ramp.length : -1;
  const warming = warmIdx >= 0;
  const wtxt = (x) => `${item.load === 'added' && !x.w ? 'BW' : (item.load === 'added' ? '+' : '') + fmtW(x.w)} × ${x.reps}`;
  const doWarm = () => { vibrate(30); update(s => finishRamp(s, item, ladder[warmIdx], ladder.length)); };
  const restAfter = step.items.length > 1 && step.items.findIndex(i => i.id === item.id) < step.items.length - 1
    ? t('noRest', { x: step.items[step.items.findIndex(i => i.id === item.id) + 1].tag })
    : item.rest ? t('restFor', { t: fmtClock(Math.round((item.rest * restFactor(rir)) / 5) * 5) }) : '';
  const holdSec = hold != null ? Math.floor((now - hold) / 1000) : null;
  const holdPrep = hold != null && now < hold ? Math.ceil((hold - now) / 1000) : null;

  return (
    <>
      <Header item={item} step={step} tg={tg} t={t} lang={lang} onInfo={onInfo} session={session} />
      {ladder.length > 0 && (
        <div className="warmrow">
          <span className="lbl nw">{t('warmupSets')}</span>
          {ladder.map((x, i) => (
            <span key={i + (i < ramp.length ? 'd' : '')} className={'warmchip' + (i < ramp.length ? ' done' : '') + (i === warmIdx ? ' cur' : '')}>
              <bdi dir="ltr">{wtxt(x).replace(' × ', '×')}</bdi>
            </span>
          ))}
        </div>
      )}
      <SetChips item={item} session={session} onEdit={onEdit} t={t} prevSets={prev?.sets} warming={warming} />

      {!done && warming && (
        <div className="bigcard" style={{ alignItems: 'stretch' }}>
          <div className="lbl" style={{ textAlign: 'center' }}>{t('warmStep', { i: warmIdx + 1, n: ladder.length })}</div>
          <div className="dig" style={{ fontSize: 'var(--fs-xl)', fontWeight: 800, lineHeight: 1, textAlign: 'center' }}><bdi dir="ltr">{wtxt(ladder[warmIdx])}</bdi></div>
          <div className="lbl" style={{ textAlign: 'center' }}>{t('warmNote')}</div>
          <button className="btn big" onClick={doWarm}>
            <span>{t('warmDone')}</span>
            {warmIdx === ladder.length - 1 && <span className="sub nw">{t('restFor', { t: fmtClock(75) })}</span>}
          </button>
          <button className="link" style={{ alignSelf: 'center', minHeight: 40 }} onClick={() => update(s => skipRamp(s, item))}>{t('skipWarm')}</button>
        </div>
      )}

      {!done && !warming && (
        <div className="bigcard">
          {item.kind === 'weighted' && (
            <div className="grid2" style={{ gap: 12 }}>
              <Stepper label={item.load === 'added' ? t('added') : t('weight')} value={w} onChange={setW} step={item.inc || 2.5} decimals />
              <Stepper label={t('reps') + (item.side ? ` · ${t('sideNote')}` : '')} value={reps} onChange={setReps} />
            </div>
          )}
          {item.kind === 'reps' && <Stepper label={t('reps') + (item.side ? ` · ${t('sideNote')}` : '')} value={reps} onChange={setReps} />}
          {item.kind === 'time' && item.side && !item.best ? (
            <>
              {!sideTimer.st && <Stepper label={t('seconds') + ` · ${t('sideNote')}`} value={sec} onChange={setSec} step={5} />}
              <SideTimerView timer={sideTimer} dur={sec} side t={t} />
            </>
          ) : item.kind === 'time' && (
            holdPrep != null ? <GetReady n={holdPrep} t={t} label={side1 != null ? t('switchSide') : null} item={item} lang={lang} /> : hold != null ? (
              <div style={{ textAlign: 'center' }}>
                <div className="lbl">{item.side ? `${t('sideN', { n: side1 != null ? 2 : 1 })} · ` : ''}{t('seconds')}</div>
                <div className="dig" style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, color: holdSec >= (tg?.sec ?? 0) ? 'var(--day)' : 'var(--tx)' }}>{holdSec}</div>
                <div className="lbl num" style={holdSec >= (tg?.sec ?? 0) ? { color: 'var(--day)', fontWeight: 800 } : null}>
                  {holdSec >= (tg?.sec ?? 0) ? `✓ ${t('targetReached')} · ` : ''}{t('target')} {tg?.sec} s</div>
              </div>
            ) : (
              <>
                <Stepper label={t('seconds') + (item.side ? ` · ${t('sideNote')}` : '')} value={sec} onChange={setSec} step={review || item.best ? 1 : 5} />
                {review ? <div className="lbl" style={{ textAlign: 'center', color: 'var(--warn)' }}>{t('holdFix')}</div> : (
                  <div className="grid2 holdbtns">
                    <button className="btn big dark" onClick={() => { beeped.current = {}; setHold(Date.now() + PREP_MS); }}><Icon name="timer" /><span>{t('holdTimer')}</span></button>
                    <button className="btn big" onClick={finish}><span>{t('finishSet', { n })}</span>{restAfter && <span className="sub nw">{restAfter}</span>}</button>
                  </div>
                )}
              </>
            )
          )}
          {item.kind === 'weighted' && (
            <div className="rir">
              <span className="lbl nw">{t('rir')}</span>
              {[0, 1, 2, 3].map(v => <button key={v} className={rir === v ? 'on' : ''} onClick={() => setRir(rir === v ? null : v)}><bdi dir="ltr">{v === 3 ? '3+' : v}</bdi></button>)}
              <span className="lbl" style={{ marginInlineStart: 'auto' }}>{t('optional')}</span>
            </div>
          )}
          {!(item.kind === 'time' && !(item.side && !item.best) && hold == null && !review) && <button className={"btn big" + (holdPrep != null ? " dark" : "")} onClick={finish}>
            <span>{holdPrep != null ? t('cancel') : hold != null ? (item.side && side1 == null ? t('stopSide1') : t('stopHold')) : t('finishSet', { n })}</span>
            {hold == null && restAfter && <span className="sub nw">{restAfter}</span>}
          </button>}
        </div>
      )}

      <div className="grid2">
        <button className="btn ghost" onClick={() => update(s => asPlanned(s, day))} disabled={done && stepDone(step, session)}>{t('asPlanned')}</button>
        <button className="btn ghost" onClick={() => update(s => skipStep(s, day))}>{t('nextEx')}</button>
      </div>

      {tg?.dir === 'first' && item.kind === 'weighted' && !tg.est && <div className="lbl">{t('firstTime')}</div>}
      {tg?.confirm && <div className="lbl">{t('confirmNote')}</div>}
      {tg?.est && <div className="lbl" style={{ color: 'var(--warn)' }}>≈ {t('estNote', { x: tg.est })}</div>}
    </>
  );
}

function PlainPanel({ item, tg, step, session, day, update, t, lang, onEdit, onInfo, settings }) {
  const store = useStore();
  const e = entryOf(session, item.id);
  const doneN = (e.sets || []).filter(x => x.done).length;
  const total = targetSets(item, session);
  const done = itemDone(item, session);
  const markSet = () => { vibrate(30); update(s => finishSet(s, day, item, {})); };
  const dur = item.dur || null;
  const timer = useSideTimer(dur, item.side, markSet);
  const left = timer.left;

  return (
    <>
      <Header item={item} step={step} tg={null} t={t} lang={lang} onInfo={onInfo} session={session} />
      {total > 1 && <SetChips item={item} session={session} onEdit={onEdit} t={t} />}
      {!done && (
        <div className="bigcard">
          {dur && <SideTimerView timer={timer} dur={dur} side={item.side} t={t} />}
          <button className="btn big" onClick={markSet}>
            <span>{total > 1 ? t('markSet', { n: doneN + 1 }) : t('doneNext')}</span>
            {item.rest > 0 && doneN + 1 < total && <span className="sub">{t('restFor', { t: fmtClock(item.rest) })}</span>}
          </button>
        </div>
      )}
      {(total > 1 || done) && <button className="btn ghost" onClick={() => update(s => (done ? skipStep(s, day) : asPlanned(s, day)))}>{done ? t('nextEx') : t('doneNext')}</button>}
    </>
  );
}

function CardioPanel({ item, step, session, day, update, t, lang, onInfo }) {
  const ui = useUi();
  const e = entryOf(session, item.id);
  const [opt, setOpt] = useState(e.cardio?.option || item.options[0].id);
  const [minutes, setMinutes] = useState(e.cardio?.min ?? null);
  const [km, setKm] = useState(e.cardio?.km ?? null);
  const [hr, setHr] = useState(e.cardio?.hr ?? null);
  const o = item.options.find(x => x.id === opt);
  const save = (extra = {}) => update(s => completeItem(s, day, item, { cardio: { option: opt, min: minutes, km, hr, ...extra } }));
  return (
    <>
      <Header item={{ ...item, rx: o.rx }} step={step} tg={null} t={t} lang={lang} onInfo={onInfo} session={session} />
      <div className="lbl">{t('cardioPick')}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {item.options.map(x => (
          <button key={x.id} className="li" onClick={() => setOpt(x.id)} style={x.id === opt ? { outline: '2px solid var(--day)' } : null}>
            <span className={'check' + (x.id === opt ? ' on' : '')}>{x.id === opt ? '✓' : ''}</span>
            <span className="grow"><span className="t wrap" style={{ display: 'block' }}>{tx(x, lang)}</span><span className="lbl">{tx(x.rx, lang)}</span></span>
          </button>
        ))}
      </div>
      <button className="btn" onClick={() => ui.open('timer', {
        cfg: o.timer, title: tx(o, lang),
        onDone: (res) => { setMinutes(Math.round(res.seconds / 60)); }
      })}><Icon name="timer" />{t('useTimer')} · {describe(o.timer, t)}</button>
      <div className="card">
        <span style={{ fontWeight: 800 }}>{t('manual')}</span>
        <div className="grid3">
          <Stepper small label={t('duration')} value={minutes} onChange={setMinutes} step={5} />
          <Stepper small label={t('distance')} value={km} onChange={setKm} step={0.5} decimals />
          <Stepper small label={t('avgHr')} value={hr} onChange={setHr} step={5} />
        </div>
      </div>
      <button className="btn big" onClick={() => save()}>{t('saveNext')}</button>
    </>
  );
}

function TimerPanel({ item, step, session, day, update, t, lang, onInfo }) {
  const ui = useUi();
  const e = entryOf(session, item.id);
  return (
    <>
      <Header item={item} step={step} tg={null} t={t} lang={lang} onInfo={onInfo} session={session} />
      <div className="card"><span className="lbl">{describe(item.timer, t)}</span>
        {item.timer.stations && item.timer.stations.map((s, i) => <div key={i} style={{ fontWeight: 700 }}>{t('minute')} {i + 1}: {tx(s, lang)}</div>)}
      </div>
      <button className="btn big" onClick={() => ui.open('timer', {
        cfg: item.timer, title: item.name,
        onDone: (res) => update(s => completeItem(s, day, item, { timer: res }))
      })}><Icon name="play" />{t('go')}</button>
      {e.timer && <div className="lbl">{t('result')}: {fmtClock(e.timer.seconds)}{e.timer.rounds ? ` · ${e.timer.rounds} ${t('roundsDone')}` : ''}</div>}
      <button className="btn ghost" onClick={() => update(s => completeItem(s, day, item, {}))}>{t('doneNext')}</button>
    </>
  );
}

// The whole warm-up on one screen: what to do, in order – do it straight through or in rounds
function WarmPanel({ step, session, t, lang, onInfo, onDone }) {
  const items = step.items.map(r => effItem(r, session));
  const rx = (it) => {
    if (it.unavailable) return it.wristSkip ? t('wristSkipShort') : t('noEquip');
    if (it.rx) return tx(it.rx, lang);
    const n = it.sets || 1;
    if (it.kind === 'reps') return `${n} × ${it.lo === it.hi || !it.hi ? it.lo : `${it.lo}–${it.hi}`}`;
    if (it.kind === 'time') return `${n} × ${it.hi || it.lo} s`;
    if (it.dur) return fmtClock(it.dur);
    return '';
  };
  return (
    <>
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <h1 className="exname" style={{ margin: 0 }}>{tx(step.block.title, lang)}</h1>
        <span className="lbl">{t('warmCount', { n: items.length })}</span>
      </div>
      <div className="card warmlist">
        {items.map((it, i) => (
          <button key={it.id} className={'wl' + (it.unavailable ? ' off' : '')} onClick={() => !it.unavailable && onInfo(it)}>
            <span className="i dig">{i + 1}</span>
            <span className="grow" style={{ minWidth: 0 }}>
              <span className="exn" style={{ display: 'block', fontWeight: 800, fontSize: 17 }}>{it.name}</span>
              {it.note && <span className="lbl" style={{ fontSize: 12 }}>{tx(it.note, lang)}</span>}
            </span>
            <span className="dig nw" style={{ fontSize: 18, fontWeight: 700, color: 'var(--day-soft)' }}><bdi dir="ltr">{rx(it)}</bdi></span>
          </button>
        ))}
      </div>
      <span className="lbl" style={{ textAlign: 'center', fontSize: 13 }}>{t('warmHint')}</span>
      <button className="btn big" onClick={onDone}><span>{t('warmFinish')}</span></button>
    </>
  );
}

function NextCard({ step, session, t, onNext }) {
  const items = step.items.map(r => effItem(r, session)).filter(i => !i.unavailable);
  const shown = step.warm ? items.slice(0, 1) : items;
  return (
    <div className="nextcard" style={{ marginTop: 'auto', alignItems: 'center' }}>
      <MuscleMap muscles={musclesOf(items[0])} height={58} maxWidth={60} />
      <div className="grow" style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div className="lbl">{t('upNext')}{step.warm ? ` · ${t('warmBlock')}` : items.length > 1 ? ` · ${t('superset')}` : ''}</div>
        {shown.map(i => {
          const tg = session.targets?.[i.id];
          const tt = tg && targetText(i, tg, t);
          return (
            <div key={i.id} style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="wrap" style={{ fontSize: 16, fontWeight: 800 }}>{i.tag && items.length > 1 ? `${i.tag} · ` : ''}{i.name}</span>
              <span className="dig" style={{ fontSize: 15, fontWeight: 700, color: 'var(--day-soft)' }}>
                <bdi dir="ltr">{[tt, i.sets > 1 ? `${i.sets} ${t('setsShort')}` : null].filter(Boolean).join(' · ')}</bdi>
              </span>
            </div>
          );
        })}
        {step.warm && <span className="lbl" style={{ fontSize: 12 }}>{t('warmCount', { n: items.length })}</span>}
      </div>
      <button className="ib s2" aria-label={t('nextEx')} onClick={onNext}><Icon name="next" className="flip" /></button>
    </div>
  );
}

function RestView({ session, item, tg, t, settings, setSettings, onHide, onDone, onAdjust, onNextExercise, onFeedback, dayColor }) {
  const now = useNow(250);
  const r = session.rest;
  const left = (r.endsAt - now) / 1000;
  const over = left <= 0;
  const e = entryOf(session, item.id);
  const doneN = (e.sets || []).filter(x => x.done).length;
  const lastSet = (e.sets || []).filter(x => x.done).slice(-1)[0];
  const itemFinished = itemDone(item, session);
  const ladder = doneN === 0 && !e.rampSkip ? warmupLadder(item, tg?.w) : [];
  const ramp = e.ramp || [];
  const nextWarm = ladder[ramp.length] || null;
  const [closing, setClosing] = useState(null);
  useWakeLock(true); // rest timer on screen
  const close = (fn, dir = 'down') => () => { if (closing) return; setClosing(dir); setTimeout(fn, 240); };
  onHide = close(onHide); onNextExercise = close(onNextExercise);
  const skip = close(onDone, 'up');
  onDone = skip;
  const swipe = useSwipe({ onUp: skip, onDown: onHide });
  useEffect(() => { if (over && !closing) skip(); }, [over]); // time's up → back to the set
  return (
    <div className={'overlay ' + (closing ? 'restout' + (closing === 'up' ? ' up' : '') : 'restin')} style={{ zIndex: 35, ...dayVars(dayColor) }} {...swipe.props}>
      <div className="wtop wtint">
        <button className="ib" aria-label={t('minimize')} onClick={onHide}><Icon name="down" /></button>
        <button className="ib" aria-label={settings.muted ? t('muted') : t('sound')} onClick={() => setSettings({ muted: !settings.muted })}
          style={settings.muted ? { color: 'var(--warn)' } : null}><Icon name={settings.muted ? 'mute' : 'vol'} /></button>
        <div className="wtitle">{item.name}</div>
        <button className="ib" aria-label={t('fbTitle')} onClick={onFeedback}><Icon name="note" /></button>
        <span className="dig nw" style={{ fontSize: 18, fontWeight: 700, paddingInline: 4 }}><Elapsed from={session.startedAt} /></span>
      </div>
      <div className="screen full" style={{ paddingTop: 8, gap: 18 }}>
        <h1 style={{ textAlign: 'center' }}>{over ? t('goNow') : t('restTitle')}</h1>
        <div className={over ? 'over' : ''}>
          <Ring frac={over ? 1 : left / r.total} label={fmtClock(left)} color="var(--day)" track="var(--day-deep)">
            <div className="big">{fmtClock(left)}</div>
            <div className="lbl num">{t('of')} {fmtClock(r.total)}</div>
          </Ring>
        </div>
        <div className="grid3">
          <button className="btn ghost" onClick={() => onAdjust(-15)}>−15</button>
          <button className="btn ghost" onClick={() => onAdjust(30)}>+30</button>
          <button className="btn ghost" onClick={onDone}>{t('skipRest')}</button>
        </div>
        {!itemFinished && (
          <div className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <MuscleMap muscles={musclesOf(item)} height={64} maxWidth={96} label={item.name} />
            <div className="grow" style={{ minWidth: 0 }}><div className="lbl">{t('nextSet')}</div><div className="exn wrap" style={{ fontSize: 17, fontWeight: 800 }}>{item.name}</div><div style={{ fontSize: 15, fontWeight: 700, color: 'var(--day-soft)' }}>{nextWarm ? t('warmStep', { i: ramp.length + 1, n: ladder.length }) : `${t('set')} ${doneN + 1}`}</div></div>
            <span className="dig nw" style={{ fontSize: 30, fontWeight: 800 }}><bdi dir="ltr">{nextWarm ? `${item.load === 'added' && !nextWarm.w ? 'BW' : fmtW(nextWarm.w)} × ${nextWarm.reps}` : (item.kind === 'weighted' && lastSet ? `${fmtW(lastSet.w)} × ${tg?.reps ?? ''}` : targetText(item, tg, t)).replace(' kg', '')}</bdi></span>
          </div>
        )}
        {over ? <button className="btn big" onClick={onDone}>{t('goNow')}</button>
          : <button className="link" style={{ alignSelf: 'center' }} onClick={onNextExercise}>{t('finishedExercise')}</button>}
        {settings.muted && <div className="lbl" style={{ textAlign: 'center' }}>{t('muted')} · {t('vibrateNote')}</div>}
        <div className="lbl" style={{ textAlign: 'center', fontSize: 12 }}>{t('restSwipeHint')}</div>
      </div>
    </div>
  );
}

function ExitSheet({ session, day, t, onClose, onMinimize, onFinish }) {
  const { saveSession, deleteSession, showToast, sessions, settings, setSettings } = useStore();
  const ui = useUi();
  const logged = anyLogged(session);
  const cancel = () => {
    if (logged && !confirm(t('cancelConfirm'))) return;
    const backup = session;
    deleteSession(session.id);
    onClose();
    showToast(t('cancelled'), { label: t('undo'), fn: () => saveSession(backup) });
  };
  return (
    <Sheet onClose={onClose} label={t('workoutOptions')}>
      <h2>{t('workoutOptions')}</h2>
      <button className="opt" disabled={logged} onClick={() => { onClose(); onMinimize(); ui.open('picker', 'switch'); }}><Icon name="swap" /><span className="grow"><span className="t" style={{ display: 'block' }}>{t('switchWorkout')}</span><span className="lbl">{logged ? t('switchBlocked') : t('switchSub')}</span></span></button>
      <button className="opt" disabled={!logged} onClick={() => { onClose(); saveSession({ ...session, cursor: { ...session.cursor, finished: true }, rest: null }); onFinish(session.id); }}><Icon name="check" /><span className="grow"><span className="t" style={{ display: 'block' }}>{t('finishEarly')}</span><span className="lbl">{t('finishEarlySub')}</span></span></button>
      <button className="opt" onClick={() => saveSession(setDeload(session, day, sessions.filter(s => s.id !== session.id), !session.deload))}>
        <span className={'check' + (session.deload ? ' on' : '')}>{session.deload ? '✓' : ''}</span><span className="grow"><span className="t" style={{ display: 'block' }}>{t('deloadToggle')}</span><span className="lbl">{t('deloadSub')}</span></span></button>
      <button className="opt" onClick={() => setSettings({ muted: !settings.muted })}>
        <Icon name={settings.muted ? 'mute' : 'vol'} /><span className="grow t">{t('timerSound')}</span><span className="lbl">{settings.muted ? t('muted') : '✓'}</span></button>
      <button className="opt danger" onClick={cancel}><Icon name="trash" /><span className="grow"><span className="t" style={{ display: 'block' }}>{t('cancelWorkout')}</span><span className="lbl">{t('cancelSub')}</span></span></button>
    </Sheet>
  );
}

function EditSetSheet({ item, idx, session, t, onClose, onSave, onDelete }) {
  const s = entryOf(session, item.id).sets[idx];
  const [w, setW] = useState(s.w ?? 0);
  const [reps, setReps] = useState(s.reps ?? 0);
  const [sec, setSec] = useState(s.sec ?? 0);
  const [rir, setRir] = useState(s.rir ?? null);
  return (
    <Sheet onClose={onClose} label={t('set')}>
      <h2>{item.name} · {t('set')} {idx + 1}</h2>
      {item.kind === 'weighted' && <div className="grid2"><Stepper label={t('weight')} value={w} onChange={setW} step={item.inc || 2.5} decimals /><Stepper label={t('reps')} value={reps} onChange={setReps} /></div>}
      {item.kind === 'reps' && <Stepper label={t('reps')} value={reps} onChange={setReps} />}
      {item.kind === 'time' && <Stepper label={t('seconds')} value={sec} onChange={setSec} step={5} />}
      {item.kind === 'weighted' && (
        <div className="rir">
          <span className="lbl nw">{t('rir')}</span>
          {[0, 1, 2, 3].map(v => <button key={v} className={rir === v ? 'on' : ''} onClick={() => setRir(rir === v ? null : v)}><bdi dir="ltr">{v === 3 ? '3+' : v}</bdi></button>)}
        </div>
      )}
      {item.kind !== 'plain' && <button className="btn" onClick={() => onSave(item.kind === 'weighted' ? { w, reps, rir: rir ?? undefined } : item.kind === 'reps' ? { reps } : { sec })}>✓</button>}
      <button className="btn danger" onClick={onDelete}><Icon name="trash" />{t('removeSet')}</button>
    </Sheet>
  );
}
