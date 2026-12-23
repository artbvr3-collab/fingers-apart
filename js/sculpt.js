/* Sculpting in code. A shape is a function of a place: how far it is to the surface, negative inside. Shapes are melted
   together, cut and turned into triangles once (`carve`), with smooth normals, darkness in the folds and worn edges taken from
   the same function. Hard things with flat sides are made directly (`block`, `tube`). Knows nothing about people. */
const { abs, max, min, sqrt, hypot } = Math;
export const FLOATS = 18;   // per corner: place 3, normal 3, colour 3, material, openness, edge, bone, bone, share of the second one, normal of the whole figure 3

export const egg = (cx, cy, cz, rx, ry, rz) => { const a = 1 / rx, b = 1 / ry, c = 1 / rz, a2 = a * a, b2 = b * b, c2 = c * c, least = min(rx, ry, rz); return (x, y, z) => { x -= cx; y -= cy; z -= cz; const k = sqrt(x * x * a2 + y * y * b2 + z * z * c2), q = sqrt(x * x * a2 * a2 + y * y * b2 * b2 + z * z * c2 * c2); return q < 1e-6 ? -least : k * (k - 1) / q; }; };
/* thick line between two points, r0 at the first and r1 at the second end */
export const rod = ([ax, ay, az], [bx, by, bz], r0, r1 = r0) => { const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz; return (x, y, z) => { x -= ax; y -= ay; z -= az; let t = (x * dx + y * dy + z * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= dx * t; y -= dy * t; z -= dz * t; return sqrt(x * x + y * y + z * z) - r0 - (r1 - r0) * t; }; };
/* a box with round edges: middle, half sizes, radius of the edges; tip: turned around the x axis */
export const brick = (cx, cy, cz, hx, hy, hz, r = .01, tip = 0) => { const c = Math.cos(tip), s = Math.sin(tip); hx -= r; hy -= r; hz -= r; return (x, y, z) => { x = abs(x - cx) - hx; y -= cy; z -= cz; const v = abs(y * c - z * s) - hy, w = abs(y * s + z * c) - hz, a = max(x, 0), b = max(v, 0), d = max(w, 0); return sqrt(a * a + b * b + d * d) + min(max(x, v, w), 0) - r; }; };
/* a flat round thing along an axis: middle, unit axis, radius, half thickness */
export const disc = ([cx, cy, cz], [ax, ay, az], R, h, r = .004) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const t = x * ax + y * ay + z * az, a = sqrt(max(0, x * x + y * y + z * z - t * t)) - R + r, b = abs(t) - h + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; };
export const hoop = ([cx, cy, cz], [ax, ay, az], R, r) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const t = x * ax + y * ay + z * az; return hypot(sqrt(max(0, x * x + y * y + z * z - t * t)) - R, t) - r; };
export const half = (nx, ny, nz, d) => (x, y, z) => x * nx + y * ny + z * nz - d;                // what lies behind a plane
const soft = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const join = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = soft(d, f[i](x, y, z), k); return d; };
export const both = (k, ...f) => (x, y, z) => { let d = -f[0](x, y, z); for (let i = 1; i < f.length; i++) d = soft(d, -f[i](x, y, z), k); return -d; };
export const cut = (k, a, ...f) => both(k, a, ...f.map(g => (x, y, z) => -g(x, y, z)));
export const grow = (f, t) => (x, y, z) => f(x, y, z) - t;
export const pair = f => (x, y, z) => f(abs(x), y, z);                                           // the same on both sides
export const slab = (axis, a, b) => { const m = (a + b) / 2, h = (b - a) / 2; return axis === 0 ? x => abs(x - m) - h : axis === 1 ? (x, y) => abs(y - m) - h : (x, y, z) => abs(z - m) - h; };
/* a shape made around its own middle, put where a frame { o, x, y, z } is */
export const put = ({ o, x: X, y: Y, z: Z }, f) => (x, y, z) => { x -= o[0]; y -= o[1]; z -= o[2]; return f(x * X[0] + y * X[1] + z * X[2], x * Y[0] + y * Y[1] + z * Y[2], x * Z[0] + y * Z[1] + z * Z[2]); };

/* The surface of `f` inside `box` [x0, y0, z0, x1, y1, z1] as { at: places, tri: corners }. A grid of `cell` metres; big empty
   blocks are passed over, corners are then pushed onto the real surface. */
