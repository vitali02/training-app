// One how-to entry: Hebrew then English, 7 fields each. Lists are separated by "|".
const L = (s) => (s ? s.split('|').map(x => x.trim()).filter(Boolean) : []);
const lang = (steps, breath, cues, err, stop, easy, hard) => ({ steps: L(steps), breath, cues: L(cues), err: L(err), stop, easy, hard });
export const x = (...a) => ({ he: lang(...a.slice(0, 7)), en: lang(...a.slice(7, 14)) });
