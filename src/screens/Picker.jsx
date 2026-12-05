import { useState } from 'react';
import { estimateMinutes } from '../lib/estimate.js';
import { useStore, nextDayId, lastDone, queueOrder } from '../store.jsx';
import { activeProgramOf, programDays, singleDays } from '../lib/programs.js';
import { Icon, useUi, useBack, BackButton } from '../components.jsx';
import { tx } from '../lib/i18n.js';
import { newSession, anyLogged } from '../lib/session.js';
import { EQUIPMENT } from '../data/plan.js';
import { autoDeload } from '../lib/deload.js';
import { relDays } from './Home.jsx';

export function useStart() {
  const { program, sessions, saveSession, deleteSession, active, deloadWeek } = useStore();
  return (dayId, opts = {}) => {
    // deload: explicit choice, otherwise automatic during a deload week
    opts = { ...opts, deload: opts.deload ?? autoDeload(deloadWeek, dayId) };
    const day = program.days.find(d => d.id === dayId);
    if (active) {
      if (anyLogged(active)) return false;
      deleteSession(active.id); // switching before anything was logged leaves no trace
    }
    const s = newSession(day, sessions.filter(x => x.id !== active?.id), opts);
    saveSession(s);
    return true;
  };
}

export const OUTDOOR = ['bar', 'dipbars', 'bands'];

export default function Picker({ onClose, onStarted, switching }) {
  const { t, lang, program, sessions, picked, setPicked, deloadWeek } = useStore();
  const start = useStart();
  const ui = useUi();
  useBack(onClose);
  const [equip, setEquip] = useState(picked?.equip ?? null); // null = full gym
  const [deload, setDeload] = useState(picked?.deload ?? null); // null = automatic (deload week)
  const deloadOn = deload ?? !!deloadWeek;
  const nextId = nextDayId(sessions, queueOrder(program));
  const active = activeProgramOf(program);
  const others = program.programs.filter(pr => pr.id !== active?.id);
  const singles = singleDays(program);
  // Picking only selects the workout (shown on Home); switching during an empty workout starts it right away
  const go = (id) => {
    if (switching) { if (start(id, { equip, deload })) { setPicked(null); onStarted(); } return; }
    setPicked(id === nextId && !equip && deload == null ? null : { dayId: id, equip, deload });
    ui.setTab('home');
    onClose();
  };
  const toggle = (e) => setEquip(q => { const s = new Set(q || EQUIPMENT); s.has(e) ? s.delete(e) : s.add(e); return [...s]; });
  const weekAgo = Date.now() - 7 * 864e5;

  return (
    <div className="overlay" style={{ zIndex: 38 }}>
      <div className="screen full">
        <div className="row" style={{ gap: 12 }}>
          <BackButton label={t('back')} onClick={onClose} />
          <h1>{switching ? t('switchWorkout') : t('pickTitle')}</h1>
        </div>
        <div className="lbl">{switching ? t('switchSub') : t('queueNote')}</div>

        <div className="card">
          <div className="row"><Icon name="tree" /><span style={{ fontWeight: 800 }}>{t('outdoor')}</span></div>
          <div className="lbl">{t('outdoorSub')}</div>
          <div className="chips">
            <button className={'chip' + (!equip ? ' on' : '')} onClick={() => setEquip(null)}>{t('allGym')}</button>
            <button className={'chip' + (equip && equip.join() === OUTDOOR.join() ? ' on' : '')} onClick={() => setEquip(OUTDOOR)}>{t('outdoorPreset')}</button>
          </div>
          {equip && <div className="chips">
            {EQUIPMENT.map(e => {
              const on = !equip || equip.includes(e);
              return <button key={e} className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => toggle(e)}>{t('eq_' + e)}</button>;
            })}
          </div>}
        </div>

        <button className="li" onClick={() => setDeload(!deloadOn)} aria-pressed={deloadOn}>
          <span className={'check' + (deloadOn ? ' on' : '')}>{deloadOn ? '✓' : ''}</span>
          <span className="grow"><span className="t" style={{ display: 'block' }}>{t('deloadToggle')}</span><span className="lbl">{deloadWeek && deload == null ? t('deloadWeekAuto') : t('deloadSub')}</span></span>
        </button>
        {active && <div className="lbl" style={{ fontWeight: 800, color: 'var(--tx)', fontSize: 15 }}>{tx(active.name, lang)}</div>}
        {programDays(program, active).map(d => {
          const last = lastDone(sessions, d.id);
          const skipped = !last || last.startedAt < weekAgo;
          return (
            <button key={d.id} className="li" onClick={() => go(d.id)} style={d.id === (picked?.dayId || nextId) ? { outline: '2px solid var(--ac)' } : null}>
              <span className="daytag" style={{ background: d.color }}>{d.id}</span>
              <span className="grow">
                <span className="t wrap" style={{ display: 'block' }}>{tx(d.title, lang)}</span>
                <span className="lbl">{estimateMinutes(d)} {t('min')}{last ? ` · ${relDays(t, last.startedAt)}` : ''}</span>
              </span>
              {d.id === nextId ? <span className="tag" style={{ background: 'var(--ac)' }}>{t('recommended')}</span>
                : skipped && last ? <span className="lbl">⟲</span> : null}
            </button>
          );
        })}
        {singles.length > 0 && <div className="lbl" style={{ fontWeight: 800, color: 'var(--tx)', fontSize: 15, marginTop: 6 }}>{t('singles')}</div>}
        {singles.map(d => {
          const last = lastDone(sessions, d.id);
          const skipped = !last || last.startedAt < weekAgo;
          return (
            <button key={d.id} className="li" onClick={() => go(d.id)} style={d.id === (picked?.dayId || nextId) ? { outline: '2px solid var(--ac)' } : null}>
              <span className="daytag" style={{ background: d.color }}>{d.id}</span>
              <span className="grow">
                <span className="t wrap" style={{ display: 'block' }}>{tx(d.title, lang)}</span>
                <span className="lbl">{estimateMinutes(d)} {t('min')}{last ? ` · ${relDays(t, last.startedAt)}` : ''}</span>
              </span>
              {d.id === nextId ? <span className="tag" style={{ background: 'var(--ac)' }}>{t('recommended')}</span>
                : skipped && last ? <span className="lbl">⟲</span> : null}
            </button>
          );
        })}
        {others.map(pr => (
          <div key={pr.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="lbl" style={{ fontWeight: 800, color: 'var(--tx)', fontSize: 15, marginTop: 6 }}>{tx(pr.name, lang)}</div>
            {programDays(program, pr).map(d => {
          const last = lastDone(sessions, d.id);
          const skipped = !last || last.startedAt < weekAgo;
          return (
            <button key={d.id} className="li" onClick={() => go(d.id)} style={d.id === (picked?.dayId || nextId) ? { outline: '2px solid var(--ac)' } : null}>
              <span className="daytag" style={{ background: d.color }}>{d.id}</span>
              <span className="grow">
                <span className="t wrap" style={{ display: 'block' }}>{tx(d.title, lang)}</span>
                <span className="lbl">{estimateMinutes(d)} {t('min')}{last ? ` · ${relDays(t, last.startedAt)}` : ''}</span>
              </span>
              {d.id === nextId ? <span className="tag" style={{ background: 'var(--ac)' }}>{t('recommended')}</span>
                : skipped && last ? <span className="lbl">⟲</span> : null}
            </button>
          );
        })}
          </div>
        ))}
      </div>
    </div>
  );
}
