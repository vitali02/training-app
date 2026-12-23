import { useMemo } from 'react';
import { useStore } from '../store.jsx';
import { tx } from '../lib/i18n.js';
import { readySkills, setStage, snoozeSkill } from '../lib/skills.js';

export const goalText = (stage, sets) => (stage.goal.reps != null ? `${sets}×${stage.goal.reps}` : `${sets}×${stage.goal.sec} s`);

// "Ready for the next stage" – the stage changes only when approved
export function SkillReadyCards() {
  const { t, lang, program, sessions, saveProgram, showToast } = useStore();
  const ready = useMemo(() => readySkills(program, sessions), [program, sessions]);
  if (!ready.length) return null;
  return ready.map(r => (
    <div key={r.item.id} className="card">
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <h2>{t('skillReady')}</h2><span className="lbl">{tx(r.ladder.title, lang)}</span>
      </div>
      <div>
        <div className="exn" style={{ color: 'var(--mu)' }}>✓ {r.stage.name} <bdi dir="ltr">{goalText(r.stage, r.item.sets)}</bdi></div>
        <div className="exn" style={{ fontWeight: 700, fontSize: 19, lineHeight: 1.25 }}>{r.next.name}</div>
        <span className="lbl">{t('stageOf', { i: r.idx + 2, n: r.ladder.stages.length })}</span>
      </div>
      <div className="grid2">
        <button className="btn" onClick={() => { saveProgram(setStage(program, r.item.id, r.idx + 1)); showToast(t('skillMoved', { x: r.next.name })); }}>{t('skillGo')}</button>
        <button className="btn ghost" onClick={() => saveProgram(snoozeSkill(program, r.item.id, r.at))}>{t('skillLater')}</button>
      </div>
    </div>
  ));
}
