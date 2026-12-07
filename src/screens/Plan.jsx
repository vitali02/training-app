import { ladderOf, STAGE_FIELDS } from '../data/skills.js';
import { rampOn, isAccessory } from '../lib/targets.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { estimateMinutes } from '../lib/estimate.js';
import { useStore } from '../store.jsx';
import { Icon, Sheet, Stepper, useBack, BackButton, DayTag } from '../components.jsx';
import { tx, fmtClock, isSetsRx } from '../lib/i18n.js';
import { allItems } from '../lib/seed.js';
import { buildLibrary, GROUPS } from '../data/library.js';
import { BRING } from '../data/plan.js';
import { assignDay, programDays, singleDays, programOfDay } from '../lib/programs.js';
import { toEditable, normalizeDay, moveItem, uniqueItemId, slug, nextDayId, colorFor } from '../lib/programEdit.js';

const clone = (x) => JSON.parse(JSON.stringify(x));

export default function Plan() {
  const { t, lang, program, saveProgram, resetProgram, deloadWeek, startDeloadWeek, endDeloadWeek } = useStore();
  const [editing, setEditing] = useState(null); // day id
  const [progSheet, setProgSheet] = useState(null); // program id

  const addDay = (programId) => {
    const id = nextDayId(program.days);
    const day = {
      id, color: colorFor(program.days.length),
      title: programId ? { he: 'אימון חדש', en: 'New workout' } : { he: 'אימון בודד', en: 'Single workout' }, focus: { he: '', en: '' },
      blocks: programId
        ? [{ title: { he: 'חימום', en: 'Warm-up' }, items: [] }, { title: { he: 'עיקרי', en: 'Main' }, items: [] }]
        : [{ title: { he: 'חימום', en: 'Warm-up' }, items: [] }, { title: { he: 'מטקון', en: 'Metcon' }, items: [] }]
    };
    saveProgram(assignDay({ ...program, days: [...program.days, day] }, id, programId));
    setEditing(id);
  };
  const addProgram = () => {
    const id = 'p' + Date.now().toString(36);
    saveProgram({ ...program, programs: [...program.programs, { id, name: { he: 'תוכנית חדשה', en: 'New program' }, dayIds: [] }] });
    setProgSheet(id);
  };

  const DayRow = ({ d }) => (
    <button className="li" onClick={() => setEditing(d.id)}>
      <DayTag day={d} />
      <span className="grow">
        <span className="t wrap" style={{ display: 'block' }}>{tx(d.title, lang)}</span>
        <span className="lbl">{allItems(d).length} {t('exercises')} · {estimateMinutes(d)} {t('min')}</span>
      </span>
      <Icon name="next" className="flip" />
    </button>
  );
  const singles = singleDays(program);

  return (
    <div className="screen">
      <h1>{t('planTitle')}</h1>
      <div className="lbl">{t('planSub')}</div>

      {program.programs.map(pr => {
        const isActive = pr.id === program.activeProgram;
        return (
          <div key={pr.id} className="card" style={{ padding: 12, gap: 8, outline: isActive ? '2px solid var(--day)' : undefined }}>
            <div className="row" style={{ padding: '2px 4px' }}>
              <span className="grow wrap" style={{ fontWeight: 800, fontSize: 17 }}>{tx(pr.name, lang)}</span>
              {isActive ? <span className="tag" style={{ background: 'var(--day)' }}>{t('activeBadge')}</span>
                : <button className="chip" style={{ height: 32 }} onClick={() => saveProgram({ ...program, activeProgram: pr.id })}>{t('makeActive')}</button>}
              <button className="ib s2" style={{ width: 36, height: 36, minWidth: 36 }} aria-label={t('programName')} onClick={() => setProgSheet(pr.id)}><Icon name="dots" size={18} /></button>
            </div>
            {programDays(program, pr).map(d => <DayRow key={d.id} d={d} />)}
            <button className="btn ghost" style={{ minHeight: 44, borderStyle: 'dashed' }} onClick={() => addDay(pr.id)}>+ {t('addToProgram')}</button>
            {isActive && pr.dayIds.length > 0 && (deloadWeek?.programId === pr.id
              ? <button className="btn ghost" style={{ minHeight: 44, color: '#6BB8FF', borderColor: '#2B4A66' }} onClick={endDeloadWeek}>{t('deloadWeekOn')} <bdi dir="ltr">{deloadWeek.done}/{deloadWeek.total}</bdi> · {t('deloadWeekEnd')}</button>
              : <button className="btn ghost" style={{ minHeight: 44, color: '#6BB8FF', borderColor: '#2B4A66' }} onClick={() => { if (confirm(t('deloadWeekConfirm'))) startDeloadWeek(pr.id); }}>{t('deloadWeekStart')}</button>)}
          </div>
        );
      })}
      <button className="btn ghost" onClick={addProgram}>+ {t('newProgram')}</button>

      <div style={{ marginTop: 8 }}>
        <h2>{t('singles')}</h2>
        <div className="lbl">{t('singlesSub')}</div>
      </div>
      {singles.map(d => <DayRow key={d.id} d={d} />)}
      <button className="btn ghost" onClick={() => addDay(null)}>+ {t('newSingle')}</button>

      {program.edited && <button className="link" style={{ alignSelf: 'center', color: 'var(--mu)', marginTop: 8 }}
        onClick={() => { if (confirm(t('resetConfirm'))) resetProgram(); }}>{t('resetPlan')}</button>}
      {editing && program.days.find(d => d.id === editing) && (
        <DayEditor dayId={editing} onClose={() => setEditing(null)} />
      )}
      {progSheet && program.programs.find(p => p.id === progSheet) && <ProgramSheet id={progSheet} onClose={() => setProgSheet(null)} />}
    </div>
  );
}

