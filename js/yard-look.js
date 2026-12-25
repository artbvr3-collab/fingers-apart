/* What moves and shines in the Freight Yard besides people, drawn from its record (core/yard-log.js): levers and the lamps of their lines, containers, the
   crane, signs at the doors that hang on a line, the mist of the gas. The colours of the lines are those of the cables on the walls (dress-freight.js). */
import { hex } from './shapes.js';
import { FREIGHT_YARD as Y, TOP } from './core/freight.js';
import { PAPERS } from './core/yard-papers.js';
import { yardShapes, put } from './yard-shapes.js';
import { on, holder } from './core/yard-log.js';
import { striderThings, striderLights, striderReady } from './strider-look.js';
import { TIME } from './core/boss.js';
import { machineThings } from './machine-look.js';
import { BEAM, beamOf } from './core/yard-foes.js';

export const LINE = { flood: [1.9, 1.95, 2.1], gates: [2.6, 1.35, .2], vent: [.25, 2.3, .7], crane: [.3, .95, 3] };
const IRON = hex('#33383c'), PALE = hex('#a9aeb2'), YELLOW = hex('#d9a520'), FAR = 60, UPON = .02, THROW = 9; const arms = new Map();   // how the arm of each lever stands now
/* lamps that show whether a line is on: [line, x, v, y], beside the doors, at the mouths of the tunnel, on the crane */
const LAMPS = [['gates', -21.7, 22.7, 3.4], ['gates', -21.7, 30.3, 3.4], ['gates', 39.1, 54.7, 3.4], ['gates', 46.7, 54.7, 3.4], ['vent', -28.2, 80.8, 1.3], ['vent', 26, 52.2, 1.3], ['crane', -19.6, 43.8, 2.6], ['crane', -2.2, 68.2, TOP + 1.3], ['flood', -19.6, 22.4, 5.8], ['flood', 19.6, 22.4, 5.8]];

