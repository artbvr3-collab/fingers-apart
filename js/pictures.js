/* Small pictures of the things (things.js) for the inventory and the wheel, drawn once by hand on a canvas: the graphics card has a fight to show.
   A thing is turned, squeezed into the picture and lit from the upper left; every point is painted several times over, so that edges are smooth. */
import { thing } from './things.js';
import { ARMS, VEST, HEAVY, LIGHT, SHELLS } from './core/pack.js';
import { HOOK } from './core/heal.js';

const MORE = 3, SUN = unit([-.45, .75, .6]), BACK = unit([.8, -.1, .35]);
function unit(v) { const l = Math.hypot(...v); return v.map(k => k / l); }
/* how somebody would hold it out: turned around the upright, then tipped, degrees. Guns show their side, the muzzle to the right */
const TURN = k => k >= VEST ? [24, 8] : k >= ARMS || k === HOOK ? [74, 10] : k === SHELLS ? [0, 14] : k >= LIGHT ? [28, 24] : [[24, 18], [-18, 24], [28, 14], [0, 10], [22, 10], [22, 10]][k];
const LEAN = { 1: .5 };

export function draw(k, w, h, pad = .08) {
  const W = w * MORE, H = h * MORE, o = thing(k), n = o.length / 10, [a, b] = TURN(k).map(v => v * Math.PI / 180), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), l = LEAN[k] || 0, cl = Math.cos(l), sl = Math.sin(l);
  const turn = (x, y, z) => { const u = x * ca + z * sa, v = z * ca - x * sa, p = y * cb - v * sb, q = y * sb + v * cb; return [u * cl - p * sl, u * sl + p * cl, q]; };
  const at = new Float32Array(n * 3); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const p = turn(o[i * 10], o[i * 10 + 1], o[i * 10 + 2]); at.set(p, i * 3); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const s = Math.min(W / (x1 - x0), H / (y1 - y0)) * (1 - pad * 2), X = i => W / 2 + (at[i * 3] - (x0 + x1) / 2) * s, Y = i => H / 2 - (at[i * 3 + 1] - (y0 + y1) / 2) * s, near = new Float32Array(W * H).fill(-1e9), paint = new Float32Array(W * H * 3);
  for (let t = 0; t < n; t += 3) {
    const ax = X(t), ay = Y(t), bx = X(t + 1), by = Y(t + 1), cx = X(t + 2), cy = Y(t + 2), area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-6) continue; const i = t * 10, light = [0, 1, 2].map(j => { const q = turn(o[i + j * 10 + 3], o[i + j * 10 + 4], o[i + j * 10 + 5]); return .50 + .85 * Math.max(0, q[0] * SUN[0] + q[1] * SUN[1] + q[2] * SUN[2]) + .30 * Math.max(0, q[0] * BACK[0] + q[1] * BACK[1] + q[2] * BACK[2]); });
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const px = x + .5, py = y + .5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, e = 1 - u - v; if (u < 0 || v < 0 || e < 0) continue;
      const z = u * at[t * 3 + 2] + v * at[t * 3 + 5] + e * at[t * 3 + 8], j = y * W + x; if (z <= near[j]) continue; near[j] = z; const g = u * light[0] + v * light[1] + e * light[2]; for (let c = 0; c < 3; c++) paint[j * 3 + c] = o[i + 6 + c] * g + .012;
    }
  }
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const c = canvas.getContext('2d'), image = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; const sum = [0, 0, 0]; for (let q = 0; q < MORE; q++) for (let p = 0; p < MORE; p++) { const j = (y * MORE + q) * W + x * MORE + p; if (near[j] > -1e8) { m++; for (let e = 0; e < 3; e++) sum[e] += paint[j * 3 + e]; } } const j = (y * w + x) * 4; if (m) for (let e = 0; e < 3; e++) image.data[j + e] = 255 * Math.min(1, sum[e] / m) ** (1 / 2.2); image.data[j + 3] = 255 * m / MORE / MORE; }
  c.putImageData(image, 0, 0); return canvas;
}
/* as an address for <img> and the wheel; every picture is made once */
const made = new Map(); export function picture(k, w = 176, h = 128) { const key = `${k}|${w}|${h}`; if (!made.has(key)) made.set(key, draw(k, w, h).toDataURL()); return made.get(key); }
