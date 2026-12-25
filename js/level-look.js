/* What every level for two draws in the same way (js/modes/level.js); the look of one level calls these (yard-look.js) */
import { hex } from './shapes.js';
import { BEAM, beamOf } from './core/level-foes.js';

/* the sheets of paper on the walls; one that nobody has read yet catches the light */
export function paperThings(items, scene, { mode: { papers, log } }) {
  const { eye } = scene; papers.forEach(({ at }, id) => { if (!at) return; const [x, v, y, way] = at; if (Math.hypot(x - eye.x, -v - eye.z) > 26) return; const flat = way % 180 === 0, l = log.papers.includes(id) ? .12 : .5, size = [flat ? .34 : .014, .46, flat ? .014 : .34];
    items.push({ mesh: scene.cap2, m: new Float32Array([size[0], 0, 0, 0, 0, size[1], 0, 0, 0, 0, size[2], 0, x, y + 1.5, -v, 1]), size, tint: hex('#e6dcc0'), glow: [.9 * l, .8 * l, .55 * l, 1], noShadow: true }); });
}
/* the beam of a sniper: thin while it follows somebody, bright when it stands still; the line of his shot for a moment. T: seconds */
export function beamThings(items, scene, eng, T) {
  const ray = ({ from: a, dir: d, far }, thick, glow) => items.push({ mesh: scene.cap, a: [a.x, a.y, a.z], b: [a.x + d.x * far, a.y + d.y * far, a.z + d.z * far], r: [thick, thick], glow, alpha: glow[3], noShadow: true });
  const until = l => { for (const q of [eng.player, eng.mate]) if (q?.p && !(q.down > 0)) { const x = q.p.x - l.from.x, y = q.p.y + 1.1 - l.from.y, z = q.p.z - l.from.z, s = x * l.dir.x + y * l.dir.y + z * l.dir.z; if (s > 0 && s < l.far && Math.hypot(x - l.dir.x * s, z - l.dir.z * s) < .3) l.far = s - .2; } return l; };   // it ends on a body
  for (const f of eng.foes) if (f.sniper && f.dead <= 0 && f.low < .5 && !f.moving) { const lock = f.charge > 1 - BEAM.lock / BEAM.time; ray(until(beamOf(f)), lock ? .015 : .006, lock ? [6, .5, .2, 1] : [2.4 * (.35 + f.charge), .1, .06, .5]); }
  for (const s of eng.mode.traces || []) { s.t0 ??= T; const k = 1 - (T - s.t0) / .3; if (k > 0) ray(s, .03 * k, [5 * k, 4 * k, 2.6 * k, k]); }
}
