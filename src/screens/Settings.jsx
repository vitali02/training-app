import { useRef } from 'react';
import { useStore, APP_VERSION } from '../store.jsx';
import { Icon, useUi, BackButton } from '../components.jsx';
import { logout } from '../lib/firebase.js';
import { wristOn, WRIST_WEEKS } from '../data/wrist.js';

export default function Settings() {
  const { t, lang, settings, setSettings, user, sessions, feedback, program, importData, showToast } = useStore();
  const wristNow = wristOn(settings);
  const until = wristNow ? new Date(settings.wrist.until).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'numeric' }) : '';
  const setWrist = (weeks) => setSettings({ wrist: weeks ? { until: Math.max(Date.now(), wristNow ? settings.wrist.until : 0) + weeks * 7 * 864e5 } : null });
  const file = useRef();
  const ui = useUi();

  const exportJson = () => {
    const data = { exportedAt: new Date().toISOString(), version: APP_VERSION, program, sessions, feedback };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `training-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const importJson = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const n = await importData(JSON.parse(await f.text()));
      showToast(t('imported', { n }));
    } catch (err) { showToast(String(err.message || err)); }
    e.target.value = '';
  };

  const Toggle = ({ on, onClick, label }) => (
    <button className="li" onClick={onClick} aria-pressed={on}>
      <span className="grow t">{label}</span>
      <span style={{ width: 52, height: 30, borderRadius: 15, background: on ? 'var(--day)' : 'var(--s3)', position: 'relative', transition: '.2s' }}>
        <span style={{ position: 'absolute', top: 3, insetInlineStart: on ? 25 : 3, width: 24, height: 24, borderRadius: 12, background: on ? '#0F1114' : 'var(--mu)', transition: '.2s' }} />
      </span>
    </button>
  );

  return (
    <div className="screen">
      <div className="row" style={{ gap: 12 }}><BackButton label={t('back')} onClick={() => ui.setTab('home')} /><h1>{t('settings')}</h1></div>
      <div className="card">
        <span className="lbl">{t('language')}</span>
        <div className="seg2">
          <button className={settings.lang === 'en' ? 'on' : ''} onClick={() => setSettings({ lang: 'en' })}>English</button>
          <button className={settings.lang === 'he' ? 'on' : ''} onClick={() => setSettings({ lang: 'he' })}>עברית</button>
        </div>
      </div>
      <div className="li" style={{ justifyContent: 'space-between' }}>
        <span className="t">{t('weeklyGoal')}</span>
        <div className="row" style={{ direction: 'ltr' }}>
          <button className="ib s2" onClick={() => setSettings({ weeklyGoal: Math.max(1, (settings.weeklyGoal || 4) - 1) })}>−</button>
          <span className="num" style={{ fontWeight: 900, fontSize: 20, minWidth: 28, textAlign: 'center' }}>{settings.weeklyGoal || 4}</span>
          <button className="ib s2" onClick={() => setSettings({ weeklyGoal: Math.min(7, (settings.weeklyGoal || 4) + 1) })}>+</button>
        </div>
      </div>
      <div className="card" style={{ gap: 8, border: wristNow ? '1px solid #2B4A66' : undefined }}>
        <div className="row between"><span style={{ fontWeight: 800 }}>🖐 {t('wristTitle')}</span>
          {wristNow && <span className="minichip" style={{ background: '#6BB8FF', color: '#0F1114', borderColor: '#6BB8FF' }}>{t('until')} {until}</span>}</div>
        <span className="lbl" style={{ fontSize: 13 }}>{t('wristSub')}</span>
        {wristNow ? (
          <div className="grid2"><button className="btn ghost" style={{ minHeight: 44 }} onClick={() => setWrist(1)}>{t('wristMore')}</button>
            <button className="btn" style={{ background: '#6BB8FF', height: 44, fontSize: 15 }} onClick={() => setWrist(0)}>{t('wristOff')}</button></div>
        ) : (
          <div className="grid2"><button className="btn ghost" style={{ minHeight: 44 }} onClick={() => setWrist(2)}>{t('wristOn', { n: 2 })}</button>
            <button className="btn" style={{ background: '#6BB8FF', height: 44, fontSize: 15 }} onClick={() => setWrist(WRIST_WEEKS)}>{t('wristOn', { n: WRIST_WEEKS })}</button></div>
        )}
      </div>
      <Toggle on={settings.cuePopups !== false} onClick={() => setSettings({ cuePopups: settings.cuePopups === false, cueHide: settings.cuePopups === false ? {} : settings.cueHide })} label={t('cuePopups')} />
      <Toggle on={!settings.muted} onClick={() => setSettings({ muted: !settings.muted })} label={t('timerSound')} />
      <Toggle on={settings.loud !== false} onClick={() => setSettings({ loud: settings.loud === false })} label={t('loudSound')} />
      <Toggle on={settings.vib !== false} onClick={() => setSettings({ vib: settings.vib === false })} label={t('vibration')} />
      <div className="li" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
        <span className="t">{t('sheetLink')}</span>
        {settings.sheetUrl ? <a className="link wrap" href={settings.sheetUrl} target="_blank" rel="noreferrer">{t('openSheet')} ↗</a> : <span className="lbl">{t('notCreated')}</span>}
      </div>
      <button className="li" onClick={exportJson}><Icon name="down" /><span className="t">{t('exportData')}</span></button>
      <button className="li" onClick={() => file.current.click()}><Icon name="up" /><span className="t">{t('importData')}</span></button>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={importJson} />
      <button className="li" onClick={() => logout()}><Icon name="x" /><span className="grow t">{t('signOut')}</span><span className="lbl wrap">{user?.email}</span></button>
      <div className="lbl" style={{ textAlign: 'center' }}>{t('version')} {APP_VERSION}</div>
    </div>
  );
}
