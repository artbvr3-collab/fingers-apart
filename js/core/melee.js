/* The shock baton: a blow at arm's length, with the gun in the hand or on the back. The player's step (player.js) runs its clock,
   here is whom it is meant for and what it does. It breaks a reload off, nobody shoots during it, and it makes no noise for the
   building. The shock holds the enemy until the next blow can land, which makes it worth going so near; four of them for somebody unhurt.
   All of it is ours, not of ARC Raiders. Like the guns, these numbers never depend on the difficulty. */
import { clear, meet } from './world.js';
import { clamp, wrap } from './util.js';

/* seconds: the whole blow, until it lands, until the next one may begin. metres from body to body, half the angle in front in which somebody
   is hit. leap: from how far the step before the blow still carries, how near it goes, at most so fast, half its angle; it ends with the blow */
export const BATON = { time: .56, hit: .17, next: .46, reach: 1.75, wide: .9, damage: 40, daze: .5, push: 2.6, leap: { from: 3, to: 1.05, fast: 9, wide: .6 } };

const chest = p => ({ x: p.x, y: p.y + 1.1, z: p.z });
/* nothing solid between two chests, and no glass, which looks go through: that is asked for in short pieces, as meet() knows only what is near */
function open(a, b) {
  if (!clear(a, b)) return false; const d = { x: (b.x - a.x) / 8, y: (b.y - a.y) / 8, z: (b.z - a.z) / 8 }; for (let i = 0; i < 8; i++) if (meet({ x: a.x + d.x * i, y: a.y + d.y * i, z: a.z + d.z * i }, d, .01)) return false; return true;
}
/* the nearest enemy within `far` metres and `wide` radians of the look, with nothing between, no glass either; null: nobody */
export function before(P, foes, far, wide) {
  let best = null, near = far; for (const f of foes || []) {
    if (f.dead > 0 || Math.abs(f.p.y - P.p.y) > 1.1) continue; const x = f.p.x - P.p.x, z = f.p.z - P.p.z, d = Math.hypot(x, z);
    if (d < near && (d < .5 || Math.abs(wrap(Math.atan2(x, -z) - P.yaw)) < wide) && open(chest(P.p), chest(f.p))) { near = d; best = f; }
  } return best;
}
/* once a step while P.melee runs, after the player has moved */
export function club(eng) {
  const { player: P, foes, mode } = eng, m = P.melee; if (!m) return; const { leap } = BATON;
  if (!m.meant) { m.meant = true; const f = m.at = before(P, foes, leap.from, leap.wide); if (f) { const d = Math.hypot(f.p.x - P.p.x, f.p.z - P.p.z) || 1, v = clamp((d - leap.to) / BATON.hit, 0, leap.fast); m.leap = v > .5 ? { x: (f.p.x - P.p.x) / d * v, z: (f.p.z - P.p.z) / d * v } : null; } }
  if (m.done || m.t < BATON.hit) return; m.done = true; if (m.leap) { P.v.x *= .2; P.v.z *= .2; } const f = before(P, foes, BATON.reach, BATON.wide); if (!f) return;
  const x = f.p.x - P.p.x, z = f.p.z - P.p.z, d = Math.hypot(x, z) || 1; mode.clubbed?.(f, { x: x / d, z: z / d });
}
