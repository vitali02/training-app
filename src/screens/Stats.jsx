import { useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { MuscleMap, DayTag } from '../components.jsx';
import { tx } from '../lib/i18n.js';
import { fmtW } from '../lib/targets.js';
import { mix, plate, dayVars } from '../lib/color.js';
import { weekStats, weekStart, DAY } from '../lib/motivation.js';
import { pastE1rm, muscleSets, weeklyLoad, strengthSeries, strengthItems, calendar, holdSeries, scoreSeries } from '../lib/stats.js';
import { ladderOf } from '../data/skills.js';
import { MUSCLE_NAMES } from '../data/muscles.js';
import { allItems } from '../lib/seed.js';
import { scoreColor } from './Summary.jsx';

const HEAT = '#FFC91F'; // muscle work: the yellow plate (no workout uses it); every other color means a workout
const ALL_MUSCLES = ['chest', 'delts', 'triceps', 'biceps', 'forearms', 'lats', 'upper', 'traps', 'lower', 'abs', 'obliques', 'glutes', 'quads', 'hams', 'adductors', 'calves'];
const heatColor = (v) => (v <= 0 ? null : mix('#30343A', HEAT, Math.min(1, 0.25 + (0.75 * v) / 20)));
const W = 340;

// ---------- small chart kit (SVG, tap a point / bar to read it) ----------
function useTap(n, onSel) {
  const ref = useRef(null);
  const pick = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    onSel(x);
  };
  return { ref, onPointerDown: pick, onPointerMove: (e) => e.buttons && pick(e) };
}

