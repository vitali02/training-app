import { useRef } from 'react';
import { useStore, APP_VERSION } from '../store.jsx';
import { Icon, useUi, BackButton } from '../components.jsx';
import { logout } from '../lib/firebase.js';

export default function Settings() {
  const { t, settings, setSettings, user, sessions, feedback, program, importData, showToast } = useStore();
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
