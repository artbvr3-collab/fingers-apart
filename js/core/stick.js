/* From raw stick numbers to intent. Both stages are radial: the direction the thumb
   chose is never bent towards an axis, only the length is reshaped. */
import { clamp } from './util.js';
import { UNIT } from './settings.js';

const OUTER = 0.97;   // worn sticks rarely reach a clean 1.0 in every direction

/* Length 0 inside the dead zone, then growing from 0 (no jump at its edge) to 1. */
export function deadzone(x, y, inner) {
  const m = Math.hypot(x, y);
  if (!(m > inner)) return { x: 0, y: 0, m: 0 };
  const k = clamp((m - inner) / (OUTER - inner), 0, 1);
  return { x: x / m * k, y: y / m * k, m: k };
}

/* Response curve: 1 is linear, more makes the centre of the stick calmer. */
export const curve = (m, power) => Math.pow(clamp(m, 0, 1), power);

/* Turn speed in radians per second: right and up are positive. `ads` runs 0..1. */
export function lookRate(x, y, s, ads = 0) {
  const d = deadzone(x, y, s.deadRight);
  if (!d.m) return { yaw: 0, pitch: 0 };
  const k = curve(d.m, s.curve) / d.m * (1 + (s.sensAds - 1) * ads) * UNIT * Math.PI / 180;
  return { yaw: d.x * k * s.sensX, pitch: -d.y * k * s.sensY * (s.invertY ? -1 : 1) };
}