function Bars({ data, sel, onSel, fmt, color = 'var(--tx)', h = 150, labelEvery = 1 }) {
  const max = Math.max(1, ...data.map(d => d.v));
  const pad = { l: 30, r: 6, t: 10, b: 22 };
  const iw = W - pad.l - pad.r, ih = h - pad.t - pad.b;
  const bw = iw / data.length;
  const y = (v) => pad.t + ih - (v / max) * ih;
  const ticks = [0, max / 2, max].map(v => Math.round(v));
  const tap = useTap(data.length, (x) => onSel(Math.max(0, Math.min(data.length - 1, Math.floor((x - pad.l) / bw)))));
  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="chart" {...tap} dir="ltr" role="img">
      {ticks.map((v, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1" strokeDasharray={i ? '2 4' : null} />
          <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" className="axis">{fmt ? fmt(v, true) : v}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = pad.l + i * bw + 3, w = Math.max(2, bw - 6), top = y(d.v), hh = pad.t + ih - top;
        const r = Math.min(4, w / 2, hh);
        return (
          <g key={i}>
            {d.v > 0 && d.segs ? d.segs.map((c, k) => { // one plate per workout, stacked
              const u = ih / max;
              return <rect key={k} x={x} y={y(k + 1) + 1} width={w} height={Math.max(1, u - 2)} rx="3" fill={c} opacity={sel === i ? 1 : 0.72} />;
            }) : d.v > 0 && <path d={`M${x} ${top + hh}V${top + r}q0 -${r} ${r} -${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${top + hh}z`}
              fill={color} opacity={sel === i ? 1 : 0.5} />}
            {(i % labelEvery === 0 || i === data.length - 1) && <text x={x + w / 2} y={h - 6} textAnchor="middle" className="axis" style={sel === i ? { fill: 'var(--tx)' } : null}>{d.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function Line({ pts, sel, onSel, fmt, color = 'var(--tx)', h = 170, dotColor, refV, refLabel }) {
  if (!pts.length) return null;
  const vals = [...pts.map(p => p.v), ...(refV ? [refV] : [])];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi === lo) { hi += 1; lo -= 1; }
  const span = hi - lo; lo -= span * 0.15; hi += span * 0.15;
  const pad = { l: 34, r: 12, t: 12, b: 22 };
  const iw = W - pad.l - pad.r - 20, ih = h - pad.t - pad.b;
  const x = (i) => pad.l + 12 + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
  const y = (v) => pad.t + ih - ((v - lo) / (hi - lo)) * ih;
  const tap = useTap(pts.length, (px) => {
    let best = 0;
    pts.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
    onSel(best);
  });
  const ticks = [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15];
  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="chart" {...tap} dir="ltr" role="img">
      {ticks.map((v, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="2 4" />
          <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" className="axis">{fmt ? fmt(v, true) : Math.round(v)}</text>
        </g>
      ))}
      {refV && <g>
        <line x1={pad.l} x2={W - pad.r} y1={y(refV)} y2={y(refV)} stroke="var(--tx)" strokeWidth="1.5" strokeDasharray="6 4" />
        <text x={pad.l + 4} y={y(refV) - 6} className="axis" style={{ fill: 'var(--tx)' }}>{refLabel} {Math.round(refV)}</text>
      </g>}
      {sel != null && <line x1={x(sel)} x2={x(sel)} y1={pad.t} y2={pad.t + ih} stroke="var(--mu)" strokeWidth="1" />}
      <polyline points={pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.v)} r={sel === i ? 6 : p.pr ? 5 : 4}
          fill={p.pr ? 'var(--bg)' : dotColor ? dotColor(p) : color} stroke={p.pr ? 'var(--tx)' : 'var(--bg)'} strokeWidth={p.pr ? 3 : 2} />
      ))}
      {pts.length > 1 && <>
        <text x={pad.l} y={h - 6} className="axis">{pts[0].label}</text>
        <text x={W - pad.r} y={h - 6} textAnchor="end" className="axis">{pts[pts.length - 1].label}</text>
      </>}
    </svg>
  );
}

function Card({ title, sub, children, right }) {
  return (
    <div className="statcard">
      <div className="row between" style={{ alignItems: 'baseline', gap: 8 }}>
        <h2>{title}</h2>
        {right}
      </div>
      {sub && <span className="lbl" style={{ marginTop: -6 }}>{sub}</span>}
      {children}
    </div>
  );
}

function Readout({ value, label }) {
  return (
    <div className="readout">
      <span className="v"><bdi dir="ltr">{value}</bdi></span>
      <span className="lbl">{label}</span>
    </div>
  );
}

function Seg({ opts, val, set }) {
  return (
    <div className="seg2 small">
      {opts.map(([k, l]) => <button key={k} className={val === k ? 'on' : ''} onClick={() => set(k)}>{l}</button>)}
    </div>
  );
}

// ---------- the tab ----------
export default function Stats() {
  const { t, lang, program, sessions, settings } = useStore();
  const now = Date.now();
  const dShort = (ts) => new Date(ts).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'numeric' });
  const dLong = (ts) => new Date(ts).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const real = sessions.filter(s => s.status === 'done' && s.source !== 'sheet');

  // hero numbers
  const month0 = new Date(now); month0.setDate(1); month0.setHours(0, 0, 0, 0);
  const inMonth = real.filter(s => s.startedAt >= month0.getTime());
  const wk = weekStats(sessions, settings.weeklyGoal || 4, now);
  const load = useMemo(() => weeklyLoad(program, sessions, 12, now), [program, sessions]);
  const thisWeek = load[load.length - 1];

  // 1 · muscles
  const ws = weekStart(now);
  // the week just started and is still empty → open on last week
  const [mRange, setMRange] = useState(() => (Object.keys(muscleSets(program, sessions, ws, ws + 7 * DAY)).length ? 'w' : 'p'));
  const range = { w: [ws, ws + 7 * DAY, 1], p: [ws - 7 * DAY, ws, 1], a: [ws - 28 * DAY, ws, 4] }[mRange];
  const msRaw = useMemo(() => muscleSets(program, sessions, range[0], range[1]), [program, sessions, mRange]);
  const ms = Object.fromEntries(ALL_MUSCLES.map(k => [k, Math.round(((msRaw[k] || 0) / range[2]) * 2) / 2]));
  const heat = Object.fromEntries(ALL_MUSCLES.map(k => [k, heatColor(ms[k])]).filter(([, c]) => c));
  const mList = [...ALL_MUSCLES].sort((a, b) => ms[b] - ms[a]);
  const mMax = Math.max(22, ...mList.map(k => ms[k]));

  const cal = useMemo(() => calendar(program, sessions, 12, now), [program, sessions]);

  // 2 · weekly load
  const [metric, setMetric] = useState('workouts');
  const [lSel, setLSel] = useState(null);
  const loadBars = load.map((w, i) => ({ v: w[metric], label: dShort(w.start), segs: metric === 'workouts' && cal[i] ? cal[i].days.flatMap(d => d.sessions.map(x => plate(x.color))) : null }));
  const li = lSel ?? load.length - 1;
  const mUnit = { workouts: t('stWorkouts'), minutes: t('stMinutes'), sets: t('stSets'), kg: t('stKg') }[metric];

  // 3 · strength
  const sItems = useMemo(() => strengthItems(program, sessions), [program, sessions]);
  const [sId, setSId] = useState(null);
  const curS = sItems.find(i => i.id === sId) || sItems.find(i => i.id === 'bench') || sItems[0];
  const sPts = curS ? strengthSeries(curS.id, sessions).map(p => ({ ...p, label: p.sheet ? t('weekN', { n: p.week }) : dShort(p.at) })) : [];
  const sDay = curS && program.days.find(d => allItems(d).some(i => i.id === curS.id)); // the line wears its workout's color
  const sColor = sDay?.color ? plate(sDay.color) : 'var(--tx)';
  const [sSel, setSSel] = useState(null);
  const si = sSel != null && sSel < sPts.length ? sSel : sPts.length - 1;
  const sp = sPts[si];
  const gain = sPts.length > 1 ? Math.round(((sPts[sPts.length - 1].v - sPts[0].v) / sPts[0].v) * 100) : 0;

  // 4 · consistency
  const [cSel, setCSel] = useState(null);
  const calCount = cal.reduce((a, w) => a + w.days.reduce((b, d) => b + d.sessions.length, 0), 0);

  // 5 · skills
  const ladders = [];
  const seenL = new Set();
  for (const d of program.days) for (const it of allItems(d)) {
    const L = ladderOf(it.id);
    if (L && !seenL.has(L.key)) { seenL.add(L.key); ladders.push(L); }
  }
  const skillDay = (key) => program.days.find(d => allItems(d).some(i => ladderOf(i.id)?.key === key));
  const holds = holdSeries(sessions).map(p => ({ ...p, label: dShort(p.at) }));
  let top = 0; for (const p of holds) { p.pr = p.v > top; if (p.pr) top = p.v; }
  const [hSel, setHSel] = useState(null);

  // 6 · score
  const scores = scoreSeries(sessions).map(p => ({ ...p, label: dShort(p.at) }));
  const [scSel, setScSel] = useState(null);
  const scI = scSel ?? scores.length - 1;

  if (!real.length && !sPts.length) return <div className="empty">{t('noHistory')}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div className="tiles">
        {[
          [inMonth.length, t('stWorkouts'), t('stThisMonth')],
          [(inMonth.reduce((a, s) => a + (s.durationSec || 0), 0) / 3600).toFixed(1), t('stHours'), t('stThisMonth')],
          [thisWeek.sets, t('stSets'), t('stThisWeek')],
          [wk.streak, t('stWeeks'), t('stStreak')]
        ].map(([v, k, l], i) => <div key={i} className="tile"><span className="big"><bdi dir="ltr">{v}</bdi></span><span className="k">{k}</span><span className="lbl">{l}</span></div>)}
      </div>

      <Card title={t('stMuscles')} sub={t('stMusclesSub')}>
        <Seg opts={[['w', t('stThisWeek')], ['p', t('stLastWeek')], ['a', t('stAvg4')]]} val={mRange} set={setMRange} />
        <div className="row" style={{ gap: 12, alignItems: 'center', justifyContent: 'center' }}>
          <MuscleMap heat={heat} height={190} maxWidth={200} label={t('stMuscles')} />
          <div className="heatlegend">
            {[20, 10, 5, 0].map(v => <div key={v} className="row" style={{ gap: 6 }}><span className="sw" style={{ background: heatColor(v) || 'var(--s3)' }} /><span className="lbl dig">{v === 20 ? '20+' : v}</span></div>)}
          </div>
        </div>
        <div className="mbars">
          {mList.map(k => (
            <div key={k} className="mbar">
              <span className="nm">{MUSCLE_NAMES[lang][k]}</span>
              <div className="track">
                <div className="zone" style={{ insetInlineStart: `${(10 / mMax) * 100}%`, width: `${(10 / mMax) * 100}%` }} />
                <div className="fill" style={{ width: `${(ms[k] / mMax) * 100}%`, background: heatColor(ms[k]) || 'transparent' }} />
              </div>
              <span className="v dig">{ms[k]}</span>
            </div>
          ))}
        </div>
        <span className="lbl">{t('stZone')}</span>
      </Card>

      <Card title={t('stLoad')} sub={t('stLoadSub')}>
        <Seg opts={[['workouts', t('stWorkouts')], ['minutes', t('stMinutes')], ['sets', t('stSets')], ['kg', t('stKg')]]} val={metric} set={(m) => { setMetric(m); setLSel(null); }} />
        <Readout value={metric === 'kg' ? load[li].kg.toLocaleString('en-US') : load[li][metric]} label={`${mUnit}, ${t('stWeekOf', { d: dShort(load[li].start) })}${li === load.length - 1 ? `, ${t('stSoFar')}` : ''}`} />
        <Bars data={loadBars} sel={li} onSel={setLSel} labelEvery={3} fmt={(v) => (metric === 'kg' && v >= 1000 ? `${Math.round(v / 100) / 10}k` : v)} />
      </Card>

      {curS && (
        <Card title={t('stStrength')} sub={t('stStrengthSub')}
          right={sPts.length > 1 && <span className="dig" style={{ fontSize: 27, lineHeight: 1, fontWeight: 800 }}><bdi dir="ltr">{gain >= 0 ? '+' : ''}{gain}%</bdi></span>}>
          <div className="chips scrollx">
            {sItems.map(i => <button key={i.id} className={'chip exn' + (i.id === curS.id ? ' on' : '')} onClick={() => { setSId(i.id); setSSel(null); }}>{i.name}</button>)}
          </div>
          {sp && <Readout value={`${fmtW(sp.v)} kg`} label={<>{t('stE1rm')} <bdi dir="ltr">({fmtW(sp.set.w)} × {sp.set.reps})</bdi>, {sp.sheet ? t('weekN', { n: sp.week }) : dLong(sp.at)}</>} />}
          <Line pts={sPts} sel={si} onSel={setSSel} color={sColor} refV={pastE1rm(curS.id)} refLabel={t('pastLine')} />
          <div className="row" style={{ gap: 6 }}><span className="prdot" style={{ background: 'var(--bg)' }} /><span className="lbl">{t('stPrMark')}</span></div>
        </Card>
      )}

      <Card title={t('stConsistency')} sub={t('stConsistencySub', { n: calCount })}>
        <div className="calgrid" dir="ltr">
          {cal.map((w, wi) => (
            <div key={wi} className="calcol">
              {w.days.map((d, di) => {
                const c = d.sessions[0]?.color;
                const on = cSel && cSel.date === d.date;
                return <button key={di} className={'calcell' + (d.future ? ' fut' : '') + (on ? ' sel' : '')} style={c ? { background: plate(c) } : null}
                  onClick={() => setCSel(d)} aria-label={dLong(d.date)}>{d.sessions.length > 1 ? d.sessions.length : ''}</button>;
              })}
            </div>
          ))}
        </div>
        <div className="row" style={{ gap: '4px 14px', flexWrap: 'wrap' }}>
          {program.days.filter(d => d.color).slice(0, 8).map(d => <span key={d.id} className="row" style={{ gap: 4 }}><DayTag day={d} size={12} /><span className="lbl">{tx(d.title, lang).split(/ [–+] /)[0]}</span></span>)}
        </div>
        {cSel && <div className="lbl">{dLong(cSel.date)}: {cSel.sessions.length ? cSel.sessions.map(s => tx(s.title, lang) || s.dayId).join(', ') : t('stRestDay')}</div>}
      </Card>

      {(ladders.length > 0 || holds.length > 0) && (
        <Card title={t('stSkills')}>
          {ladders.map(L => (
            <div key={L.key} style={{ display: 'flex', flexDirection: 'column', gap: 6, ...dayVars(skillDay(L.key)?.color) }}>
              <div className="row between"><span style={{ fontWeight: 700 }}>{tx(L.ladder.title, lang)}</span><span className="lbl exn">{L.stage.name}</span></div>
              <div className="ladbar">
                {L.ladder.stages.map((st, i) => <div key={st.id} className={i < L.idx ? 'd' : i === L.idx ? 'c' : ''} />)}
              </div>
            </div>
          ))}
          {holds.length > 0 && <>
            <span style={{ fontWeight: 700, marginTop: 6 }}>{t('stHandstand')}</span>
            <Readout value={`${holds[hSel ?? holds.length - 1].v} s`} label={dLong(holds[hSel ?? holds.length - 1].at)} />
            {holds.length > 1 && <Line pts={holds} sel={hSel ?? holds.length - 1} onSel={setHSel} color={plate(program.days.find(d => allItems(d).some(i => i.id === 'kickups'))?.color) || 'var(--tx)'} h={140} />}
          </>}
        </Card>
      )}

      {scores.length > 1 && (
        <Card title={t('stScore')}>
          <Readout value={scores[scI].v} label={`${tx(program.days.find(d => d.id === scores[scI].dayId)?.title, lang) || scores[scI].dayId}, ${dLong(scores[scI].at)}`} />
          <Line pts={scores} sel={scI} onSel={setScSel} color="var(--mu)" dotColor={(p) => scoreColor(p.v)} h={140} />
        </Card>
      )}
    </div>
  );
}
