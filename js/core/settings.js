/* Everything the player can tune. `show` turns the stored number into text; `pick`: one of a list, a number outside of it means the default. */
export const COLOURS = [['White', '#ffffff'], ['Yellow', '#f7c22d'], ['Green', '#5dff7a'], ['Aqua', '#4df0ff'], ['Pink', '#ff6ad5'], ['Red', '#ff4a3a']];
const SKINS = ['Scavenger', 'Detective', 'Astronaut', 'Andromeda'];   // js/skins.js, in their order
/* degrees a second for 1 of sensitivity, measured in a video of ARC Raiders: 115 turns 287° a second, with a zoom multiplier of 25% 72° */
export const UNIT = 2.5;
/* js/core/combat.js, in their order */
const GUNS = ['Stitcher', 'Anvil', 'Il Toro', 'Ferro'];
const px = v => v ? `${v} px` : 'Hidden';
/* the settings screen shows one block at a time: its id, its name, what is in it */
export const BLOCKS = [['game', 'Game', 'How hard the enemies are and how well you see them'], ['you', 'Character and guns', 'Who you are and what you carry at the start'], ['aim', 'Gamepad', 'How the sticks turn the view, vibration, what each button does'], ['reticle', 'Reticle', 'The circle and the dot in the middle of the screen'], ['picture', 'Picture', 'Full screen, field of view, brightness, how smooth it runs'], ['sound', 'Sound', 'How loud the game and its music are']];
export const SETTINGS = [
  { id: 'level', block: 'game', name: 'Difficulty', hint: 'Stays where you put it. Enemies react and aim better, more of them shoot at once. How many there are is dealt at the start of a run.', min: 0, max: 10, step: .5, def: 3, show: v => v.toFixed(1) },
  { id: 'marks', block: 'game', name: 'Enemy highlight', hint: 'A thin edge of light on enemies, and the reticle turns yellow on them. Off: only real light shows them, in the dark you can miss one.', bool: true, def: true },
  { id: 'skin', block: 'you', name: 'Character', hint: 'Only looks: size, speed and what can be hit stay the same. Models, all CC BY 4.0: Detective by Nilo AI, Astronaut by Charles Cloutier with a helmet by infectedfury, Andromeda by Joe-Louis.', pick: true, min: 0, max: SKINS.length - 1, step: 1, def: 0, show: v => SKINS[v] },
  { id: 'gun1', other: 'gun2', block: 'you', name: 'First gun', hint: 'In your hands at the start, in the buildings and against a friend. Stitcher: fast, for short range. Anvil: heavy revolver. Il Toro: pump shotgun. Ferro: rifle with a single round.', pick: true, min: 0, max: GUNS.length - 1, step: 1, def: 0, show: v => GUNS[v] },
  { id: 'gun2', other: 'gun1', block: 'you', name: 'Second gun', hint: 'The one the swap button brings.', pick: true, min: 0, max: GUNS.length - 1, step: 1, def: 1, show: v => GUNS[v] },
  { id: 'sensX', block: 'aim', name: 'Horizontal sensitivity', hint: `The number of ARC Raiders. 1 is ${UNIT}° a second with the stick all the way over.`, min: 10, max: 400, step: 1, def: 115, show: v => `${v}` },
  { id: 'sensY', block: 'aim', name: 'Vertical sensitivity', hint: 'The number of ARC Raiders, in the same units.', min: 10, max: 400, step: 1, def: 115, show: v => `${v}` },
  { id: 'sensAds', block: 'aim', name: 'Zoom sensitivity', hint: 'The zoom multiplier of ARC Raiders: this share of the two above while you aim.', min: .01, max: 2, step: .01, def: .25, show: v => `${Math.round(v * 100)}%` },
  { id: 'curve', block: 'aim', name: 'Response curve', hint: '1 is the linear curve of ARC Raiders. Higher is calmer near the center.', min: 1, max: 3, step: .1, def: 1, show: v => v.toFixed(1) },
  { id: 'deadRight', block: 'aim', name: 'Right stick dead zone', hint: 'The inner dead zone of ARC Raiders. Raise it if your aim drifts.', min: 0, max: .9, step: .01, def: 0, show: v => `${Math.round(v * 100)}%` },
  { id: 'deadLeft', block: 'aim', name: 'Left stick dead zone', hint: 'The inner dead zone of ARC Raiders. Raise it if the character walks on its own.', min: 0, max: .9, step: .01, def: 0, show: v => `${Math.round(v * 100)}%` },
  { id: 'invertY', block: 'aim', name: 'Invert vertical', bool: true, def: false },
  { id: 'rumble', block: 'aim', name: 'Vibration', bool: true, def: true },
  { id: 'ringSize', block: 'reticle', name: 'Circle size', hint: 'Radius when it does not show the spread. 0 hides the circle.', min: 0, max: 40, step: 1, def: 12, show: px },
  { id: 'ringWidth', block: 'reticle', name: 'Circle thickness', min: .5, max: 5, step: .5, def: 2, show: px },
  { id: 'ringSpread', block: 'reticle', name: 'Circle shows spread', hint: 'Every bullet lands inside it. It gets smaller when you crouch, larger on the move and in long bursts. Off: always one size.', bool: true, def: true },
  { id: 'dotSize', block: 'reticle', name: 'Dot size', hint: '0 hides the dot.', min: 0, max: 6, step: .5, def: 2, show: px },
  { id: 'reticleAlpha', block: 'reticle', name: 'Opacity', min: .1, max: 1, step: .1, def: 1, show: v => `${Math.round(v * 100)}%` },
  { id: 'reticleColour', block: 'reticle', name: 'Color', min: 0, max: COLOURS.length - 1, step: 1, def: 0, show: v => COLOURS[Math.round(v)][0] },
  { id: 'full', block: 'picture', name: 'Full screen', hint: 'Opens with your first press. To leave it, turn this off or hold Esc.', bool: true, def: true },
  { id: 'fov', block: 'picture', name: 'Field of view', hint: 'The number of ARC Raiders, counted up and down. 80 is about 112° across a 16:9 screen.', min: 60, max: 80, step: 1, def: 80, show: v => `${v}°` },
  { id: 'bright', block: 'picture', name: 'Brightness', hint: 'Raise it if you lose enemies in the dark.', min: .5, max: 2, step: .1, def: 1, show: v => `${Math.round(v * 100)}%` },
  { id: 'detail', block: 'picture', name: 'Light detail', hint: 'Lower it if the picture is not smooth. Ultra lights every pixel of the screen, up to 4K, and is meant for a strong graphics card.', min: 0, max: 3, step: 1, def: 2, show: v => ['Low', 'Medium', 'High', 'Ultra'][Math.round(v)] },
  { id: 'shake', block: 'picture', name: 'Camera shake', hint: 'From shots, blasts and hits. It never moves your aim.', min: 0, max: 1, step: .1, def: 1, show: v => v ? `${Math.round(v * 100)}%` : 'Off' },
  { id: 'volume', block: 'sound', name: 'Volume', min: 0, max: 1, step: .05, def: .5, show: v => v ? `${Math.round(v * 100)}%` : 'Off' },
  { id: 'music', block: 'sound', name: 'Music', hint: 'In the menu and in the buildings. It follows the fight, never what an enemy is up to.', min: 0, max: 1, step: .05, def: .5, show: v => v ? `${Math.round(v * 100)}%` : 'Off' },
  { id: 'real', block: 'sound', name: 'New sounds', hint: 'Guns, moves, grenades and hits from sound files. Off: the old synthesised ones.', bool: true, def: true },
];
/* Before version 3 these had other units and other defaults: once all of them start from the new ones, the rest is kept */
const ARC = new Set(['fov', 'sensX', 'sensY', 'sensAds', 'curve', 'deadRight', 'deadLeft']);
export const upgrade = saved => saved && Object.fromEntries(Object.entries(saved).filter(([k]) => !ARC.has(k)));
/* Before version 5 there were six characters: the last one is the second now, those between them are gone */
export const recast = saved => saved && { ...saved, skin: saved.skin === 5 ? 1 : 0 };
export const defaultSettings = () => Object.fromEntries(SETTINGS.map(s => [s.id, s.def]));
/* Saved numbers may be old or broken: take only what fits. */
export function cleanSettings(saved) {
  const out = defaultSettings();
  for (const s of SETTINGS) { const v = saved?.[s.id]; if (s.bool ? typeof v === 'boolean' : s.pick ? Number.isInteger(v) && v >= s.min && v <= s.max : Number.isFinite(v)) out[s.id] = s.bool || s.pick ? v : Math.min(s.max, Math.max(s.min, v)); }
  if (out.gun1 === out.gun2) out.gun2 = out.gun1 === 1 ? 0 : 1; return out;
}
/* The angle up and down, the same on any window. ARC Raiders halves it while aiming with a pistol (80° to 40°), step by step in degrees;
   a sprint leaves it alone */
const RAD = Math.PI / 180, ZOOM = .5;
export const verticalFov = (deg, ads = 0) => deg * RAD * (1 - (1 - ZOOM) * ads);
