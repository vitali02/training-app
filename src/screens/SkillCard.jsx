import { useMemo } from 'react';
import { useStore } from '../store.jsx';
import { Icon } from '../components.jsx';
import { tx } from '../lib/i18n.js';
import { readySkills, setStage, snoozeSkill } from '../lib/skills.js';

export const goalText = (stage, sets) => (stage.goal.reps != null ? `${sets}×${stage.goal.reps}` : `${sets}×${stage.goal.sec} s`);

// "Ready for the next stage" – the stage changes only when approved
export function SkillReadyCards() {
  const { t, lang, program, sessions, saveProgram, showToast } = useStore();
  const ready = useMemo(() => readySkills(program, sessions), [program, sessions]);
  if (!ready.length) return null;
  return ready.map(r => (
    <div key={r.item.id} className="card skillcard" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 8 }}>
        <Icon name="trend" size={20} style={{ color: 'var(--warn)' }} />
        <span style={{ fontWeight: 800, fontSize: 16 }}>{t('skillReady')}</span>
        <span className="lbl" style={{ marginInlineStart: 'auto' }}>{tx(r.ladder.title, lang)}</span>
      </div>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <span className="exn" style={{ color: 'var(--mu)', fontWeight: 600 }}>{r.stage.name}</span>
        <span style={{ color: 'var(--mu)' }}>{lang === 'he' ? '←' : '→'}</span>
        <span className="exn" style={{ fontWeight: 800, fontSize: 17 }}>{r.next.name}</span>
      </div>
      <span className="lbl"><bdi dir="ltr">{goalText(r.stage, r.item.sets)}</bdi> ✓ · {t('stageOf', { i: r.idx + 2, n: r.ladder.stages.length })}</span>
      <div className="grid2">
        <button className="btn ghost" onClick={() => saveProgram(snoozeSkill(program, r.item.id, r.at))}>{t('skillLater')}</button>
        <button className="btn" style={{ background: 'var(--tx)', color: '#0F1114' }} onClick={() => { saveProgram(setStage(program, r.item.id, r.idx + 1)); showToast(t('skillMoved', { x: r.next.name })); }}>{t('skillGo')}</button>
      </div>
    </div>
  ));
}