function ProgramSheet({ id, onClose }) {
  const { t, lang, program, saveProgram } = useStore();
  const pr = program.programs.find(p => p.id === id);
  const [name, setName] = useState(tx(pr.name, lang));
  const save = () => {
    saveProgram({ ...program, programs: program.programs.map(p => (p.id === id ? { ...p, name: { ...p.name, [lang]: name } } : p)) });
    onClose();
  };
  const remove = () => {
    if (!confirm(t('deleteProgramConfirm'))) return;
    saveProgram({ ...program, programs: program.programs.filter(p => p.id !== id) });
    onClose();
  };
  return (
    <Sheet onClose={onClose} label={t('programName')}>
      <label className="field"><span className="lbl">{t('programName')}</span><input value={name} onChange={e => setName(e.target.value)} /></label>
      <button className="btn" onClick={save}>✓</button>
      <button className="btn danger" onClick={remove}><Icon name="trash" />{t('deleteProgram')}</button>
    </Sheet>
  );
}

function DayEditor({ dayId, onClose }) {
  const { t, lang, program, saveProgram } = useStore();
  const orig = program.days.find(d => d.id === dayId);
  const [day, setDay] = useState(() => toEditable(orig));
  const [dirty, setDirty] = useState(false);
  const [owner, setOwner] = useState(() => programOfDay(program, dayId)?.id || null);
  const [sheet, setSheet] = useState(null); // {item: {bi, ii}} | {add: bi} | {block: bi}
  const [drag, setDrag] = useState(null);
  const rows = useRef({});
  const scroller = useRef(null);
  const lastY = useRef(0);
  const library = useMemo(() => buildLibrary(program.days), [program.days]);

  const change = (fn) => { setDay(d => fn(clone(d))); setDirty(true); };
  const save = () => {
    const days = program.days.map(d => (d.id === dayId ? normalizeDay(day) : d));
    const before = programOfDay(program, dayId)?.id || null;
    const next = { ...program, days };
    saveProgram(owner === before ? next : assignDay(next, dayId, owner));
    onClose();
  };
  const close = () => { if (!dirty || confirm(t('discardConfirm'))) onClose(); };
  useBack(close);
  const removeDay = () => {
    if (!confirm(t('deleteDayConfirm'))) return;
    saveProgram({ ...program, days: program.days.filter(d => d.id !== dayId) });
    onClose();
  };

  // ---- drag & drop (pointer events on the handle) ----
  const startDrag = (e, bi, ii) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    lastY.current = e.clientY;
    setDrag({ from: { bi, ii }, startY: e.clientY, y: e.clientY, to: { bi, ii }, startScroll: scroller.current?.scrollTop || 0, scroll: scroller.current?.scrollTop || 0 });
  };
  // auto-scroll while holding an item near the top / bottom edge
  useEffect(() => {
    if (!drag) return;
    const id = setInterval(() => {
      const el = scroller.current; if (!el) return;
      const r = el.getBoundingClientRect(); const y = lastY.current;
      const d = y < r.top + 90 ? -12 : y > r.bottom - 90 ? 12 : 0;
      if (d) { el.scrollTop += d; setDrag(x => (x ? { ...x, scroll: el.scrollTop, to: target(y, x.from) } : x)); }
    }, 16);
    return () => clearInterval(id);
  }, [!!drag]);
  const target = (y, from) => {
    // block = last header above the pointer; index = items in that block whose middle is above it
    let bi = 0;
    day.blocks.forEach((_, k) => { const h = rows.current[`h${k}`]; if (h && h.getBoundingClientRect().top < y) bi = k; });
    let ii = 0;
    day.blocks[bi].items.forEach((_, k) => {
      if (bi === from.bi && k === from.ii) { const r = rows.current[`${bi}:${k}`]?.getBoundingClientRect(); if (r && r.top + r.height / 2 < y) ii = k + 1; return; }
      const r = rows.current[`${bi}:${k}`]?.getBoundingClientRect();
      if (r && r.top + r.height / 2 < y) ii = k + 1;
    });
    return { bi, ii };
  };
  const moveDrag = (e) => { if (!drag) return; lastY.current = e.clientY; setDrag(d => ({ ...d, y: e.clientY, to: target(e.clientY, d.from) })); };
  const endDrag = () => {
    if (!drag) return;
    const { from, to } = drag;
    const same = from.bi === to.bi && (to.ii === from.ii || to.ii === from.ii + 1);
    if (!same) { setDay(d => moveItem(d, from, to)); setDirty(true); }
    setDrag(null);
  };

  const addFromLibrary = (bi, lib) => {
    change(d => {
      const id = uniqueItemId(lib.id, [d]);
      const { g, ...rest } = lib;
      d.blocks[bi].items.push({ ...clone(rest), id, link: false });
      return d;
    });
    setSheet(null);
  };

  const sumMin = estimateMinutes(day);
  return (
    <div className="overlay" onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
      <div className="wtop">
        <BackButton label={t('back')} onClick={close} />
        <div className="wtitle">{t('editWorkout')}</div>
        <button className="btn" style={{ width: 'auto', height: 44, fontSize: 16, padding: '0 18px' }} disabled={!dirty} onClick={save}>{t('save')}</button>
      </div>
      <div ref={scroller} className="screen full" style={{ paddingTop: 4, touchAction: drag ? 'none' : undefined, userSelect: 'none', WebkitUserSelect: 'none' }}>
        <div className="row" style={{ gap: 12 }}>
          <DayTag day={day} />
          <label className="field grow"><span className="lbl">{t('workoutName')}</span>
            <input value={tx(day.title, lang)} onChange={e => change(d => { d.title = { ...d.title, [lang]: e.target.value }; return d; })} /></label>
        </div>
        <div className="row between"><span className="lbl">{t('estMinutes')}</span>
          <span className="num" style={{ fontWeight: 800, fontSize: 20 }}>{sumMin} {t('min')}</span></div>
        <div className="lbl">{t('belongsTo')}</div>
        <div className="chips">
          {program.programs.map(pr => <button key={pr.id} className={'chip' + (owner === pr.id ? ' on' : '')} onClick={() => { setOwner(pr.id); setDirty(true); }}>{tx(pr.name, lang)}</button>)}
          <button className={'chip' + (!owner ? ' on' : '')} onClick={() => { setOwner(null); setDirty(true); }}>{t('singleOpt')}</button>
        </div>
        <div className="lbl">{t('dragHint')}</div>

        {day.blocks.map((b, bi) => (
          <div key={bi} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button ref={el => (rows.current[`h${bi}`] = el)} className="row between" style={{ padding: '10px 2px 2px', width: '100%' }} onClick={() => setSheet({ block: bi })}>
              <span style={{ fontWeight: 800, fontSize: 16 }}>{tx(b.title, lang)}</span>
              <span className="lbl row" style={{ gap: 4 }}>{b.items.length} · ✎</span>
            </button>
            {b.items.map((it, ii) => {
              const isDragged = drag && drag.from.bi === bi && drag.from.ii === ii;
              const showLine = drag && drag.to.bi === bi && drag.to.ii === ii && !isDragged;
              return (
                <div key={it.id + ii}>
                  {showLine && <div style={{ height: 3, borderRadius: 2, background: 'var(--day)', margin: '2px 0 6px' }} />}
                  <div ref={el => (rows.current[`${bi}:${ii}`] = el)} className="li"
                    style={{ padding: '8px 8px 8px 12px', gap: 8, marginInlineStart: it.link ? 18 : 0, borderInlineStart: it.link ? '3px solid var(--day)' : undefined,
                      transform: isDragged ? `translateY(${drag.y - drag.startY + drag.scroll - drag.startScroll}px)` : undefined, zIndex: isDragged ? 5 : undefined, position: 'relative',
                      boxShadow: isDragged ? '0 8px 24px rgba(0,0,0,.5)' : undefined, opacity: isDragged ? 0.95 : 1 }}>
                    <button className="grow" style={{ textAlign: 'start', minWidth: 0 }} onClick={() => setSheet({ item: { bi, ii } })}>
                      <span className="t wrap exn" style={{ display: 'block' }}>{it.name}</span>
                      <span className="lbl num">{it.kind === 'plain' && !isSetsRx(rxOf(it, lang, t)) ? rxOf(it, lang, t) : <bdi dir="ltr">{rxOf(it, lang, t)}</bdi>}</span>
                    </button>
                    <span aria-label={t('drag')} onPointerDown={e => startDrag(e, bi, ii)}
                      style={{ touchAction: 'none', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--mu)', cursor: 'grab' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{[6, 12, 18].map(y => <g key={y}><circle cx="9" cy={y} r="1.7" /><circle cx="15" cy={y} r="1.7" /></g>)}</svg>
                    </span>
                  </div>
                </div>
              );
            })}
            {drag && drag.to.bi === bi && drag.to.ii === b.items.length && <div style={{ height: 3, borderRadius: 2, background: 'var(--day)' }} />}
            <button className="btn ghost" style={{ minHeight: 44, borderStyle: 'dashed' }} onClick={() => setSheet({ add: bi })}>+ {t('addExercise')}</button>
          </div>
        ))}
        <button className="btn ghost" onClick={() => change(d => { d.blocks.push({ title: { he: 'בלוק חדש', en: 'New block' }, items: [] }); return d; })}>+ {t('addBlock')}</button>
        <button className="btn danger" onClick={removeDay}><Icon name="trash" />{t('deleteWorkout')}</button>
      </div>

      {sheet?.item && <ItemSheet item={day.blocks[sheet.item.bi].items[sheet.item.ii]} first={sheet.item.ii === 0}
        onClose={() => setSheet(null)}
        onChange={(patch) => change(d => { Object.assign(d.blocks[sheet.item.bi].items[sheet.item.ii], patch); return d; })}
        onDelete={() => { change(d => { d.blocks[sheet.item.bi].items.splice(sheet.item.ii, 1); if (d.blocks[sheet.item.bi].items[0]) d.blocks[sheet.item.bi].items[0].link = false; return d; }); setSheet(null); }} />}
      {sheet?.add != null && <LibrarySheet library={library} onClose={() => setSheet(null)} onPick={(lib) => addFromLibrary(sheet.add, lib)} />}
      {sheet?.block != null && <BlockSheet block={day.blocks[sheet.block]} canDelete={day.blocks.length > 1}
        onClose={() => setSheet(null)}
        onRename={(v) => change(d => { d.blocks[sheet.block].title = { ...d.blocks[sheet.block].title, [lang]: v }; return d; })}
        onDelete={() => { if (day.blocks[sheet.block].items.length && !confirm(t('deleteBlockConfirm'))) return; change(d => { d.blocks.splice(sheet.block, 1); return d; }); setSheet(null); }} />}
    </div>
  );
}