/* the walking crane, alive or as a wreck */
function giantThings(items, scene, eng, T, flashes) {
  const { mode } = eng, b = mode.beast, pose = b?.pose || mode.wreck; if (!pose) return; const at = b ? b.t / (TIME[b.act] || 1) : 0, dying = b?.act === 'dying' ? b.t / TIME.dying : 0;
  const how = b ? { t: T, broken: b.broken, armour: b.phase > 2 ? 0 : 1, load: b.load, hot: b.act === 'press' || b.act === 'sink' ? at : b.vents ? 1 : 0, rage: b.act === 'howl' || b.act === 'reel' || b.act === 'charge' || b.act === 'sweep' ? 1 : b.phase === 3 ? .4 : 0, lit: dying > .2 ? Math.max(0, 1 - dying * 1.2) * (Math.sin(T * 40) > -.3) : 1 } : { t: T, broken: [true, false, false, true], armour: 0, load: true, lit: 0 };
  striderThings(items, scene, pose, how); flashes?.push(...striderLights(pose, how)); if (b?.kick > .4 && pose.cab.muzzle) { const { x, y, z } = pose.cab.muzzle; flashes?.push({ at: [x, y, z], dir: [Math.sin(pose.cab.yaw), 0, -Math.cos(pose.cab.yaw)], reach: 8, colour: [6 * b.kick, 3.3 * b.kick, 1.3 * b.kick] }); }
}
export function yardThings(items, scene, eng, flashes) {
  striderReady(scene);   // its shapes are made with the first picture of the yard, not when it comes: that was a jolt of a tenth of a second
  const { mode: { log, lift }, level } = eng, { eye } = scene, T = performance.now() / 1000, box = (x, y, z, sx, sy, sz, more) => items.push({ mesh: scene.cap2, m: new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]), size: [sx, sy, sz], ...more }), near = (x, z, d = FAR) => Math.hypot(x - eye.x, z - eye.z) < d, dark = c => [...c.map(v => v * .06), 1];
  const shine = (line, x, y, z, s = .16) => box(x, y, z, s, s, s, { glow: on(log, line) ? [...LINE[line], 1] : [.5 + .3 * Math.sin(T * 3), .03, .02, 1], noShadow: true });
  /* a lever: a plate on the wall, the arm up or down, its lamp in the colour of the line */
  const S = yardShapes(scene), mesh = (name, m, more) => items.push({ mesh: S[name], m, ...more }), dt = Math.min(.1, T - (arms.t ?? T)); arms.t = T;
  const lever = (id, x, y, z, turn, live, line) => { const to = live ? .1 : 2.1, was = arms.get(id) ?? to, k = was + (to - was) * Math.min(1, dt * THROW); arms.set(id, k); const s = Math.sin(turn), c = Math.cos(turn); mesh('panel', put(x, y, z, turn)); mesh('arm', put(x + s * .07, y + 1.34, z + c * .07, turn, k)); box(x + s * .07, y + 1.95, z + c * .07, Math.abs(c) * .3 + .03, .13, Math.abs(s) * .3 + .03, { glow: live ? [...LINE[line], 1] : dark(LINE[line]), noShadow: true }); };
  for (const { line, x, v, y, way } of Y.levers) if (near(x, -v, 40)) { const s = way === 180 ? 1 : -1; lever(line + y, x, y, -v - .45 * s, s > 0 ? 0 : Math.PI, on(log, line), line); }
  for (const [line, x, v, y] of LAMPS) if (near(x, -v)) shine(line, x, y, -v);
  { const { x, v, y } = Y.pull; if (near(x, -v)) { box(x - .42, y + 1.05, -v, .3, 2.1, .6, { tint: IRON }); lever('pull', x - .25, y, -v, Math.PI / 2, !lift?.held, 'crane'); shine('crane', x - .3, y + 2.2, -v, .14); } }
  /* the sheets of paper on the walls; one that nobody has read yet catches the light */
  PAPERS.forEach(({ at }, id) => { if (!at) return; const [x, v, y, way] = at; if (!near(x, -v, 26)) return; const flat = way % 180 === 0, l = log.papers.includes(id) ? .12 : .5; box(x, y + 1.5, -v, flat ? .34 : .014, .46, flat ? .014 : .34, { tint: hex('#e6dcc0'), glow: [.9 * l, .8 * l, .55 * l, 1], noShadow: true }); });
  { const { x, y, z, holds } = level.chests[0]; if (holds.length && near(x, z, 40)) box(x, y + .95 + Math.sin(T * 2) * .04, z, .5, .07, .5, { glow: [2.4, 1.7, .4, .8], noShadow: true }); }   // the chest with the hooks
  /* containers: where they stand, and the one that hangs on the hook */
  const body = (who, x, y, z, along) => { mesh(who, put(x, y, z, along === 'x' ? 0 : Math.PI / 2)); };
  for (const s of Y.slots) { const who = holder(log, s.id); if (who && !(lift?.box === who && lift.off)) body(who, s.x, s.y + UPON, -s.v, s.along); else if (who === null && s.name && s.y === 0 && near(s.x, -s.v, 40)) for (const q of [-1, 1]) s.along === 'x' ? box(s.x, .02, -s.v + q * 1.25, 6, .02, .08, { tint: YELLOW }) : box(s.x + q * 1.25, .02, -s.v, .08, .02, 6, { tint: YELLOW }); }
  /* the crane: a beam across the yard, a trolley on it, ropes and the frame that grips a container */
  const { bridge } = Y, at = lift?.at || { x: 9, v: bridge.v, y: 5.2 }, bz = -at.v; mesh('bridge', put(0, bridge.y0, bz)); for (const s of [-1, 1]) box(s * 14, bridge.y0 - .06, bz, .5, .08, .3, { glow: on(log, 'crane') ? [3.2, 2.6, 1.5, 1] : [.1, .09, .07, 1], noShadow: true });
  /* its two masts, with lamps for the air: the landmark that is seen over the walls from nearly everywhere outside */
  for (const s of [-1, 1]) { const x = s * 20.6; mesh('mast', put(x, 8.3, bz)); items.push({ mesh: scene.cap, a: [x, 20, bz], b: [s * 6, bridge.y1, bz], r: [.05, .05], tint: PALE, noShadow: true }); for (const [y, size] of [[20.6, .42], [14.6, .26]]) box(x, y, bz, size, size, size, { glow: [1.2 + 4.5 * Math.max(0, Math.sin(T * 1.6)) ** 3, .09, .04, 1], noShadow: true }); }
  mesh('trolley', put(at.x, bridge.y1 + .06, bz)); const low = at.y + 2.75, long = bridge.y0 - low; if (long > .05) for (const s of [-1, 1]) for (const q of [-1, 1]) box(at.x + s * .5, low + .3 + (long - .3) / 2, bz + q * .4, .04, long - .3, .04, { tint: PALE }); mesh('grab', put(at.x, at.y + 2.62, bz, at.along === 'v' ? Math.PI / 2 : 0)); shine('crane', at.x, bridge.y1 + .95, bz, .2);
  machineThings(items, scene, eng, T); giantThings(items, scene, eng, T, flashes);
  /* the beam of the sniper: thin while it follows somebody, bright when it stands still; the line of his shot for a moment */
  const ray = ({ from: a, dir: d, far }, thick, glow) => items.push({ mesh: scene.cap, a: [a.x, a.y, a.z], b: [a.x + d.x * far, a.y + d.y * far, a.z + d.z * far], r: [thick, thick], glow, alpha: glow[3], noShadow: true });
  const until = l => { for (const q of [eng.player, eng.mate]) if (q?.p && !(q.down > 0)) { const x = q.p.x - l.from.x, y = q.p.y + 1.1 - l.from.y, z = q.p.z - l.from.z, s = x * l.dir.x + y * l.dir.y + z * l.dir.z; if (s > 0 && s < l.far && Math.hypot(x - l.dir.x * s, z - l.dir.z * s) < .3) l.far = s - .2; } return l; };   // it ends on a body
  for (const f of eng.foes) if (f.sniper && f.dead <= 0 && f.low < .5 && !f.moving) { const lock = f.charge > 1 - BEAM.lock / BEAM.time; ray(until(beamOf(f)), lock ? .015 : .006, lock ? [6, .5, .2, 1] : [2.4 * (.35 + f.charge), .1, .06, .5]); }
  for (const s of eng.mode.traces || []) { s.t0 ??= T; const k = 1 - (T - s.t0) / .3; if (k > 0) ray(s, .03 * k, [5 * k, 4 * k, 2.6 * k, k]); }
  if (lift?.off) { if (lift.box === 'load') mesh('ballast', put(at.x, at.y, bz)); else body(lift.box, at.x, at.y, bz, at.along || 'x'); }
  if (log.goal === 'up') for (const q of Y.pads) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2, hot = lift?.held && Math.hypot(q.x - at.x, q.v - at.v) < .3; items.push({ mesh: scene.cap, a: [q.x + Math.sin(a) * 1.7, .03, -q.v + Math.cos(a) * 1.7], b: [q.x + Math.sin(a + .5) * 1.7, .03, -q.v + Math.cos(a + .5) * 1.7], r: [.07, .07], glow: hot ? [4, .4, .1, 1] : [1.6, 1.1, .2, .8], noShadow: true }); }
}
/* with the smoke that is there already */
export function misty(haze, eng) { const more = mist(eng), { p } = eng.player; return more.length ? { clouds: haze?.clouds || [], puffs: [...(haze?.puffs || []), ...more], me: [p.x, p.y + 1.1, p.z] } : haze; }
/* the mist where gas lies, near the camera: { at, r, thick } for the haze of gl-site.js */
export function mist({ level, player: { p } }) {
  if (!(level.gas > .02) || p.y > 1.5) return []; let best = null, score = 14; for (const [a, b, c, d] of Y.gas) { const x = Math.max(a + 1.2, Math.min(c - 1.2, p.x)), z = Math.max(-d + 1.2, Math.min(-b - 1.2, p.z)), q = Math.hypot(x - p.x, z - p.z, (p.y + 3.4) * .7); if (q < score) { score = q; best = [x, -2.3, z]; } }
  return best && score < 14 ? [p.y < -1 ? { at: best, r: 7, thick: .16 * level.gas, hot: 0 } : { at: best, r: 2.1, thick: .5 * level.gas, hot: 0 }] : [];
}
