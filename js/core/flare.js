/* The way of the signal rocket over somebody who has just been shot down. It is shot up a little askew, the air slows it, it
   bounces off ceilings and walls, and where it turns to fall a small parachute opens: it sinks slowly and burns. What it
   has not burnt by then it burns on the floor. Nobody in the game sees it. */
import { meet } from './world.js';

export const WAY = { speed: 13, lean: [.05, .16], gravity: 9.8, air: .06, chute: 4.4, open: .3, bounce: .32, slide: .7, r: .06, step: 1 / 120 };
/* seconds: until it leaves the body (after a head shot later, so that the sound of the head is over); burning; fading at the end */
export const LEAVE = .16, HEAD = .16, BURN = 4, FADE = 1.3;
export const leave = e => LEAVE + (e.head ? HEAD : 0);

export function launch({ x, y, z }, rand = Math.random) {
  const a = rand() * 6.2832, lean = WAY.lean[0] + rand() * (WAY.lean[1] - WAY.lean[0]), s = Math.sin(lean) * WAY.speed;
  return { x, y, z, v: { x: Math.cos(a) * s, y: Math.cos(lean) * WAY.speed, z: Math.sin(a) * s }, t: 0, fall: 0, rest: false };
}
/* one step of WAY.step seconds. Returns how hard it struck something, 0 for nothing */
export function rise(n) {
  const h = WAY.step, { v } = n; n.t += h; if (n.rest) return 0; if (v.y < 0) n.fall += h;
  const k = WAY.air + (WAY.chute - WAY.air) * Math.min(1, n.fall / WAY.open), slow = 1 / (1 + k * Math.hypot(v.x, v.y, v.z) * h); v.y -= WAY.gravity * h; for (const c of ['x', 'y', 'z']) v[c] *= slow;
  let left = 1, hard = 0;
  for (let i = 0; i < 3 && left > 1e-6; i++) {
    const d = { x: v.x * h * left, y: v.y * h * left, z: v.z * h * left }, m = meet(n, d, WAY.r), q = m ? m.k : 1; n.x += d.x * q; n.y += d.y * q; n.z += d.z * q; if (!m) break; left *= 1 - q; n[m.axis] += m.sign * 1e-4;
    const into = Math.abs(v[m.axis]); hard = Math.max(hard, into); if (m.axis === 'y' && m.sign > 0 && into < 2) { n.rest = true; v.x = v.y = v.z = 0; break; } for (const c of ['x', 'y', 'z']) v[c] *= WAY.slide; v[m.axis] = m.sign * into * WAY.bounce;
  }
  return hard;
}
/* how bright it burns, 0 to 1 */
export const heat = t => t < 0 || t > BURN ? 0 : Math.min(1, .55 + t * 1.5) * Math.min(1, (BURN - t) / FADE);
