/* A short cape over the right shoulder, down to the belt. Its collar lies on the chest; below it hang three pieces, each a pendulum with the
   bones a long coat has at the belt (`BONE.coat`): over the arm, before the chest, behind the back. A skin with `cape` has one (skins.js);
   tools/fit.mjs asks `capeBones` which corner goes with what. */
import { clamp, smooth } from './core/util.js';
import { BONE, CHEST, add, carry, cross, dot, frame, mix, spot, unit } from './bones.js';
const [OVER, FRONT, BACK] = BONE.coat, FORTH = [0, 0, 1];
const REST = [frame([.18, 1.46, -.01], [.12, -1, 0], FORTH), frame([.10, 1.43, .11], [0, -1, 0], FORTH), frame([.08, 1.43, -.13], [0, -1, 0], FORTH)];
/* wind: how far a metre a second blows the cloth from the vertical; swing, calm: the pendulum, radians a second and the share of its swing it loses; most: no piece is lifted further from the chest, an angle; arm: how much of the way of the arm the cloth over it goes, and the pieces beside it; raised: how steeply down the arm it follows points at least */
const CLOTH = { wind: .16, swing: 11, calm: .42, most: 1.25, arm: .62, beside: .5, flutter: .035, raised: .45 };

/* bones for a corner at p, at rest: [first, second, share of the second, third, share of the third] */
export function capeBones([x, y, z]) {
  const over = smooth(.17, .33, x), hangs = smooth(1.50, 1.33, y) * (1 - over) + smooth(1.54, 1.40, y) * over, beside = z > 0 ? FRONT : BACK, third = hangs * over, second = hangs - third; return [BONE.chest, beside, second / Math.max(1e-6, 1 - third), OVER, third];
}
/* v turned the shortest way that takes a to b */
const turned = (v, a, b) => { const h = unit(add(a, b)), w = add(a.map(k => k * 2 * dot(a, v)), v, -1); return add(h.map(k => k * 2 * dot(h, w)), w, -1); };

/* M: the bones; chest: its frame; arm: along the right upper arm; v: metres a second to the right, up, ahead; still: 1 while rolling or lying: it goes along with the chest */
export function cape(M, chest, arm, v, pose, dt, still) {
  const down = chest.y.map(k => -k), pace = Math.hypot(...v), t = pose.flap = (pose.flap ?? 0) + dt * (4 + pace * 1.6), blown = unit([-v[0] * CLOTH.wind, -1 - v[1] * CLOTH.wind * .7, -v[2] * CLOTH.wind]), now = pose.cape ??= REST.map(() => ({ d: blown.slice(), v: [0, 0, 0] }));
  { const up = dot(arm, chest.y) + CLOTH.raised; if (up > 0) arm = unit(add(arm, chest.y, -up)); }   // an arm raised higher, to a gun on the back, comes out from under it
  const lift = Math.atan2(dot(arm, chest.z), -dot(arm, chest.y) + .25), fore = clamp(lift, 0, 1.4) * CLOTH.beside, aft = clamp(-lift, 0, 1.4) * CLOTH.beside;
  REST.forEach((rest, i) => {
    const q = now[i], flap = CLOTH.flutter * Math.min(1, pace / 5), want = unit(mix(add(i ? blown : unit(mix(blown, arm, CLOTH.arm)), [Math.sin(t + i * 2), 0, Math.sin(t * 1.3 + i)], flap), i ? down : arm, still));
    for (let left = Math.min(dt, .1); left > 1e-6;) { const h = Math.min(left, .01); left -= h; q.v = add(q.v, add(add(want, q.d, -1).map(k => k * CLOTH.swing ** 2), q.v, -2 * CLOTH.calm * CLOTH.swing), h); q.d = add(q.d, q.v, h); } q.d = unit(q.d);
    /* the pieces before and behind lie on the body: they swing only away from it, and an arm that comes forwards or goes back takes them along */
    if (i) { const out = i === 1 ? 1 : -1, z = dot(q.d, chest.z) * out, y = Math.max(.05, -dot(q.d, chest.y)), a = clamp(Math.atan2(z, y), i === 1 ? fore : aft, CLOTH.most), x = clamp(dot(q.d, chest.x), -.35, .35); q.d = unit(add(add(chest.x.map(k => k * x), down, Math.cos(a)), chest.z, Math.sin(a) * out)); }
    /* by the way it hangs in the chest's own axes, against how it hung when it was made */
    const own = [dot(q.d, chest.x), dot(q.d, chest.y), dot(q.d, chest.z)], out = u => { const [a, b, c] = turned(u, rest.y, own); return add(add(chest.x.map(k => k * a), chest.y, b), chest.z, c); }, y = out(rest.y), z = out(rest.z);
    carry(M, BONE.coat[i], { o: spot(chest, rest.o[0], rest.o[1] - CHEST, rest.o[2]), x: cross(y, z), y, z }, rest);
  });
}