function rxOf(it, lang, t) {
  const side = it.side ? ` · ${t('sideNote')}` : '';
  if (it.kind === 'weighted') return `${it.sets} × ${it.lo}-${it.hi} · +${it.inc} kg${it.rest ? ` · ${fmtClock(it.rest)}` : ''}${side}`;
  if (it.kind === 'reps') return `${it.sets} × ${it.lo === it.hi ? it.hi : `${it.lo}-${it.hi}`}${it.rest ? ` · ${fmtClock(it.rest)}` : ''}${side}`;
  if (it.kind === 'time') return `${it.sets} × ${it.lo}-${it.hi} s${it.rest ? ` · ${fmtClock(it.rest)}` : ''}${side}`;
  if (it.rx) return tx(it.rx, lang);
  return '';
}

function ItemSheet({ item, first, onClose, onChange, onDelete }) {
  const { t, lang } = useStore();
  const kinds = ['weighted', 'reps', 'time', 'plain'];
  const fixed = item.kind === 'cardio' || item.kind === 'timer';
  const set = (k) => (v) => onChange({ [k]: v });
  const lad = ladderOf(item.id);
  const setKind = (k) => {
    const patch = { kind: k };
    if (k !== 'plain') { patch.lo = item.lo ?? (k === 'time' ? 20 : 8); patch.hi = item.hi ?? (k === 'time' ? 30 : 10); patch.sets = item.sets || 3; }
    if (k === 'weighted' && item.inc == null) patch.inc = 2.5;
    if (k === 'plain' && !item.rx) patch.rx = { he: `${item.sets || 1} × ${item.hi || 10}`, en: `${item.sets || 1} × ${item.hi || 10}` };
    onChange(patch);
  };
  const Toggle = ({ on, label, onClick }) => (
    <button className="li" style={{ background: 'var(--s2)' }} onClick={onClick} aria-pressed={on}>
      <span className={'check' + (on ? ' on' : '')}>{on ? '✓' : ''}</span><span className="grow t" style={{ fontSize: 15 }}>{label}</span>
    </button>
  );
  return (
    <Sheet onClose={onClose} label={item.name}>
      <label className="field"><span className="lbl">{t('exerciseName')}</span><input value={item.name} onChange={e => onChange({ name: e.target.value })} /></label>
      {!fixed && <div className="seg2">{kinds.map(k => <button key={k} className={item.kind === k ? 'on' : ''} onClick={() => setKind(k)}>{t('kind_' + k)}</button>)}</div>}
      {fixed && <div className="lbl">{t('kind_' + item.kind)}</div>}
      {!fixed && (
        <div className="grid3">
          <Stepper small label={t('setsL')} value={item.sets} onChange={v => set('sets')(Math.max(1, v))} />
          {item.kind !== 'plain' && <Stepper small label={item.kind === 'time' ? t('fromSec') : t('fromReps')} value={item.lo} onChange={v => onChange({ lo: v, hi: Math.max(v, item.hi) })} step={item.kind === 'time' ? 5 : 1} />}
          {item.kind !== 'plain' && <Stepper small label={item.kind === 'time' ? t('toSec') : t('toReps')} value={item.hi} onChange={v => onChange({ hi: v, lo: Math.min(v, item.lo) })} step={item.kind === 'time' ? 5 : 1} />}
          {item.kind === 'plain' && <Stepper small label={t('durSec')} value={item.dur ?? 0} onChange={v => set('dur')(v || undefined)} step={15} />}
        </div>
      )}
      <div className="grid2">
        <Stepper small label={t('restSec')} value={item.rest || 0} onChange={set('rest')} step={15} />
        {item.kind === 'weighted' && <Stepper small label={t('incKg')} value={item.inc} onChange={v => set('inc')(Math.max(0.25, v))} step={0.25} decimals />}
      </div>
      {item.kind === 'plain' && (
        <label className="field"><span className="lbl">{t('rxText')}</span>
          <input value={tx(item.rx, lang)} onChange={e => onChange({ rx: { ...(item.rx || {}), he: e.target.value, en: e.target.value } })} /></label>
      )}
      <label className="field"><span className="lbl">{t('noteText')}</span>
        <input value={tx(item.note, lang)} onChange={e => onChange({ note: e.target.value ? { he: e.target.value, en: e.target.value } : undefined })} /></label>
      {item.kind === 'weighted' && <Toggle on={item.load === 'added'} label={t('addedLoad')} onClick={() => onChange({ load: item.load === 'added' ? undefined : 'added' })} />}
      {item.kind === 'weighted' && <Toggle on={rampOn(item)} label={t('rampLabel')} onClick={() => onChange({ ramp: !rampOn(item) })} />}
      {item.kind === 'weighted' && <Toggle on={isAccessory(item)} label={t('accessoryLabel')} onClick={() => onChange({ accessory: !isAccessory(item) })} />}
      {lad && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="lbl">{t('skillsTitle')}</span>
          <div className="seg2" style={{ flexWrap: 'wrap' }}>
            {lad.ladder.stages.map((st, i) => (
              <button key={st.id} className={i === lad.idx ? 'on' : ''} onClick={() => onChange(Object.fromEntries(STAGE_FIELDS.map(k => [k, st[k]])))}>{t('stageL')} {i + 1}</button>
            ))}
          </div>
        </div>
      )}
      <Toggle on={!!item.side} label={t('perSide')} onClick={() => onChange({ side: !item.side })} />
      <span className="lbl">{t('bringEdit')}</span>
      <div className="chips">
        {BRING.map(b => {
          const on = (item.bring || []).includes(b);
          return <button key={b} className={'chip' + (on ? ' on' : '')} aria-pressed={on}
            onClick={() => onChange({ bring: on ? item.bring.filter(x => x !== b) : [...(item.bring || []), b] })}>{t('bring_' + b)}</button>;
        })}
      </div>
      {!first && <Toggle on={!!item.link} label={t('supersetPrev')} onClick={() => onChange({ link: !item.link })} />}
      <button className="btn" onClick={onClose}>✓</button>
      <button className="btn danger" onClick={onDelete}><Icon name="trash" />{t('removeExercise')}</button>
    </Sheet>
  );
}

