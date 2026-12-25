/* The skeleton that models.js sculpts around and figure.js moves. Places are [right, up, forward] of the body, in metres.
   A frame is a place `o` with three axes: `y` along the bone, `z` where it bends to, `x` across. */
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const frame = (o, along, bend) => { const y = unit(along), z = unit(add(bend, y, -dot(bend, y))); return { o, x: cross(y, z), y, z }; };
export const spot = (f, x, y, z) => [0, 1, 2].map(i => f.o[i] + f.x[i] * x + f.y[i] * y + f.z[i] * z);

/* arms and legs: the right one first; in each the places of its bones: the joint at the body, upper, middle joint, lower, hand or foot */
export const BONE = { pelvis: 0, spine: 1, chest: 2, neck: 3, head: 4, arm: [5, 10], leg: [15, 20], gun: 25, mag: 26, coat: [27, 28, 29], spare: 30, fist: [32, 33], palm: [34, 35], net: 36 }, BONES = 36 + 52;   // coat: what hangs from the belt behind and beside the legs: right, left, back (or the three pieces of a short cape, cape.js); spare: gun and mag of the second gun, on the body; fist, palm: both hands closed and open, one of them is drawn, the other one is shrunk to nothing; net: the points of a long coat (cloth.js)
export const ARM = [.29, .27], LEG = [.435, .435];
/* standing straight, arms a little away from the body */
export const SLOPE = [.64, -.768, 0], SHOULDER = [.18, 1.42, 0], HIP = [.1, .93, 0], HEAD = [0, 1.67, .03], CHEST = 1.36, NECK = 1.52;
const side = e => { const d = [e * SLOPE[0], SLOPE[1], 0], s = [e * SHOULDER[0], SHOULDER[1], 0], el = add(s, d, ARM[0]), w = add(el, d, ARM[1]), h = [e * HIP[0], HIP[1], 0], k = add(h, [0, -1, 0], LEG[0]), a = add(k, [0, -1, 0], LEG[1]), fwd = [0, 0, 1], back = [0, 0, -1], down = [0, -1, 0]; return { arm: [frame(s, d, fwd), frame(el, d, fwd), frame(w, d, fwd)], leg: [frame(h, down, back), frame(k, down, back), frame(a, [0, 1, 0], fwd)] }; };
export const REST = { pelvis: frame([0, HIP[1], 0], [0, 1, 0], [0, 0, 1]), chest: frame([0, CHEST, 0], [0, 1, 0], [0, 0, 1]), head: frame(HEAD, [0, 1, 0], [0, 0, 1]), limbs: [side(1), side(-1)], gun: frame([0, 0, 0], [0, 1, 0], [0, 0, 1]), coat: [[.17, 0], [-.17, 0], [0, -.15]].map(([x, z]) => frame([x, HIP[1], z], [0, -1, 0], [0, 0, 1])) };

/* the way from a frame at rest to where it is now: three rows of four numbers, written into `out` */
export function carry(out, bone, now, rest) {
  const k = bone * 12; for (let r = 0; r < 3; r++) { let t = now.o[r]; for (let c = 0; c < 3; c++) { const v = now.x[r] * rest.x[c] + now.y[r] * rest.y[c] + now.z[r] * rest.z[c]; out[k + r * 4 + c] = v; t -= v * rest.o[c]; } out[k + r * 4 + 3] = t; }
}
/* a bone half way between two others, turning around `at` (at rest): it keeps the flesh of a joint from collapsing */
export function between(out, bone, a, b, at) {
  const k = bone * 12, A = a * 12, B = b * 12, col = c => [0, 1, 2].map(r => out[A + r * 4 + c] + out[B + r * 4 + c]), x = unit(col(0)), y0 = col(1), y = unit(add(y0, x, -dot(y0, x))), z0 = cross(x, y), m = [x, y, z0];
  for (let r = 0; r < 3; r++) { let t = out[B + r * 4 + 3]; for (let c = 0; c < 3; c++) { t += out[B + r * 4 + c] * at[c]; out[k + r * 4 + c] = m[c][r]; t -= m[c][r] * at[c]; } out[k + r * 4 + 3] = t; }
}
