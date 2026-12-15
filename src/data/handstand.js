// Vitali's own handstand rules – shown on every handstand exercise
export const HANDSTAND_IDS = ['hs_wall', 'hs_c2w', 'hs_toe_pulls', 'hs_free', 'c2w', 'toe_pulls', 'kickups', 'handstand_free', 'shoulder_taps', 'wall_walk'];
export const isHandstand = (item) => !!item && !item.isAlt && (HANDSTAND_IDS.includes(item.id) || HANDSTAND_IDS.includes(item.cue));
export const HANDSTAND_RULES = {
  he: ['פתח את כף היד כמה שיותר', 'אחוז באדמה', ['איזון:', 'נופל לכיוון הגב ← לוחצים את האדמה', 'נופל לכיוון הבטן ← נשענים על שורש כף היד']],
  en: ['Open the hands as wide as you can', 'Grip the floor', ['Balance:', 'Falling toward the back → press the floor', 'Falling toward the belly → lean on the heel of the hand']]
};