function LibrarySheet({ library, onClose, onPick }) {
  const { t } = useStore();
  const [q, setQ] = useState('');
  const [g, setG] = useState(null);
  const [manual, setManual] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('weighted');
  const list = library.filter(x => (!g || x.g === g) && x.name.toLowerCase().includes(q.trim().toLowerCase()));
  const addManual = () => {
    if (!name.trim()) return;
    const base = { id: slug(name), name: name.trim(), kind, sets: 3, rest: 90 };
    if (kind === 'weighted') Object.assign(base, { lo: 8, hi: 10, inc: 2.5 });
    if (kind === 'reps') Object.assign(base, { lo: 8, hi: 12 });
    if (kind === 'time') Object.assign(base, { lo: 20, hi: 30 });
    if (kind === 'plain') Object.assign(base, { sets: 1, rest: 0, rx: { he: '', en: '' } });
    onPick(base);
  };
  return (
    <Sheet onClose={onClose} label={t('addExercise')}>
      <div className="row between"><h2>{t('addExercise')}</h2>
        <button className="link" onClick={() => setManual(m => !m)}>{manual ? t('library') : t('manualAdd')}</button></div>
      {manual ? (
        <>
          <label className="field"><span className="lbl">{t('exerciseName')}</span><input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Sled Push" /></label>
          <div className="seg2">{['weighted', 'reps', 'time', 'plain'].map(k => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{t('kind_' + k)}</button>)}</div>
          <button className="btn" disabled={!name.trim()} onClick={addManual}>+ {t('addExercise')}</button>
        </>
      ) : (
        <>
          <label className="field"><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} /></label>
          <div className="chips">
            <button className={'chip' + (!g ? ' on' : '')} onClick={() => setG(null)}>{t('all')}</button>
            {GROUPS.map(x => <button key={x} className={'chip' + (g === x ? ' on' : '')} onClick={() => setG(x)}>{t('g_' + x)}</button>)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {list.map(x => (
              <button key={x.id} className="li" style={{ background: 'var(--s2)' }} onClick={() => onPick(x)}>
                <span className="grow"><span className="t wrap exn" style={{ display: 'block' }}>{x.name}</span><span className="lbl">{t('kind_' + x.kind)}</span></span>
                <span style={{ fontSize: 22, color: 'var(--day)' }}>+</span>
              </button>
            ))}
            {list.length === 0 && <button className="btn ghost" onClick={() => { setManual(true); setName(q); }}>+ {t('manualAdd')}: {q}</button>}
          </div>
        </>
      )}
    </Sheet>
  );
}

function BlockSheet({ block, canDelete, onClose, onRename, onDelete }) {
  const { t, lang } = useStore();
  return (
    <Sheet onClose={onClose} label={t('blockName')}>
      <label className="field"><span className="lbl">{t('blockName')}</span><input value={tx(block.title, lang)} onChange={e => onRename(e.target.value)} /></label>
      <button className="btn" onClick={onClose}>✓</button>
      {canDelete && <button className="btn danger" onClick={onDelete}><Icon name="trash" />{t('deleteBlock')}</button>}
    </Sheet>
  );
}
