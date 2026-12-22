/* Everything the player can tune. `show` turns the stored number into text. */
export const SETTINGS = [
  { id: 'fov', name: 'Field of view', hint: 'Horizontal. Wider shows more, but enemies look smaller.', min: 60, max: 110, step: 1, def: 80, show: v => `${v}°` },
  { id: 'sensX', name: 'Turn speed', hint: 'Left and right, with the stick all the way over.', min: 60, max: 420, step: 5, def: 230, show: v => `${v}°/s` },
  { id: 'sensY', name: 'Vertical speed', hint: 'Usually lower than horizontal.', min: 40, max: 300, step: 5, def: 150, show: v => `${v}°/s` },
  { id: 'sensAds', name: 'Speed while aiming', hint: 'Share of normal speed while you hold aim.', min: .2, max: 1, step: .05, def: .6, show: v => `${Math.round(v * 100)}%` },
  { id: 'curve', name: 'Response curve', hint: '1 is linear. Higher is calmer near the center.', min: 1, max: 3, step: .1, def: 1.5, show: v => v.toFixed(1) },
  { id: 'deadRight', name: 'Right stick dead zone', hint: 'Raise it if your aim drifts.', min: 0, max: .3, step: .01, def: .07, show: v => `${Math.round(v * 100)}%` },
  { id: 'deadLeft', name: 'Left stick dead zone', hint: 'Raise it if the character walks on its own.', min: 0, max: .3, step: .01, def: .12, show: v => `${Math.round(v * 100)}%` },
  { id: 'invertY', name: 'Invert vertical', bool: true, def: false },
  { id: 'volume', name: 'Volume', min: 0, max: 1, step: .05, def: .5, show: v => v ? `${Math.round(v * 100)}%` : 'off' },
  { id: 'shake', name: 'Camera shake', hint: 'From shots, blasts and hits. It never moves your aim.', min: 0, max: 1, step: .1, def: 1, show: v => v ? `${Math.round(v * 100)}%` : 'off' },
  { id: 'rumble', name: 'Vibration', bool: true, def: true },
];
/* The first version had calmer defaults and stored them even when nobody had touched them:
   a number still equal to the old default follows the new one. */
const OLD = { sensX: 200, sensY: 130, sensAds: .55, curve: 1.7 };
export const upgrade = saved => saved && Object.fromEntries(Object.entries(saved).filter(([k, v]) => OLD[k] !== v));
export const defaultSettings = () => Object.fromEntries(SETTINGS.map(s => [s.id, s.def]));
/* Saved numbers may be old or broken: take only what fits. */
export function cleanSettings(saved) {
  const out = defaultSettings();
  for (const s of SETTINGS) { const v = saved?.[s.id]; if (s.bool ? typeof v === 'boolean' : Number.isFinite(v)) out[s.id] = s.bool ? v : Math.min(s.max, Math.max(s.min, v)); }
  return out;
}
/* vertical angle for a 16:9 screen of this horizontal field of view: the same height on any window */
export const verticalFov = (deg, ads = 0) => 2 * Math.atan(Math.tan(deg * Math.PI / 360) * 9 / 16 * (1 - .3 * ads));
