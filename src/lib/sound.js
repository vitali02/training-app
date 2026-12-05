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

export function beep({ freq = 880, dur = 0.12, vol = 0.25 } = {}) {
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur + 0.02);
  } catch { /* ignore */ }
}

export function vibrate(pattern) {
  try { navigator.vibrate && navigator.vibrate(pattern); } catch { /* ignore */ }
}

// countdown tick (last 3 s) and end signal
export function signal(kind, { muted, vib = true } = {}) {
  if (kind === 'tick') { if (!muted) beep({ freq: 660, dur: 0.08 }); return; }
  if (kind === 'end') {
    if (!muted) { beep({ freq: 990, dur: 0.18 }); setTimeout(() => beep({ freq: 990, dur: 0.18 }), 220); setTimeout(() => beep({ freq: 1320, dur: 0.35 }), 440); }
    if (vib) vibrate(600); // one long buzz: rest is over
    return;
  }
  if (kind === 'pr') { if (!muted) { beep({ freq: 1320, dur: 0.12 }); setTimeout(() => beep({ freq: 1760, dur: 0.25 }), 140); } if (vib) vibrate([70, 90, 70]); return; }
  if (kind === 'phase') { if (!muted) beep({ freq: 1100, dur: 0.25 }); if (vib) vibrate(150); }
}
