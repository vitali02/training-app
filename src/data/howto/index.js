// Full how-to for every exercise (steps, breathing, cues, mistakes, stop, easier / harder)
import mobility from './mobility.js';
import upper from './upper.js';
import lower from './lower.js';
import skill from './skill.js';

export const HOWTO = { ...mobility, ...upper, ...lower, ...skill };
// a few ids share the same movement
for (const [a, b] of [['rope', 'rope_easy'], ['handstand_free', 'hs_free'], ['spanish', 'wall_sit']]) if (!HOWTO[b] && HOWTO[a]) HOWTO[b] = HOWTO[a];
export const howtoFor = (item) => HOWTO[item?.cue] || HOWTO[item?.swapId] || HOWTO[item?.id] || null;
