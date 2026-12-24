// Short beeps via WebAudio (unlocked on the first tap) + vibration
let ctx = null;
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* ignore */ }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
}

// loud mode (default): square waves near full scale – cuts through music in headphones
let loud = true;
export const setLoud = (on) => { loud = on; };

// one tone; `at` = time on the audio clock (default: now). Returns the oscillator so it can be cancelled
function tone({ freq = 880, dur = 0.12, vol = 0.25, strong = false } = {}, at = ctx.currentTime) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = loud && strong ? 'square' : loud ? 'triangle' : 'sine';
  vol = loud ? Math.min(1, vol * (strong ? 3.2 : 2.4)) : vol;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
  return o;
}
export function beep(opts) {
  if (!ctx) return;
  try { tone(opts); } catch { /* ignore */ }
}

const TICK = { freq: 660, dur: 0.08 };
const END = [[880, 0.16], [1175, 0.16], [1568, 0.4]];

// Rest countdown, planned ahead on the audio clock: a phone that slows the page down (screen off) can still play it on time.
// Returns { played(), cancel() }.
export function scheduleRest(endsAt) {
  const none = { played: () => false, cancel() {} };
  if (!ctx) return none;
  try {
    unlockAudio();
    const left = (endsAt - Date.now()) / 1000;
    if (left <= 0.2) return none;
    const tEnd = ctx.currentTime + left;
    const nodes = [];
    for (const k of [3, 2, 1]) if (left > k + 0.05) nodes.push(tone(TICK, tEnd - k));
    for (const off of loud ? [0, 0.9] : [0]) END.forEach(([freq, dur], i) => nodes.push(tone({ freq, dur, strong: true }, tEnd + off + i * 0.2)));
    return {
      played: () => ctx.state === 'running' && ctx.currentTime >= tEnd - 0.05,
      cancel: () => nodes.forEach(o => { try { o.stop(); o.disconnect(); } catch { /* already ended */ } })
    };
  } catch { return none; }
}

// While the screen is off during a rest: a tone far below hearing keeps the audio (and the page) awake until the beep
let hum = null;
export function keepAudioAwake(on) {
  try {
    if (on && ctx && !hum) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 25; g.gain.value = 0.002;
      o.connect(g).connect(ctx.destination); o.start();
      hum = o;
    } else if (!on && hum) { hum.stop(); hum.disconnect(); hum = null; }
  } catch { hum = null; }
}

export function vibrate(pattern) {
  try { navigator.vibrate && navigator.vibrate(pattern); } catch { /* ignore */ }
}

// countdown tick (last 3 s) and end signal
export function signal(kind, { muted, vib = true } = {}) {
  if (kind === 'tick') { if (!muted) beep(TICK); return; }
  if (kind === 'end') {
    if (!muted) {
      const play = (off) => END.forEach(([f, d], i) => setTimeout(() => beep({ freq: f, dur: d, strong: true }), off + i * 200));
      play(0);
      if (loud) play(900); // twice, in case the first one got lost in the music
    }
    if (vib) vibrate(600); // one long buzz: rest is over
    return;
  }
  if (kind === 'pr') { if (!muted) { beep({ freq: 1320, dur: 0.12 }); setTimeout(() => beep({ freq: 1760, dur: 0.25 }), 140); } if (vib) vibrate([70, 90, 70]); return; }
  if (kind === 'phase') { if (!muted) beep({ freq: 1100, dur: 0.25, strong: true }); if (vib) vibrate(150); }
}
