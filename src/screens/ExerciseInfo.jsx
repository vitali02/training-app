import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon, useBack, BackButton, MuscleMap, useThemeColor } from '../components.jsx';
import { musclesOf, MUSCLE_NAMES } from '../data/muscles.js';
import { dayVars } from '../lib/color.js';
import { ladderOf } from '../data/skills.js';
import { howtoFor } from '../data/howto/index.js';
import { goalText } from './SkillCard.jsx';
import { tx } from '../lib/i18n.js';
import { cueFor, videoUrl } from '../data/cues.js';
import { itemHistory, computeTarget, fmtW, e1rm } from '../lib/targets.js';
import { allItems } from '../lib/seed.js';
import { targetText, setText } from './Workout.jsx';

function Spark({ values }) {
  if (values.length < 2) return null;
  const w = 300, h = 90, pad = 8;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [pad + (i * (w - 2 * pad)) / (values.length - 1), h - pad - ((v - min) / span) * (h - 2 * pad)]);
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="progress">
      <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="var(--day)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="var(--day)" />)}
    </svg>
  );
}

export default function ExerciseInfo({ itemId, dayId, item: given, tab: tab0, onClose }) {
  const { t, lang, program, sessions } = useStore();
  const day = program.days.find(d => allItems(d).some(i => i.id === itemId) && (!dayId || d.id === dayId))
    || program.days.find(d => allItems(d).some(i => i.id === itemId)) || program.days.find(d => d.id === dayId) || program.days[0];
  const item = given || allItems(day).find(i => i.id === itemId);
  const [tab, setTab] = useState(tab0 || 'cues');
  useBack(onClose);
  useThemeColor(day.color);
  if (!item) return null;
  const cue = cueFor(item);
  const c = cue && (cue[lang] || cue.en);
  const hist = itemHistory(item.swapId || item.id, sessions);
  const hw = howtoFor(item);
  const h = hw && (hw[lang] || hw.en);
  const tg = ['weighted', 'reps', 'time'].includes(item.kind) ? computeTarget(item, hist) : null;
  const mus = musclesOf(item);
  const lad = item.isAlt ? null : ladderOf(item.id);
  const chron = [...hist].reverse();
  const series = item.kind === 'weighted' ? chron.map(h => Math.max(...h.sets.map(s => s.w ?? 0)))
    : item.kind === 'time' ? chron.map(h => Math.max(...h.sets.map(s => s.sec ?? 0)))
    : chron.map(h => Math.max(...h.sets.map(s => s.reps ?? 0)));
  const best = item.kind === 'weighted' ? hist.flatMap(h => h.sets).reduce((a, s) => (e1rm(s.w, s.reps) > e1rm(a?.w, a?.reps) ? s : a), null) : null;
  const dateOf = (h) => (h.session.source === 'sheet' ? t('sheetWeek', { n: h.session.week }) : new Date(h.at).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB'));

  return (
    <div className="overlay ovin" style={{ zIndex: 42, ...dayVars(day.color) }}>
      <div className="screen full">
        <div className="hero slab" style={{ touchAction: 'auto', gap: 10 }}>
          <BackButton label={t('back')} onClick={onClose} />
          <div className="exgrid">
            <div style={{ minWidth: 0 }}><h1 className="exname">{item.name}</h1>
              {item.note && <div className="slabnote" style={{ marginTop: 6 }}>{tx(item.note, lang)}</div>}</div>
            {mus && <MuscleMap muscles={mus} height={128} maxWidth={150} label={t('musclesTitle')} />}
          </div>
          {mus && <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {mus.primary.map(k => <span key={k} className="musc" style={{ background: 'var(--ink)', color: 'var(--day)' }}>{MUSCLE_NAMES[lang][k]}</span>)}
            {mus.secondary.map(k => <span key={k} className="musc" style={{ background: 'rgb(0 0 0 / .12)' }}>{MUSCLE_NAMES[lang][k]}</span>)}
          </div>}
        </div>
        <div className="seg2">
          <button className={tab === 'cues' ? 'on' : ''} onClick={() => setTab('cues')}>{t('cues')}</button>
          <button className={tab === 'hist' ? 'on' : ''} onClick={() => setTab('hist')}>{t('historyLink')}</button>
        </div>
        {tab === 'cues' && (
          <>
            {lad && (
              <div className="sec" style={{ gap: 4 }}>
                <h2>{tx(lad.ladder.title, lang)}</h2>
                <div className="ladder">
                  {lad.ladder.stages.map((st, i) => (
                    <div key={st.id} className={'st' + (i < lad.idx ? ' done' : i === lad.idx ? ' cur' : '')}>
                      <span className="dot">{i < lad.idx ? '✓' : i + 1}</span>
                      <span className="exn grow">{st.name}</span>
                      <span className="lbl nw"><bdi dir="ltr">{goalText(st, item.sets)}</bdi></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {h ? (
              <>
                <div className="cue howto">
                  {c?.do && <p style={{ fontWeight: 600, fontSize: 18, lineHeight: 1.4 }}>{c.do}</p>}
                  <div><h3>{t('htSteps')}</h3><ol>{h.steps.map((x, i) => <li key={i}>{x}</li>)}</ol></div>
                  <div><h3>{t('htBreath')}</h3><p>{h.breath}</p></div>
                  <div><h3>{t('htCues')}</h3><ul>{h.cues.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
                </div>
                <div className="cue howto">
                  <div><h3>{t('mistakes')}</h3><ul>{[...(c?.err ? [c.err] : []), ...h.err].map((x, i) => <li key={i}>{x}</li>)}</ul></div>
                  {(c?.stop && c.stop !== '—' ? c.stop : h.stop) && <div><h3 style={{ color: 'var(--danger)' }}>{t('stopIf')}</h3><p>{c?.stop && c.stop !== '—' ? c.stop : h.stop}</p></div>}
                  <div className="grid2" style={{ gap: 10 }}>
                    {h.easy && <div><h3>{t('htEasy')}</h3><p>{h.easy}</p></div>}
                    {h.hard && <div><h3>{t('htHard')}</h3><p>{h.hard}</p></div>}
                  </div>
                </div>
              </>
            ) : c ? (
              <div className="cue howto">
                <div><h3>{t('doIt')}</h3><p>{c.do}</p></div>
                <div><h3>{t('mistakes')}</h3><p>{c.err}</p></div>
                {c.stop && c.stop !== '—' && <div><h3 style={{ color: 'var(--danger)' }}>{t('stopIf')}</h3><p>{c.stop}</p></div>}
              </div>
            ) : <div className="lbl">{t('noCues')}</div>}
            <a className="btn ghost" href={videoUrl(item)} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><Icon name="video" />{t('video')}</a>
          </>
        )}
        {tab === 'hist' && (
          <>
            {tg && tg.dir !== 'none' && <div className="sec" style={{ gap: 4 }}><span className="lbl">{t('nextTarget')}</span><span className="dig" style={{ fontSize: 48, fontWeight: 800, lineHeight: 1, color: 'var(--day)' }}><bdi dir="ltr">{targetText(item, tg, t)}</bdi></span></div>}
            {series.length > 1 && <div className="sec"><h2>{t('progress')}</h2><Spark values={series} />
              {best && <span className="lbl num">{t('best')}: <bdi dir="ltr">{fmtW(best.w)} × {best.reps} (1RM ≈ {Math.round(e1rm(best.w, best.reps))})</bdi></span>}</div>}
            {hist.length === 0 && <div className="empty">{t('noHistory')}</div>}
            {hist.map((h, i) => (
              <div key={i} className="li" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 2 }}>
                <span className="lbl">{dateOf(h)}{h.session.deload ? `, ${t('deloadBadge')}` : ''}</span>
                <span className="dig" style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.2 }}><bdi dir="ltr">{h.sets.map(s => setText(item, s) + (s.rir != null ? ` @${s.rir}` : '')).join(',  ')}</bdi></span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
