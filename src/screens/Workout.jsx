import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon, Sheet, Stepper, Ring, useNow, useUi, useBack, useSwipe, MuscleMap, useWakeLock } from '../components.jsx';
import { musclesOf } from '../data/muscles.js';
import { ladderOf } from '../data/skills.js';
import { goalText } from './SkillCard.jsx';
import { tx, fmtClock, isSetsRx } from '../lib/i18n.js';
import { dayVars } from '../lib/color.js';
import { vibrate } from '../lib/sound.js';
import { stepsOf } from '../lib/seed.js';
import { fmtW, warmupLadder, itemHistory } from '../lib/targets.js';
import {
  effItem, entryOf, finishSet, finishRamp, restFactor, skipRamp, completeItem, asPlanned, skipStep, goTo, itemDone, stepDone, targetSets,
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

const PREP_MS = 5000; // "get ready" before a hold / timed exercise
function GetReady({ n, t }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div className="lbl" style={{ fontWeight: 800, color: 'var(--warn)' }}>{t('getReady')}</div>
      <div key={n} className="dig prepnum" style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, color: 'var(--warn)' }}>{n}</div>
    </div>
  );
}
const dirIcon = { up: 'up', down: 'arrowDown', hold: 'equal', deload: 'arrowDown' };

export default function Workout({ onMinimize, onFinish }) {
  const store = useStore();
  const { t, lang, active: session, program, sessions, saveSession, settings, setSettings } = store;
  const ui = useUi();
  const now = useNow(500);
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
  const elapsed = (now - session.startedAt) / 1000;
  const restOn = session.rest && !restHidden;
  useEffect(() => { if (session.rest && restHidden && now >= session.rest.endsAt) update(s => ({ ...s, rest: null })); }, [now]);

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
          <span className="dig nw" style={{ fontSize: 18, fontWeight: 700 }}><bdi dir="ltr">{fmtClock(elapsed)}</bdi></span>
          <button aria-label={t('fbTitle')} onClick={() => ui.open('feedback', fbCtx)} style={{ color: 'var(--day-soft)', minWidth: 36, minHeight: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="note" size={18} /></button>
        </div>
      </div>

      <div key={pos} className={'screen full' + (dirRef.current ? ' exin' : '')} {...swipe.props} style={{ '--fx': fx, paddingTop: 14, gap: 14, paddingBottom: session.rest && restHidden ? 100 : undefined, touchAction: 'pan-y',
        transform: swipe.dx ? `translateX(${swipe.dx * 0.35}px)` : undefined, transition: swipe.dx ? 'none' : 'transform .2s' }}>
        {step.items.length > 1 && (
          <div className="supertabs">
            {step.items.map((raw, j) => {
              const it = effItem(raw, session);
              const n = (entryOf(session, it.id).sets || []).filter(x => x.done).length;
              return (
                <button key={it.id} className={j === sub ? 'on' : ''} onClick={() => update(s => ({ ...s, cursor: { step: ci, sub: j } }))}>
                  <span className="n">{it.tag} · {it.name}</span>
                  <span className="lbl num">{n}/{targetSets(it, session)} {itemDone(it, session) ? '✓' : ''}</span>
                </button>
              );
            })}
          </div>
        )}

        <ItemPanel key={item.id + ':' + ci} item={item} tg={tg} step={step} session={session} day={day} update={update} t={t} lang={lang}
          onEdit={(idx) => setSheet({ edit: idx, item })} onInfo={() => ui.open('info', { itemId: step.items[sub].id, dayId: day.id, item: step.items[sub] })} sessions={sessions} />

        {nextStep && <NextCard step={nextStep} session={session} t={t} onNext={() => update(s => skipStep(s, day))} />}
        {sessions.filter(x => x.status === 'done' && x.source !== 'sheet').length < 3 && <div className="lbl" style={{ textAlign: 'center', fontSize: 12 }}>↔ {t('exSwipeHint')}</div>}
        {!nextStep && (
          <button className="btn ghost" onClick={() => update(s => ({ ...skipStep(s, day), cursor: { ...s.cursor, finished: true } }))}>{t('finish')} ›</button>
        )}
      </div>

      {restOn && <RestView dayColor={day.color} session={session} item={item} tg={tg} t={t} now={now} elapsed={elapsed} settings={settings} setSettings={setSettings}
        onHide={() => setRestHidden(true)} onDone={() => update(s => ({ ...s, rest: null }))}
        onAdjust={(d) => update(s => ({ ...s, rest: { ...s.rest, endsAt: Math.max(Date.now(), s.rest.endsAt + d * 1000), total: Math.max(1, s.rest.total + d) } }))}
        onNextExercise={() => update(s => skipStep({ ...s, rest: null }, day))}
        onFeedback={() => ui.open('feedback', { ...fbCtx, screen: 'rest' })} />}
      {session.rest && restHidden && (
        <button className="minibar" style={{ bottom: 'calc(16px + var(--safe-b))' }} onClick={() => setRestHidden(false)}>
          <span className="grow" style={{ textAlign: 'start', fontWeight: 800 }}>{t('restTitle')}</span>
          <span className="num" style={{ fontSize: 22, fontWeight: 900, color: 'var(--day)' }}>{fmtClock((session.rest.endsAt - now) / 1000)}</span>
        </button>
      )}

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
  const rx = item.rx ? tx(item.rx, lang) : null;
  const lad = item.isAlt ? null : ladderOf(item.id);
  const showTarget = tg && tg.dir !== 'none' && targetText(item, tg, t);
  const arrow = tg && { up: 'up', down: 'arrowDown', deload: 'arrowDown' }[tg.dir];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="row" style={{ alignItems: 'center' }}>
        <div className="row grow" style={{ flexWrap: 'wrap', rowGap: 6 }}>
          <span className="tag" style={{ background: 'transparent', color: 'var(--day)', border: '1px solid var(--day-line)' }}>{tx(step.block.title, lang)}</span>
          {item.isAlt && <span className="tag" style={{ background: 'var(--warn)' }}>{t('alt')}</span>}
          {session.deload && <span className="tag" style={{ background: '#6BB8FF' }}>{t('deloadBadge')}</span>}
          <button className="link" onClick={onInfo}>{t('howTo')}</button>
        </div>
        {showTarget && (
          <span className="targetchip num" aria-label={t('target')}>
            {arrow && <Icon name={arrow} size={16} stroke={3} />}
            <bdi dir="ltr">{targetText(item, tg, t).replace(' kg', '')}</bdi>
          </span>
        )}
      </div>
      <div className="row" style={{ gap: 12, alignItems: 'center' }}>
        <h1 className="exname grow">{item.name}</h1>
        <MuscleMap muscles={musclesOf(item)} height={96} maxWidth={124} onClick={onInfo} label={t('howTo')} />
      </div>
      {item.note && <div className="lbl" style={{ fontSize: 14 }}>{tx(item.note, lang)}</div>}
      {(lad || (item.best && tg)) && (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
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
  const cols = Math.min(n, 4);
  return (
    <div className="setchips" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {[...Array(n)].map((_, i) => {
        const s = sets[i];
        const cur = !s && i === sets.length && !warming;
        return (
          <button key={i + (s ? 'd' : '')} className={'setchip' + (cur ? ' cur' : s ? ' done' + (Date.now() - (s.at || 0) < 1500 ? ' fresh' : '') : ' future')} onClick={() => s && onEdit(e.sets.indexOf(s))} aria-disabled={!s}>
            <div className="lbl">{t('set')} {i + 1}{s ? ' ✓' : cur ? ` · ${t('now')}` : ''}</div>
            <div className="v num"><bdi dir="ltr">{s ? setText(item, s) : item.kind === 'plain' || item.best ? '—' : (cur ? '—' : targetText(item, tg, t).replace(' kg', '') || '—')}</bdi></div>
            {prevSets?.[i] && (
              <div className="prevset num"><span>{t('prevShort')}</span> <bdi dir="ltr">{setText(item, prevSets[i])}</bdi></div>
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

function Unavailable({ item, step, session, day, update, t, lang, onInfo, tg }) {
  return (
    <>
      <Header item={item} step={step} tg={null} t={t} lang={lang} onInfo={onInfo} session={session} />
      <div className="card"><span style={{ fontWeight: 800, color: 'var(--warn)' }}>{t('noEquip')}</span></div>
      <button className="btn ghost" onClick={() => update(s => skipStep(s, day))}>{t('nextEx')}</button>
    </>
  );
}

function StrengthPanel({ item, tg, step, session, day, update, t, lang, onEdit, onInfo, sessions }) {
  const e = entryOf(session, item.id);
  const doneSets = (e.sets || []).filter(x => x.done);
  const lastThis = doneSets[doneSets.length - 1];
  const hist = useMemo(() => (item.isAlt ? [] : itemHistory(item.id, sessions.filter(s => s.id !== session.id))), [item.id, sessions.length]);
  const prev = hist[0];
  const [w, setW] = useState(lastThis?.w ?? tg?.w ?? prev?.sets?.[0]?.w ?? 0);
  const [reps, setReps] = useState(tg?.reps ?? item.hi ?? 8);
  const [sec, setSec] = useState(item.best ? (lastThis?.sec ?? 0) : (tg?.sec ?? item.hi ?? 30));
  const [rir, setRir] = useState(null);
  const [hold, setHold] = useState(null); // hold timer start (time items)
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
      if (hold != null && Date.now() < hold) { setHold(null); return; } // stopped during "get ready": cancel
      if (hold != null) { // stop the hold first, let me fix the seconds (reaction delay), then finish
        setSec(Math.floor((Date.now() - hold) / 1000));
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
          {item.kind === 'time' && (
            holdPrep != null ? <GetReady n={holdPrep} t={t} /> : hold != null ? (
              <div style={{ textAlign: 'center' }}>
                <div className="lbl">{t('seconds')}</div>
                <div className="dig" style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, color: holdSec >= (tg?.sec ?? 0) ? 'var(--day)' : 'var(--tx)' }}>{holdSec}</div>
                <div className="lbl num" style={holdSec >= (tg?.sec ?? 0) ? { color: 'var(--day)', fontWeight: 800 } : null}>
                  {holdSec >= (tg?.sec ?? 0) ? `✓ ${t('targetReached')} · ` : ''}{t('target')} {tg?.sec} s</div>
              </div>
            ) : (
              <>
                <Stepper label={t('seconds') + (item.side ? ` · ${t('sideNote')}` : '')} value={sec} onChange={setSec} step={review || item.best ? 1 : 5} />
                {review ? <div className="lbl" style={{ textAlign: 'center', color: 'var(--warn)' }}>{t('holdFix')}</div>
                  : <button className="btn dark" onClick={() => { beeped.current = {}; setHold(Date.now() + PREP_MS); }}><Icon name="timer" />{t('holdTimer')}</button>}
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
          <button className={"btn big" + (holdPrep != null ? " dark" : "")} onClick={finish}>
            <span>{holdPrep != null ? t('cancel') : hold != null ? t('stopHold') : t('finishSet', { n })}</span>
            {hold == null && restAfter && <span className="sub nw">{restAfter}</span>}
          </button>
        </div>
      )}

      <div className="grid2">
        <button className="btn ghost" onClick={() => update(s => asPlanned(s, day))} disabled={done && stepDone(step, session)}>{t('asPlanned')}</button>
        <button className="btn ghost" onClick={() => update(s => skipStep(s, day))}>{t('nextEx')}</button>
      </div>

      {tg?.dir === 'first' && item.kind === 'weighted' && <div className="lbl">{t('firstTime')}</div>}
      {tg?.confirm && <div className="lbl">{t('confirmNote')}</div>}
    </>
  );
}

function PlainPanel({ item, tg, step, session, day, update, t, lang, onEdit, onInfo, settings }) {
  const store = useStore();
  const e = entryOf(session, item.id);
  const doneN = (e.sets || []).filter(x => x.done).length;
  const total = targetSets(item, session);
  const [cd, setCd] = useState(null); // countdown end ms
  useWakeLock(cd != null);
  const now = useNow(200, cd != null);
  const left = cd != null ? (cd - now) / 1000 : null;
  const done = itemDone(item, session);
  const markSet = () => { vibrate(30); update(s => finishSet(s, day, item, {})); };
  const dur = item.dur ? item.dur * (item.side ? 2 : 1) : null;
  const ticked = useRef(null);

  useEffect(() => {
    if (cd == null) return;
    const sec = Math.ceil(left);
    if (left > dur) { const p = Math.ceil(left - dur); if (ticked.current !== 'p' + p) { ticked.current = 'p' + p; signal('tick', { muted: store.settings.muted }); } return; }
    if (ticked.current !== 'go' && ticked.current !== 'half' && typeof ticked.current !== 'number') { ticked.current = 'go'; signal('phase', { muted: store.settings.muted, vib: store.settings.vib !== false }); }
    if (left <= 0) {
      signal('end', { muted: store.settings.muted, vib: store.settings.vib !== false });
      setCd(null);
      markSet();
    } else if (sec <= 3 && ticked.current !== sec) { ticked.current = sec; signal('tick', { muted: store.settings.muted }); }
    else if (item.side && Math.abs(left - dur / 2) < 0.25 && ticked.current !== 'half') { ticked.current = 'half'; signal('phase', { muted: store.settings.muted }); }
  }, [now]);

  return (
    <>
      <Header item={item} step={step} tg={null} t={t} lang={lang} onInfo={onInfo} session={session} />
      {total > 1 && <SetChips item={item} session={session} onEdit={onEdit} t={t} />}
      {!done && (
        <div className="bigcard">
          {dur && (cd != null && left > dur ? (
            <div style={{ textAlign: 'center' }}><GetReady n={Math.ceil(left - dur)} t={t} /><button className="btn ghost" onClick={() => setCd(null)}>{t('cancel')}</button></div>
          ) : cd != null ? (
            <div style={{ textAlign: 'center' }}>
              <div className="dig" style={{ fontSize: 96, fontWeight: 800, color: 'var(--day)' }}>{fmtClock(Math.max(0, left))}</div>
              {item.side && <div className="lbl">{left > dur / 2 ? '1 / 2' : '2 / 2'} · {t('sideNote')}</div>}
              <button className="btn ghost" onClick={() => setCd(null)}>{t('stop')}</button>
            </div>
          ) : (
            <button className="btn dark" onClick={() => { ticked.current = null; setCd(Date.now() + PREP_MS + dur * 1000); }}><Icon name="timer" />{t('startTimer', { t: fmtClock(dur) })}</button>
          ))}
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

function NextCard({ step, session, t, onNext }) {
  const first = effItem(step.items[0], session);
  const tg = session.targets?.[first.id];
  return (
    <div className="nextcard" style={{ marginTop: 'auto' }}>
      <div className="grow">
        <div className="lbl">{t('upNext')}{step.items.length > 1 ? ` · ${t('superset')}` : ''}</div>
        <div className="wrap" style={{ fontSize: 15, fontWeight: 700 }}>{step.items.map(r => effItem(r, session)).map(i => (i.tag ? i.tag + ' ' : '') + i.name).join(' ⇄ ')}</div>
        {tg && targetText(first, tg, t) && <div className="num" style={{ fontSize: 14, fontWeight: 800, color: 'var(--day)' }}><bdi dir="ltr">{targetText(first, tg, t)}</bdi></div>}
      </div>
      <button className="ib s2" aria-label={t('nextEx')} onClick={onNext}><Icon name="next" className="flip" /></button>
    </div>
  );
}

function RestView({ session, item, tg, t, now, elapsed, settings, setSettings, onHide, onDone, onAdjust, onNextExercise, onFeedback, dayColor }) {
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
        <span className="dig nw" style={{ fontSize: 18, fontWeight: 700, paddingInline: 4 }}><bdi dir="ltr">{fmtClock(elapsed)}</bdi></span>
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
  return (
    <Sheet onClose={onClose} label={t('set')}>
      <h2>{item.name} · {t('set')} {idx + 1}</h2>
      {item.kind === 'weighted' && <div className="grid2"><Stepper label={t('weight')} value={w} onChange={setW} step={item.inc || 2.5} decimals /><Stepper label={t('reps')} value={reps} onChange={setReps} /></div>}
      {item.kind === 'reps' && <Stepper label={t('reps')} value={reps} onChange={setReps} />}
      {item.kind === 'time' && <Stepper label={t('seconds')} value={sec} onChange={setSec} step={5} />}
      {item.kind !== 'plain' && <button className="btn" onClick={() => onSave(item.kind === 'weighted' ? { w, reps } : item.kind === 'reps' ? { reps } : { sec })}>✓</button>}
      <button className="btn danger" onClick={onDelete}><Icon name="trash" />{t('removeSet')}</button>
    </Sheet>
  );
}
