/* Noclip: she flies through everything, where she looks. It takes the place of the step of her body (player.js) until it is let go; then she stands on the floor below, or
   on the nearest free place if that is inside something. Sprint is fast, Aim slow, Jump goes up and Crouch down. For looking around while a level is being made (modes/yard.js). */
import { hits, support } from './world.js';
import { FEEL } from './player.js';
import { ease } from './util.js';

const PACE = 9, FAST = 28, SLOW = 2.6, SOFT = 9;   // metres a second; how quickly it follows the stick
export const flying = P => !!P.ghost;
export function fly(P, on) {
  if (on === flying(P)) return; if (!on) { delete P.step; P.ghost = null; P.go('run'); P.v = { x: 0, y: 0, z: 0 }; P.grounded = false; return; }
  P.ghost = { v: { x: 0, y: 0, z: 0 } }; Object.assign(P, { down: 0, move: null, melee: null, soon: null, nade: null, hook: null, flung: null, healing: null, reload: 0, swap: 0, lock: false, spring: 0, low: 0, want: 0, goal: 0 }); P.go('run');
  P.step = (h, input) => {
    const { held } = input, pace = held.sprint ? FAST : held.aim ? SLOW : PACE, c = Math.cos(P.pitch), s = Math.sin(P.yaw), k = Math.cos(P.yaw), v = P.ghost.v, y = -input.y, want = { x: (s * c * y + k * input.x) * pace, y: (Math.sin(P.pitch) * y + (held.jump ? .7 : 0) - (held.slide ? .7 : 0)) * pace, z: (-k * c * y + s * input.x) * pace };
    for (const a in want) { v[a] = ease(v[a], want[a], SOFT, h); P.p[a] += v[a] * h; } Object.assign(P, { v: { x: 0, y: 0, z: 0 }, body: P.yaw, grounded: true, state: 'run', running: false, sprint: false, ads: 0, zoom: 0, eye: FEEL.eye, quiet: 0, side: ease(P.side, P.shoulder, 12, h) }); P.heard = [...input.pressed]; return false;
  };
}
/* where somebody may stand who lets go at p; nav: the ways of the level, for when that is inside something */
export function land(p, nav, bounds) {
  const inside = p.x > bounds.x0 + 1 && p.x < bounds.x1 - 1 && p.z > bounds.z0 + 1 && p.z < bounds.z1 - 1, y = support(p.x, p.z, p.y + .1, .2); if (inside && y > (nav.level.base || 0) - .1 && !hits(p.x, p.z, y, FEEL.tall, FEEL.radius).length) return { x: p.x, y: Math.max(y, Math.min(p.y, y + 30)), z: p.z };
  let best = null, score = Infinity; for (let i = 0; i < nav.n; i++) { if (nav.blocked[i]) continue; const d = Math.hypot(nav.X[i] - p.x, (nav.Y[i] - p.y) * 1.5, nav.Z[i] - p.z); if (d < score) { score = d; best = i; } } return { x: nav.X[best], y: nav.Y[best], z: nav.Z[best] };
}