const B = 6;
function surface(f, [x0, y0, z0, x1, y1, z1], cell) {
  const nx = Math.ceil((x1 - x0) / cell) + 2, ny = Math.ceil((y1 - y0) / cell) + 2, nz = Math.ceil((z1 - z0) / cell) + 2, sx = 1, sy = nx, sz = nx * ny, D = new Float32Array(nx * ny * nz).fill(1), ids = new Int32Array(nx * ny * nz).fill(-1), at = [], tri = [], reach = B * cell * .87 * 1.35 + cell, live = [];
  for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
    const far = f(x0 + (a + B / 2 - .5) * cell, y0 + (b + B / 2 - .5) * cell, z0 + (c + B / 2 - .5) * cell), near = abs(far) < reach; if (near) live.push(a, b, c); else if (far > 0) continue;
    for (let k = c; k < min(nz, c + B); k++) for (let j = b; j < min(ny, b + B); j++) for (let i = a; i < min(nx, a + B); i++) D[i + j * sy + k * sz] = near ? f(x0 + i * cell, y0 + j * cell, z0 + k * cell) || 1e-9 : -1;
  }
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const corner = (i, j, k) => {
    if (i < 0 || j < 0 || k < 0 || i > nx - 2 || j > ny - 2 || k > nz - 2) return -1; const q = i + j * sy + k * sz; if (ids[q] !== -1) return ids[q]; let n = 0, x = 0, y = 0, z = 0; const v = m => D[q + (m & 1) * sx + (m >> 1 & 1) * sy + (m >> 2) * sz];
    for (const [a, b] of E) { const p = v(a), r = v(b); if (p < 0 === r < 0) continue; const t = p / (p - r); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    if (!n) return ids[q] = -2; ids[q] = at.length / 3; at.push(x0 + (i + x / n) * cell, y0 + (j + y / n) * cell, z0 + (k + z / n) * cell); return ids[q];
  };
  const face = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; tri.push(a, b, c, a, c, d); };
  for (let l = 0; l < live.length; l += 3) for (let k = live[l + 2]; k < min(nz - 1, live[l + 2] + B); k++) for (let j = live[l + 1]; j < min(ny - 1, live[l + 1] + B); j++) for (let i = live[l]; i < min(nx - 1, live[l] + B); i++) {
    const q = i + j * sy + k * sz, s = D[q] < 0;
    if (s !== D[q + sx] < 0) face(corner(i, j - 1, k - 1), corner(i, j, k - 1), corner(i, j, k), corner(i, j - 1, k)); if (s !== D[q + sy] < 0) face(corner(i - 1, j, k - 1), corner(i, j, k - 1), corner(i, j, k), corner(i - 1, j, k)); if (s !== D[q + sz] < 0) face(corner(i - 1, j - 1, k), corner(i, j - 1, k), corner(i, j, k), corner(i - 1, j, k));
  }
  return { at, tri };
}
const inBox = ([x0, y0, z0, x1, y1, z1], x, y, z) => max(x0 - x, x - x1, y0 - y, y - y1, z0 - z, z - z1);
/* Parts → { data, index }. A part: { f, box, cell, colour, stuff (material), bones(x, y, z) → [bone, bone, share], under: a shape that
   hides it from below in every pose (never for a stiff plate over a joint), small: left out of the coarse mesh, bare: gives no darkness to others } or { hard: ready corners }.
   coarse: a multiple of the cells, for shadows. whole: the figure without its details; its normals tell the outline of the figure
   from the edges of its parts. `carving` is the same in small steps, for work between the frames of a menu */
