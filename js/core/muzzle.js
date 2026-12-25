/* Where the gun goes when a wall is in its way. A bullet flies along the look of the camera, beside the head; the gun hangs lower and farther in or out, so at a
   corner the reticle may be free while the barrel is in the wall. Then the arms lead it towards the line of the look, as far as it needs, and from there
   the bullet has the way the reticle shows. With a wall straight ahead there is no such place: it is pulled in and the barrel goes up.
   Only the picture: what is hit is what the reticle is on, as ever. */
import { cast, clear } from './world.js';
import { FEEL, OUT } from './player.js';
import { CAMERA } from './rooms.js';
import { clamp, lerp } from './util.js';

/* metres: under the line of the look, so that the reticle stays free; from the body to the grip there; how thick the gun is; room before the muzzle; how far
   behind the muzzle a corner still counts; how far it is pulled in, room the hand keeps before a wall, and
   how far in at most for that; radians the barrel stands up at most */
export const LEAD = { under: .085, fore: .24, thick: .025, gap: .06, near: 2.5, back: .15, hand: .12, deep: .5, most: 1.4, steps: 8 };

/* the point beside the head that the line of the look passes, as cameraOf() has it; somebody else's (mate.js) has no camera, so it is that of an open place */
export function beside(P, pos) {
  const side = P.side < 0 ? -1 : 1, x = Math.cos(P.yaw) * side, z = Math.sin(P.yaw) * side, wide = OUT * Math.abs(P.side), y = pos.y + (P.eye ?? lerp(FEEL.eye, FEEL.eyeLow, P.low)) + .025 - P.dip + (P.reach?.lift || 0) * CAMERA.lift;
  const out = Math.max(0, Math.min(wide * (P.reach?.side ?? 1), cast(pos.x, y, pos.z, x, 0, z, wide + CAMERA.gap, CAMERA.pad, false) - CAMERA.gap)); return { x: pos.x + x * out, y, z: pos.z + z * out };
}
const on = (o, d, t) => ({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }), between = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) });
/* pos: the feet; line: beside(); d: where the look goes; grip, lead: the grip where it is held and where the arms can lead it; long: metres from the grip to the
   muzzle. { k: the share of the way from one to the other, up: radians the barrel has to rise, back: metres it is pulled in } */
export function aside(pos, line, d, grip, lead, long) {
  const { gap, near, steps } = LEAD, far = cast(line.x, line.y, line.z, d.x, d.y, d.z, 60, 0, false), to = on(line, d, Math.max(0, far - .02));
  const fits = (k, thick = LEAD.thick) => { const g = between(grip, lead, k), m = on(g, d, long); if (!clear({ x: pos.x, y: g.y, z: pos.z }, g, thick) || !clear(g, on(m, d, gap), thick)) return false; const x = to.x - m.x, y = to.y - m.y, z = to.z - m.z, l = Math.hypot(x, y, z) || 1, n = Math.min(l, near); return cast(m.x, m.y, m.z, x / l, y / l, z / l, n, 0, false) > n - .03; };
  if (fits(0)) return { k: 0, up: 0, back: 0 };
  /* the look itself is free, so close to it there is a place; past an edge it only just clears, the gun may touch that */
  if (far > long + LEAD.fore) for (const thick of [LEAD.thick, 0]) for (let i = 1; i <= steps; i++) if (fits(i / steps, thick) || !thick && i === steps) { let a = (i - 1) / steps, b = i / steps; for (let n = 0; n < 3; n++) { const c = (a + b) / 2; if (fits(c, thick)) b = c; else a = c; } return { k: b, up: 0, back: 0 }; }
  /* how far it is to the wall from the body, beside it where the gun is */
  const flat = Math.hypot(d.x, d.z) || 1, x = d.x / flat, z = d.z / flat, fore = (grip.x - pos.x) * x + (grip.z - pos.z) * z, free = cast(grip.x - x * fore, grip.y, grip.z - z * fore, x, 0, z, fore + long + gap, LEAD.thick, false) - gap, short = fore + long - free; if (short <= 0) return { k: 0, up: 0, back: 0 };
  const back = clamp(Math.max(Math.min(short, LEAD.back), fore - free + LEAD.hand), 0, LEAD.deep), up = Math.max(0, Math.min(LEAD.most, Math.acos(clamp((free - fore + back) / long, 0, 1))) - Math.asin(clamp(d.y, -1, 1))); return { k: 0, up, back };
}
