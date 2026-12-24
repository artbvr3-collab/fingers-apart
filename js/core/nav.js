/* Ways through a place with several floors. Every square of the plan holds a list of heights a body can stand at, crouched or
   not; neighbours of nearly the same height are linked (stairs are ramps), and from a ledge a link leads down, one way only.
   field() says how far every node is from a point, ahead() where to step next. Distances are in cells of CELL metres. */
import { rampAt, RISE } from './world.js';
export const CELL = .4;
const STEP = .36, LOW = 1.15, FAR = 7.2, KEEP = 48;   // metres: a step to walk over; the height of a crouched body; the deepest drop; fields kept for the same goals
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class Floors {
  /* level: { bounds, index, base, ramps, gates } ; r: the body */
  constructor(level, r = .36) {
    const { bounds: B, index, ramps = [] } = level; this.level = level; this.x0 = B.x0; this.z0 = B.z0; this.w = Math.ceil((B.x1 - B.x0) / CELL); this.h = Math.ceil((B.z1 - B.z0) / CELL);
    const X = [], Y = [], Z = [], first = this.first = new Int32Array(this.w * this.h + 1), far = (b, x, z) => Math.hypot(x - Math.max(b.x0, Math.min(x, b.x1)), z - Math.max(b.z0, Math.min(z, b.z1)));
    for (let j = 0, c = 0; j < this.h; j++) for (let i = 0; i < this.w; i++, c++) {
      const x = this.x(i), z = this.z(j), near = index.at(x, z).filter(b => far(b, x, z) < r), tops = [level.base]; first[c] = X.length;
      for (const b of near) if (!b.thin && !b.step && b.kind !== 'roof' && x > b.x0 - .02 && x < b.x1 + .02 && z > b.z0 - .02 && z < b.z1 + .02) tops.push(b.y1);
      for (const q of ramps) { const h = rampAt(q, x, z); if (h > -Infinity) tops.push(h); }
      for (const y of [...new Set(tops)].sort((a, b) => a - b)) if (!near.some(b => b.y1 > y + (b.step ? RISE : .3) && b.y0 < y + LOW)) { if (Y.length > first[c] && y - Y.at(-1) <= .3) Y[Y.length - 1] = y; else { X.push(x); Y.push(y); Z.push(z); } }   // the foot of a stair lies on the floor: feet stand on the higher one (`support`), and a node of its own below it would have no way in
    }
    first[this.w * this.h] = X.length; const n = this.n = X.length; this.X = X; this.Y = Y; this.Z = Z; this.walk = new Int32Array(n * 4).fill(-1); this.drop = new Int32Array(n * 4).fill(-1); this.from = Array.from({ length: n }, () => []);
    for (let j = 0, c = 0; j < this.h; j++) for (let i = 0; i < this.w; i++, c++) for (let u = first[c]; u < first[c + 1]; u++) SIDES.forEach(([a, b], s) => {
      if (i + a < 0 || j + b < 0 || i + a >= this.w || j + b >= this.h) return; const k = c + b * this.w + a; let below = -1;
      for (let v = first[k]; v < first[k + 1]; v++) { const d = Y[v] - Y[u]; if (Math.abs(d) <= STEP) this.walk[u * 4 + s] = v; else if (d < 0 && -d < FAR) below = v; }   // sorted by height: the last one is the first floor met
      if (this.walk[u * 4 + s] >= 0) return;
      const lid = level.plan?.layered && below >= 0 && index.at(X[below], Z[below]).some(b => !b.thin && !b.step && b.y1 > Y[below] + 1 && b.y1 < Y[u] + .3 && X[below] > b.x0 && X[below] < b.x1 && Z[below] > b.z0 && Z[below] < b.z1); if (lid) below = -1;   // what was met is a level farther down, under the floor beside the edge
      if (below < 0 && (level.plan?.layered || first[k] === first[k + 1]) && i + 2 * a >= 0 && j + 2 * b >= 0 && i + 2 * a < this.w && j + 2 * b < this.h) { const q = k + b * this.w + a; for (let v = first[q]; v < first[q + 1]; v++) { const d = Y[v] - Y[u]; if (d < -STEP && -d < FAR) below = v; } }   // no room for a body right beside the edge: one square farther
      if (below < 0) return; const x0 = Math.min(X[u], X[below]) - .05, x1 = Math.max(X[u], X[below]) + .05, z0 = Math.min(Z[u], Z[below]) - .05, z1 = Math.max(Z[u], Z[below]) + .05, bars = q => q.x0 < x1 && q.x1 > x0 && q.z0 < z1 && q.z1 > z0 && q.y1 > Y[u] + .3 && q.y0 < Y[u] + LOW; if (index.at(X[below], Z[below]).some(bars) || index.at(X[u], Z[u]).some(bars) || index.at(X[below], Z[below]).some(q => far(q, X[below], Z[below]) < .05 && q.y1 > Y[below] + .3 && q.y0 < Y[u] + LOW)) return;
      this.drop[u * 4 + s] = below; this.from[below].push(u);
    });
    this.blocked = new Uint8Array(n); this.kept = new Map(); this.under = (level.gates || []).map(g => { const o = []; for (let u = 0; u < n; u++) if (far(g.box, X[u], Z[u]) < r && g.box.y1 > Y[u] + .3 && g.box.y0 < Y[u] + LOW) o.push(u); return o; }); this.gates();
  }
  x(i) { return this.x0 + (i + .5) * CELL; }
  z(j) { return this.z0 + (j + .5) * CELL; }
  /* takes the gates as they are now */
  gates() { this.blocked.fill(0); this.kept.clear(); this.under.forEach((o, i) => { if (this.level.gates[i].k < .6) for (const u of o) this.blocked[u] = 1; }); }
  /* the node somebody at a point stands on; −1 where there is none near */
  cell(x, z, y = 0) {
    const i = Math.floor((x - this.x0) / CELL), j = Math.floor((z - this.z0) / CELL), { first, Y, w, h } = this; let best = -1, score = Infinity;
    const look = (a, b) => { if (a < 0 || b < 0 || a >= w || b >= h) return; const c = b * w + a, d = a === i && b === j ? 0 : Math.hypot(this.x(a) - x, this.z(b) - z); for (let u = first[c]; u < first[c + 1]; u++) { const e = Y[u] - y, s = d + (e > .4 ? 3 + e * 3 : Math.abs(e)); if (!this.blocked[u] && s < score) { score = s; best = u; } } };
    look(i, j); if (score < .5) return best; for (let b = j - 3; b <= j + 3; b++) for (let a = i - 3; a <= i + 3; a++) if (a !== i || b !== j) look(a, b); return best;
  }
  /* steps from every node to the point; −1: no way. On top of something that cannot be climbed the goal is the floor beside it. */
  field(x, z, y = 0) {
    const g = this.cell(x, z, y); let f = this.kept.get(g); if (f) return f; f = new Int16Array(this.n).fill(-1); if (g < 0) return f; const { walk, from, blocked } = this; let q = [g]; f[g] = 0;
    const flood = () => { for (let n = 0; n < q.length; n++) { const c = q[n], d = f[c] + 1; for (let s = 0; s < 4; s++) { const k = walk[c * 4 + s]; if (k >= 0 && f[k] < 0 && !blocked[k]) { f[k] = d; q.push(k); } } for (const k of from[c]) if (f[k] < 0 && !blocked[k]) { f[k] = d; q.push(k); } } };
    flood(); if (q.length < 60) { const edge = q.flatMap(c => [0, 1, 2, 3].map(s => this.drop[c * 4 + s]).filter(k => k >= 0 && f[k] < 0)); for (const k of edge) if (f[k] < 0) { f[k] = 0; q = [k]; flood(); break; } }
    if (this.kept.size >= KEEP) this.kept.delete(this.kept.keys().next().value); this.kept.set(g, f); return f;
  }
  /* The same for one way only, from a point to a goal, where some nodes are dearer than others: price(node) more steps. Ends `slack` steps
     past the start, the rest stays −1. null: no way. For ahead(). */
  wary(goal, start, price, slack = 40) {
    const g = this.cell(goal.x, goal.z, goal.y), s = this.cell(start.x, start.z, start.y); if (g < 0 || s < 0) return null; const { walk, from, blocked } = this, f = new Int32Array(this.n).fill(-1), best = new Int32Array(this.n).fill(1e9), rows = [[g]]; best[g] = 0; let end = Infinity;
    for (let d = 0; d < rows.length && d <= end; d++) { const q = rows[d]; if (!q) continue; rows[d] = null; for (const c of q) { if (f[c] >= 0 || best[c] !== d) continue; f[c] = d; if (c === s) end = d + slack; const l = d + 1 + price(c), to = k => { if (k < 0 || f[k] >= 0 || blocked[k] || best[k] <= l) return; best[k] = l; (rows[l] ||= []).push(k); }; for (let i = 0; i < 4; i++) to(walk[c * 4 + i]); for (const k of from[c]) to(k); } }
    return f[s] < 0 ? null : f;
  }
  /* where to go from here to come nearer: a point two cells ahead, or null at the goal */
  ahead(f, x, z, y = 0) {
    let c = this.cell(x, z, y); if (c < 0 || f[c] <= 0) return null; const { walk } = this;
    for (let n = 0; n < 2 && f[c] > 0; n++) {
      let best = c, down = false; const to = k => { if (k >= 0 && f[k] >= 0 && f[k] < f[best]) best = k; };
      for (let s = 0; s < 4; s++) { to(walk[c * 4 + s]); to(this.drop[c * 4 + s]); }
      for (const a of [0, 1]) for (const b of [2, 3]) { const p = walk[c * 4 + a], q = walk[c * 4 + b]; if (p >= 0 && q >= 0 && f[p] >= 0 && f[q] >= 0 && walk[p * 4 + b] === walk[q * 4 + a]) to(walk[p * 4 + b]); }
      if (best === c) break; for (let s = 0; s < 4; s++) if (this.drop[c * 4 + s] === best && walk[c * 4 + s] !== best) down = true; if (down) return { x: 2 * this.X[best] - this.X[c], y: this.Y[best], z: 2 * this.Z[best] - this.Z[c] }; c = best;   // over an edge: aim past it, or the body stops on it
    }
    return { x: this.X[c], y: this.Y[c], z: this.Z[c] };
  }
  /* can one walk straight from a to b? */
  direct(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), n = Math.ceil(l / .3); let y = a.y || 0;
    for (let k = 0; k <= n; k++) { const x = a.x + dx * k / n, z = a.z + dz * k / n, i = Math.floor((x - this.x0) / CELL), j = Math.floor((z - this.z0) / CELL); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false; const c = j * this.w + i; let found = false; for (let u = this.first[c]; u < this.first[c + 1]; u++) if (Math.abs(this.Y[u] - y) <= STEP && !this.blocked[u]) { y = this.Y[u]; found = true; break; } if (!found) return false; }
    return Math.abs(y - (b.y || 0)) < .6;
  }
}
