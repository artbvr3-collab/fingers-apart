/* Nothing of a person is inside what they climb or vault, whatever the pose says. figure.js makes the pose, and here every part of it is moved out of the real
   boxes of the place: the trunk, the gun, the hands and the feet. What is left, a fold of cloth or
   a finger, the shader keeps on the surface (glsl-people.js). Places here are metres in the world. */
import { clamp } from './core/util.js';
import { hits } from './core/world.js';

const NEAR = 1.1, LOW = .12, MOST = 4;   // metres around the body in which a box counts; what is lower than this over the feet is a floor; so many boxes at once
export const BOXES = MOST;
const topOf = (b, x, z) => { const s = b.slope; return s ? s.y0 + (s.y1 - s.y0) * clamp(((s.along === 'x' ? x : z) - s.a) / (s.b - s.a), 0, 1) + 1.03 : b.y1; };
/* the boxes of a move, from its first moment until the pose has forgotten it. What was once an obstacle stays one, also when she stands on it */
export function boxesOf(P, pos, pose) {
  const on = P.move || P.soon; if (!on && !pose.leap && !pose.ascent) return pose.boxes = null; const list = pose.boxes ||= []; if (!on) return list;
  const far = b => Math.hypot(pos.x - clamp(pos.x, b.x0, b.x1), pos.z - clamp(pos.z, b.z0, b.z1));
  for (const b of hits(pos.x, pos.z, pos.y - .5, 4, NEAR)) if (!b.step && !list.includes(b) && topOf(b, clamp(pos.x, b.x0, b.x1), clamp(pos.z, b.z0, b.z1)) > pos.y + LOW) list.push(b);
  if (list.length > MOST) { list.sort((a, b) => far(a) - far(b)); list.length = MOST; } return list;
}
/* how deep a ball is in a box: under 0 it is outside */
function deep([x, y, z], r, b) {
  const dx = Math.max(b.x0 - x, x - b.x1), dz = Math.max(b.z0 - z, z - b.z1), dy = Math.max(b.y0 - y, y - topOf(b, x, z)), most = Math.max(dx, dy, dz);
  return r - (most <= 0 ? most : Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)));
}
export const depth = (p, r, boxes) => { let m = -9; for (const b of boxes) m = Math.max(m, deep(p, r, b)); return m; };
/* the shortest way for some balls [place, radius] that belong together out of all boxes. up: only upwards, for what is going to lie on top */
export function freed(balls, boxes, up = false) {
  const out = [0, 0, 0]; for (let n = 0; n < 3; n++) {
    let worst = null, most = .0005; for (const b of boxes) for (const [p, r] of balls) { const d = deep([p[0] + out[0], p[1] + out[1], p[2] + out[2]], r, b); if (d > most) { most = d; worst = b; } } if (!worst) break; const b = worst;
    const ways = [0, 0, 0, 0, 0]; for (const [q, r] of balls) {
      const x = q[0] + out[0], y = q[1] + out[1], z = q[2] + out[2], top = topOf(b, x, z), k = r * .7; if (x > b.x0 - k && x < b.x1 + k && z > b.z0 - k && z < b.z1 + k) ways[4] = Math.max(ways[4], top + r - y); if (y - k > top || y + k < b.y0) continue;
      if (z > b.z0 - k && z < b.z1 + k || b.z1 - b.z0 < .3) { ways[0] = Math.max(ways[0], x + r - b.x0); ways[1] = Math.max(ways[1], b.x1 - x + r); } if (x > b.x0 - k && x < b.x1 + k || b.x1 - b.x0 < .3) { ways[2] = Math.max(ways[2], z + r - b.z0); ways[3] = Math.max(ways[3], b.z1 - z + r); }
    }
    let i = 4; if (!up) for (let k = 0; k < 4; k++) if (ways[k] > 0 && (ways[k] < ways[i] || !(ways[i] > 0))) i = k; const d = ways[i]; if (!(d > 0)) break; if (i === 4) out[1] += d; else out[i < 2 ? 0 : 2] += i % 2 ? d : -d;
  } return out;
}
/* A corner of the drawn figure that is still in a box goes out through the nearest side of it: cloth lies on it, skin rests on it. Not all to one plane: what was deeper is
   nearer to the box, so the two sides of a cloth keep their order, and what is just outside makes a little room. The shader does this (glsl-people.js) with the numbers of
   packed(), the tests with pressed(). Two rounds, for a rail that stands on a floor */
export const SOFT = .01;   // metres a corner on the very side of a box is moved out
export const packed = boxes => (boxes || []).slice(0, MOST).flatMap(b => { const s = b.slope, k = s ? (s.y1 - s.y0) / (s.b - s.a) : 0; return [b.x0, b.z0, b.x1, b.z1, b.y0, s ? s.y0 + 1.03 - k * s.a : b.y1, s?.along === 'x' ? k : 0, s && s.along !== 'x' ? k : 0]; });
export function pressed(p, n) {
  for (let round = 0; round < 2; round++) for (let i = 0; i < n.length; i += 8) { const top = n[i + 5] + n[i + 6] * p[0] + n[i + 7] * p[2], d = [p[0] - n[i], n[i + 2] - p[0], p[2] - n[i + 1], n[i + 3] - p[2], top - p[1]], m = Math.min(...d); if (m < -.1 || p[1] < n[i + 4]) continue; const k = d.indexOf(m), go = (m + Math.sqrt(m * m + 4 * SOFT * SOFT)) / 2; if (k === 4) p[1] += go; else p[k < 2 ? 0 : 2] += (k % 2 ? 1 : -1) * go; } return p;
}
