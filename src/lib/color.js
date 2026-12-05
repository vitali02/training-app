// Day color theming: CSS variables for a workout's own color (accents, tinted surfaces)
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
export function mix(a, b, t) { const A = hex(a), B = hex(b); return toHex(...A.map((v, i) => v + (B[i] - v) * t)); }
const BG = '#0F1114', TX = '#F2F4F6';
export function dayVars(color) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return {};
  return {
    '--day': color,
    '--day-deep': mix(BG, color, 0.1),
    '--day-line': mix(BG, color, 0.3),
    '--day-dim': mix(BG, color, 0.5),
    '--day-soft': mix(color, TX, 0.55)
  };
}
