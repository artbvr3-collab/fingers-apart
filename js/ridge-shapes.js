/* Colours and shapes that several pictures of Hallam Ridge share: its things (dress-ridge.js), what hangs and lies there (dress-ridge-rooms.js), what moves (ridge-look.js). */
import { box, hex } from './shapes.js';

const PAINT = 27;   // of glsl.js
export const INK = { white: hex('#d3d4cd'), chalk: hex('#b9bab3'), iron: hex('#3b4146'), black: hex('#1d2124'), steel: hex('#8d979c'), silver: hex('#b9c4cc'), copper: hex('#b0623c'), ember: hex('#8c4128'), green: hex('#5f9480'), cobalt: hex('#2c4f8f'), sky: hex('#7fa6c0'), navy: hex('#33466f'), ice: hex('#bcd6e0'), deep: hex('#5f8ba4'), ochre: hex('#a9813f'), sand: hex('#b79b6a'), rose: hex('#d09a98'), blush: hex('#e2c9c2'), rust: hex('#8a4c30'), violet: hex('#6d5f7a'), gold: hex('#b8893a'), oak: hex('#8a6741'), pine: hex('#a9854f'), rubber: hex('#23262a') };
export const ROCK = [hex('#a98c5c'), hex('#a08253'), hex('#b0966a'), hex('#957848')], SALT = [hex('#dbe7eb'), hex('#d0e1e8'), hex('#c4d9e3'), hex('#e4ecee')];
export const shade = (c, k) => c.map(v => v * k);
export const chance = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return v - Math.floor(v); };
export const face = (o, a, b, c, n, col, m) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); let q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...q) || 1, s = q[0] * n[0] + q[1] * n[1] + q[2] * n[2] < 0 ? -1 : 1; q = q.map(v => v / l * s); for (const p of s > 0 ? [a, b, c] : [a, c, b]) o.push(...p, ...q, ...col, m); };
/* a block with broken faces: its corners stay where the solid ends, the rest is knocked in a little. cols: one is taken for each face */
export function crag(o, x0, y0, z0, x1, y1, z1, cols, step = .5, deep = .09, m = 0) {
  const lo = [x0, y0, z0], hi = [x1, y1, z1], n = lo.map((v, i) => Math.max(1, Math.round((hi[i] - v) / step)));
  const at = (i, j, k) => { const p = [i, j, k].map((v, a) => lo[a] + (hi[a] - lo[a]) * v / n[a]), q = [...p]; for (let a = 0; a < 3; a++) { const v = [i, j, k][a], r = chance(p[0] * 1.7 + a, p[1] * 2.3 + a * 3, p[2] * 1.3); if (v === 0 && a !== 1) q[a] += deep * r; else if (v === n[a]) q[a] -= deep * r; else if (v) q[a] += (r - .5) * .5 * (hi[a] - lo[a]) / n[a]; } return q; };
  for (let a = 0; a < 3; a++) for (const s of a === 1 ? [1] : [0, 1]) { const [u, w] = [0, 1, 2].filter(q => q !== a), N = [0, 0, 0]; N[a] = s ? 1 : -1; for (let i = 0; i < n[u]; i++) for (let j = 0; j < n[w]; j++) { const c = (di, dj) => { const q = [0, 0, 0]; q[a] = s ? n[a] : 0; q[u] = i + di; q[w] = j + dj; return at(...q); }, P = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)], r = chance(P[0][0], P[0][1], P[0][2] + a), t = chance(P[2][0] + 1, P[2][1], P[2][2]); face(o, P[0], P[1], P[2], N, shade(cols[Math.floor(r * cols.length)], .90 + r * .18), m); face(o, P[0], P[2], P[3], N, shade(cols[Math.floor(t * cols.length)], .90 + t * .18), m); } }
}
/* a turned solid by rows of [height, radius, colour, material]; the colour counts for the band above */
export function turn(o, x, z, rows, sides = 18) {
  for (let k = 0; k + 1 < rows.length; k++) { const [y0, r0, col, m = PAINT] = rows[k], [y1, r1] = rows[k + 1], L = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / L, nr = (y1 - y0) / L; for (let i = 0; i < sides; i++) { const a = i / sides * 6.28319, b = (i + 1) / sides * 6.28319, P = [[a, r0, y0], [a, r1, y1], [b, r1, y1], [b, r0, y0]].map(([t, r, y]) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r, Math.cos(t) * nr, ny, Math.sin(t) * nr]); for (const j of [0, 1, 2, 0, 2, 3]) o.push(...P[j], ...col, m); } }
}
export const rivets = (o, x, z, y, r, n, col) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28319; box(o, x + Math.cos(a) * r - .02, y - .02, z + Math.sin(a) * r - .02, x + Math.cos(a) * r + .02, y + .02, z + Math.sin(a) * r + .02, col, PAINT); } };