export function carve(...a) { const w = carving(...a); for (;;) { const q = w.next(); if (q.done) return q.value; } }
export function* carving(parts, coarse = 0, whole = null) {
  const data = [], index = [], soft = parts.filter(p => p.f && !p.bare); let base = 0;
  for (const p of parts) {
    if (coarse && p.small) continue; if (p.hard) { for (const v of p.hard.data) data.push(v); for (const i of p.hard.index) index.push(base + i); base += p.hard.data.length / FLOATS; continue; }
    const { f, box, under } = p, cell = coarse ? max(p.cell * 2, coarse) : p.cell, { at, tri } = surface(f, box, cell), /* a normal looks as far as the corners are apart, or narrow edges get teeth */ e = coarse ? .0035 : max(.0035, cell * .6), n = at.length / 3, keep = new Uint8Array(n); yield;
    for (let i = 0; i < n; i++) {
      if (i % 1500 === 1499) yield;
      let x = at[i * 3], y = at[i * 3 + 1], z = at[i * 3 + 2], gx = 0, gy = 0, gz = 0, bend = 0;
      for (let k = 0; k < 2; k++) { const d = f(x, y, z), a = f(x + e, y, z), b = f(x - e, y, z), c = f(x, y + e, z), g = f(x, y - e, z), h = f(x, y, z + e), l = f(x, y, z - e); gx = a - b; gy = c - g; gz = h - l; const L = hypot(gx, gy, gz) || 1; bend = (a + b + c + g + h + l - 6 * d) / (e * e) * sqrt(e / .0035); gx /= L; gy /= L; gz /= L; if (k) break; const step = max(-cell, min(cell, d * 2 * e / L)); x -= gx * step; y -= gy * step; z -= gz * step; }
      if (under && under(x, y, z) < -.004) keep[i] = 1; let open = 1; if (!coarse) for (const [h, w] of [[.015, 9], [.04, 5], [.09, 2.6]]) { const X = x + gx * h, Y = y + gy * h, Z = z + gz * h; let d = h; for (const q of soft) { if (inBox(q.box, X, Y, Z) > d) continue; const v = q.f(X, Y, Z); if (v < d) d = v; } open -= max(0, h - d) * w; }
      const [b0, b1, w] = p.bones(x, y, z); let ox = gx, oy = gy, oz = gz; if (whole && !coarse) { const t = .01; ox = whole(x + t, y, z) - whole(x - t, y, z); oy = whole(x, y + t, z) - whole(x, y - t, z); oz = whole(x, y, z + t) - whole(x, y, z - t); }
      data.push(x, y, z, gx, gy, gz, ...p.colour, p.stuff, max(.12, open), max(-1, min(1, bend * .008)), b0, b1, w, ox, oy, oz);
    }
    for (let i = 0; i < tri.length; i += 3) { const a = tri[i], b = tri[i + 1], c = tri[i + 2]; if (!(keep[a] && keep[b] && keep[c])) index.push(base + a, base + b, base + c); } base += n;
  }
  return { data: new Float32Array(data), index: new Uint32Array(index) };
}

/* A box with cut edges whose light runs around them: from, to, colour, material, bone; bevel: width of the cut; lean: how far the
   lower side is shifted along z; slim: how much narrower the upper side is */
export function block([x0, y0, z0], [x1, y1, z1], colour, stuff, bone, { bevel = .004, lean = 0, slim = 0 } = {}) {
  const data = [], index = [], X = [x0, x1], Y = [y0, y1], Z = [z0, z1], id = (c, a) => c * 3 + a;
  for (let c = 0; c < 8; c++) { const s = [c & 1, c >> 1 & 1, c >> 2]; for (let a = 0; a < 3; a++) { const p = [X[s[0]], Y[s[1]], Z[s[2]]], n = [0, 0, 0]; n[a] = s[a] ? 1 : -1; for (let k = 0; k < 3; k++) if (k !== a) p[k] += s[k] ? -bevel : bevel; const down = (y1 - p[1]) / (y1 - y0); p[2] += lean * down; if (slim) p[0] *= 1 - slim * (1 - down); data.push(...p, ...n, ...colour, stuff, 1, 0, bone, bone, 0, ...n); } }
  const face = (a, b, c, d) => index.push(a, b, c, a, c, d);
  for (let a = 0; a < 3; a++) { const u = 1 << (a + 1) % 3, v = 1 << (a + 2) % 3, w = 1 << a; for (const o of [0, w]) face(id(o, a), id(o | u, a), id(o | u | v, a), id(o | v, a)); const b = (a + 1) % 3; for (const o of [0, w, u, w | u]) face(id(o, a), id(o, b), id(o | v, b), id(o | v, a)); }
  for (let c = 0; c < 8; c++) index.push(id(c, 0), id(c, 1), id(c, 2)); return { data, index };
}
/* a turned thing around the line x, y along z: [place, radius] from the back to the front; every step gets its own edge */
export function tube(x, y, rings, colour, stuff, bone, sides = 18) {
  const data = [], index = [], v = (z, r, i, nz, nr) => { const a = i / sides * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); data.push(x + c * r, y + s * r, z, c * nr, s * nr, nz, ...colour, stuff, 1, 0, bone, bone, 0, c * nr, s * nr, nz); }, all = [[rings[0][0], 0], ...rings, [rings.at(-1)[0], 0]];
  for (let k = 0; k + 1 < all.length; k++) { const [a, p] = all[k], [b, q] = all[k + 1], L = hypot(b - a, q - p); if (L < 1e-6) continue; const nz = (p - q) / L, nr = (b - a) / L, from = data.length / FLOATS; for (let i = 0; i <= sides; i++) { v(a, p, i, nz, nr); v(b, q, i, nz, nr); } for (let i = 0; i < sides; i++) index.push(from + i * 2, from + i * 2 + 1, from + i * 2 + 3, from + i * 2, from + i * 2 + 3, from + i * 2 + 2); } return { data, index };
}
