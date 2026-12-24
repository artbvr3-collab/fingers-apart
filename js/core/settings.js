/* Everything the player can tune. `show` turns the stored number into text; `pick`: one of a list, a number outside of it means the default. */
export const COLOURS = [['White', '#ffffff'], ['Yellow', '#f7c22d'], ['Green', '#5dff7a'], ['Aqua', '#4df0ff'], ['Pink', '#ff6ad5'], ['Red', '#ff4a3a']];
const SKINS = ['Scavenger', 'Lightkeeper', 'Night diver', 'Dune courier', 'Operative', 'Detective'];   // js/skins.js, in their order
const HIT_SETS = ['Punch', 'Arcade', 'Signal'];   // the sets of js/hits.js, in their order
/* degrees a second for 1 of sensitivity, measured in a video of ARC Raiders: 115 turns 287° a second, with a zoom multiplier of 25% 72° */
export const UNIT = 2.5;
const px = v => v ? `${v} px` : 'hidden';
export const SETTINGS = [
  { id: 'level', head: 'Buildings', name: 'Difficulty', hint: 'Stays where you put it. Enemies react and aim better, more of them shoot at once. How many there are is dealt at the start of a run.', min: 0, max: 10, step: .5, def: 3, show: v => v.toFixed(1) },
  { id: 'fov', head: 'As in ARC Raiders', name: 'Field of view', hint: 'The number of ARC Raiders, counted up and down. 80 is about 112° across a 16:9 screen.', min: 60, max: 80, step: 1, def: 80, show: v => `${v}°` },
  { id: 'sensX', name: 'Horizontal sensitivity', hint: `The number of ARC Raiders. 1 is ${UNIT}° a second with the stick all the way over.`, min: 10, max: 400, step: 1, def: 115, show: v => `${v}` },
  { id: 'sensY', name: 'Vertical sensitivity', hint: 'The number of ARC Raiders, in the same units.', min: 10, max: 400, step: 1, def: 115, show: v => `${v}` },
  { id: 'sensAds', name: 'Zoom sensitivity', hint: 'The zoom multiplier of ARC Raiders: this share of the two above while you aim.', min: .01, max: 2, step: .01, def: .25, show: v => `${Math.round(v * 100)}%` },
  { id: 'curve', name: 'Response curve', hint: '1 is the linear curve of ARC Raiders. Higher is calmer near the center.', min: 1, max: 3, step: .1, def: 1, show: v => v.toFixed(1) },
  { id: 'deadRight', name: 'Right stick dead zone', hint: 'The inner dead zone of ARC Raiders. Raise it if your aim drifts.', min: 0, max: .9, step: .01, def: 0, show: v => `${Math.round(v * 100)}%` },
  { id: 'deadLeft', name: 'Left stick dead zone', hint: 'The inner dead zone of ARC Raiders. Raise it if the character walks on its own.', min: 0, max: .9, step: .01, def: 0, show: v => `${Math.round(v * 100)}%` },
  { id: 'invertY', name: 'Invert vertical', bool: true, def: false },
  { id: 'skin', head: 'Picture', name: 'Skin', hint: 'What you wear. Only looks: size, speed and what can be hit stay the same. Detective: model by Nilo AI, CC BY 4.0.', pick: true, min: 0, max: SKINS.length - 1, step: 1, def: 0, show: v => SKINS[v] },
  { id: 'bright', name: 'Brightness', hint: 'Raise it if you lose enemies in the dark.', min: .5, max: 2, step: .1, def: 1, show: v => `${Math.round(v * 100)}%` },
  { id: 'marks', name: 'Enemy highlight', hint: 'A thin edge of light on enemies, and the reticle turns yellow on them. Off: only real light shows them, in the dark you can miss one.', bool: true, def: true },
  { id: 'detail', name: 'Light detail', hint: 'Lower it if the picture is not smooth.', min: 0, max: 2, step: 1, def: 2, show: v => ['low', 'medium', 'high'][Math.round(v)] },
  { id: 'volume', head: 'Sound and feel', name: 'Volume', min: 0, max: 1, step: .05, def: .5, show: v => v ? `${Math.round(v * 100)}%` : 'off' },
  { id: 'real', name: 'New sounds', hint: 'Guns, moves, grenades and hits from sound files. Off: the old synthesised ones.', bool: true, def: true },
  { id: 'hits', name: 'Hit sounds', hint: 'Body, shield, head and kill. Move it to hear a set. Only with the new sounds.', min: 0, max: HIT_SETS.length - 1, step: 1, def: 0, show: v => HIT_SETS[Math.round(v)] },
  { id: 'shake', name: 'Camera shake', hint: 'From shots, blasts and hits. It never moves your aim.', min: 0, max: 1, step: .1, def: 1, show: v => v ? `${Math.round(v * 100)}%` : 'off' },
  { id: 'rumble', name: 'Vibration', bool: true, def: true },
  { id: 'ringSize', head: 'Reticle', name: 'Circle size', hint: 'Radius. 0 hides the circle.', min: 0, max: 40, step: 1, def: 12, show: px },
  { id: 'ringWidth', name: 'Circle thickness', min: .5, max: 5, step: .5, def: 2, show: px },
  { id: 'ringSpread', name: 'Circle shows spread', hint: 'It opens to where bullets can go from the hip and closes when you aim.', bool: true, def: true },
  { id: 'dotSize', name: 'Dot size', hint: '0 hides the dot.', min: 0, max: 6, step: .5, def: 2, show: px },
  { id: 'reticleAlpha', name: 'Reticle opacity', min: .1, max: 1, step: .1, def: 1, show: v => `${Math.round(v * 100)}%` },
  { id: 'reticleColour', name: 'Reticle color', min: 0, max: COLOURS.length - 1, step: 1, def: 0, show: v => COLOURS[Math.round(v)][0] },
];
/* Before version 3 these had other units and other defaults: once all of them start from the new ones, the rest is kept */
const ARC = new Set(['fov', 'sensX', 'sensY', 'sensAds', 'curve', 'deadRight', 'deadLeft']);
export const upgrade = saved => saved && Object.fromEntries(Object.entries(saved).filter(([k]) => !ARC.has(k)));
export const defaultSettings = () => Object.fromEntries(SETTINGS.map(s => [s.id, s.def]));
/* Saved numbers may be old or broken: take only what fits. */
export function cleanSettings(saved) {
  const out = defaultSettings();
  for (const s of SETTINGS) { const v = saved?.[s.id]; if (s.bool ? typeof v === 'boolean' : s.pick ? Number.isInteger(v) && v >= s.min && v <= s.max : Number.isFinite(v)) out[s.id] = s.bool || s.pick ? v : Math.min(s.max, Math.max(s.min, v)); }
  return out;
}
/* The angle up and down, the same on any window. ARC Raiders halves it while aiming with a pistol (80° to 40°), step by step in degrees;
   a sprint leaves it alone */
const RAD = Math.PI / 180, ZOOM = .5;
export const verticalFov = (deg, ads = 0) => deg * RAD * (1 - (1 - ZOOM) * ads);
