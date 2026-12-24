/* A recorded move (climbs.js, made by tools/climbs.mjs) at any moment: smooth curves through its pictures */
import { CLIPS } from './climbs.js';
import { clamp } from './util.js';
const WIDE = { shrug: 3, hip: 3, neck: 3, hand: 3, elbow: 3, foot: 3, knee: 3 };   // numbers a picture; all others are two directions

/* `id` of the clip `name` t seconds into it; e: the side of the hand that is planted, 1 right, -1 left (the clip has it left) → [right, up, forward], or two of them; `shrug`: [out, up, forward] in the directions of the chest */
export function clipAt(name, id, t, e) {
  const v = CLIPS[name][id], n = WIDE[id.replace(/[AB]$/, '')] || 6, last = v.length / n - 1, x = clamp(t * CLIPS[name].rate, 0, last), i = Math.min(last - 1, Math.floor(x)), u = x - i, at = (j, c) => v[clamp(j, 0, last) * n + c];
  const one = c => { const a = at(i - 1, c), b = at(i, c), d = at(i + 1, c), f = at(i + 2, c); return (b + .5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - f + u * (3 * (b - d) + f - a)))) * (c % 3 || n === 3 && id[0] === 's' ? 1 : -e); }, out = [one(0), one(1), one(2)]; return n === 3 ? out : [out, [one(3), one(4), one(5)]];
}
