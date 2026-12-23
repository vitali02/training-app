// Every workout is a bumper plate: one solid color with black print on it.
// Colors saved in the program keep their old values; they are shown as the plate version of the same hue.
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
export function mix(a, b, t) { const A = hex(a), B = hex(b); return toHex(...A.map((v, i) => v + (B[i] - v) * t)); }

const PLATES = {
  '#ffa24c': '#FF7D2E', '#6bb8ff': '#4A9BFF', '#4cd6a4': '#1FC98B', '#c49bff': '#AD85FF',
  '#ff6b9a': '#FF5C8D', '#ffd84c': '#FFC91F', '#7de0e6': '#3BCFDA', '#b8f36b': '#9FDD3A'
};
export const plate = (c) => PLATES[(c || '').toLowerCase()] || c;

const BG = '#000000', TX = '#F5F3EE';
export function dayVars(color) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return {};
  const c = plate(color);
  return {
    '--day': c,
    '--day-deep': mix(BG, c, 0.16),
    '--day-line': mix(BG, c, 0.38),
    '--day-dim': mix(BG, c, 0.52),
    '--day-soft': mix(c, TX, 0.4)
  };
}
