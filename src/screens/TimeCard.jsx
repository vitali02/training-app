import { useStore } from '../store.jsx';
import { breakdown, cutsToGoal, GOAL_MIN } from '../lib/timing.js';
import { Rx } from '../components.jsx';

const mins = (sec) => Math.round(sec / 60);

// Where the time of a workout went, and what to shorten to finish within the hour
export default function TimeCard({ session }) {
  const { t, program } = useStore();
  const b = breakdown(session, program);
  if (!b || b.total < 300) return null;
  const { over, cuts } = cutsToGoal(b);
  const parts = [
    ['work', b.work, b.plan.work, 'var(--day)'], ['rest', b.rest, b.plan.rest, 'var(--day-dim)'],
    ['warm', b.warm, b.plan.warm, 'var(--day-line)'], ['move', b.move, b.plan.move, 'var(--tx)'],
    ...(b.pause >= 60 ? [['pause', b.pause, null, 'var(--dim)']] : [])
  ];
  const scale = Math.max(b.total, GOAL_MIN * 60);
  return (
    <div className="sec">
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <h2>{t('timeTitle')}</h2>
        <span className="dig nw" style={{ fontSize: 27, fontWeight: 800, lineHeight: 1 }}>{b.est ? '≈ ' : ''}<Rx text={t('minutes', { n: mins(b.total) })} /></span>
      </div>
      <div className="timebar" role="img" aria-label={parts.map(([k, v]) => `${t('tm_' + k)} ${mins(v)}`).join(', ')}>
        <div className="segsbar">{parts.map(([k, v, , c]) => <i key={k} style={{ width: `${(v / scale) * 100}%`, background: c }} />)}</div>
        <span className="goal" style={{ insetInlineStart: `${(GOAL_MIN * 60 / scale) * 100}%` }}><b>{GOAL_MIN}</b></span>
      </div>
      <div className="timerows">
        {parts.map(([k, v, p, c]) => (
          <div key={k}>
            <i style={{ background: c }} />
            <span className="grow">{t('tm_' + k)}</span>
            {p != null && <span className="lbl num"><Rx text={t('tmPlan', { n: mins(p) })} /></span>}
            <span className="dig">{mins(v)}</span>
          </div>
        ))}
      </div>
      {cuts.length > 0 ? (
        <div>
          <h2 style={{ fontSize: 22, marginTop: 4 }}>{t('timeCut', { n: mins(over) })}</h2>
          <div className="timerows">
            {cuts.map(c => (
              <div key={c.k + (c.name || '')}>
                <span className="grow">{c.name && <><bdi className="exn">{c.name}</bdi>: </>}{t('cut_' + c.k)}</span>
                <span className="dig"><bdi dir="ltr">−{Math.max(1, mins(c.sec))}</bdi></span>
              </div>
            ))}
          </div>
        </div>
      ) : over <= 90 && <span style={{ fontWeight: 700 }}>✓ {t('timeFits')}</span>}
    </div>
  );
}
