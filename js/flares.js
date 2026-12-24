/* The picture of the signal rocket over somebody who has just been shot down: its way is in core/flare.js. It is the one strong red
   light of the game: it throws the shadows of everybody, and they turn while it flies. */
import { cast } from './core/world.js';
import { launch, rise, heat, leave, BURN, WAY } from './core/flare.js';
import { clamp } from './core/util.js';

const FEW = 6, HOT = [6, .20, .09], CORE = [9, 3.4, 2.6], TAIL = 14, HARD = 1.2;   // rockets at once; the colour of the fire and of its middle; steps of the way that still glow; how hard it has to strike to spray
/* its light. soft: the fire is as wide as that (m²), or whatever is near would be white; the older places have no shadows for it, so there it stays small */
export const LIGHT = { colour: [175, 9, 4], reach: 34, soft: 8 }, SMALL = { colour: [7.7, 1.05, .4], reach: 8 };
const ABOVE = .6;   // metres the light stays over the floor at least: it looks down, and lying on the floor it would see nothing

export class Flares {
  constructor(cap) { this.cap = cap; this.reset(); }
  reset() { this.all = []; this.bits = []; }
  event(e) {
    if (e.name !== 'kill' || e.small) return; if (this.all.length >= FEW) this.all.shift();
    this.all.push({ n: launch({ x: e.at.x, y: e.at.y + 1.1, z: e.at.z }), wait: leave(e), late: 0, way: [], turn: Math.random() * 6.28 });
  }
  spit(p, v, life, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = v * (.4 + .6 * Math.random()), w = Math.sqrt(1 - u * u); this.bits.push({ p: [...p], v: [Math.cos(a) * w * s, u * s, Math.sin(a) * w * s], t: 0, life: life * (.5 + .5 * Math.random()) }); } }
  /* flashes: the lights of this picture. Only the brightest rocket gives light; `keep`: shots never take its place, or the hall would flicker. site: has shadows */
  draw(items, flashes, dt, site) {
    const { cap } = this; let best = null;
    this.all = this.all.filter(f => {
      const { n } = f; if (f.wait > 0) { f.wait -= dt; if (f.wait > 0) return true; f.late = -f.wait; } else f.late += dt;
      while (f.late > WAY.step) { f.late -= WAY.step; f.way.push([n.x, n.y, n.z]); if (f.way.length > TAIL) f.way.shift(); if (rise(n) > HARD) this.spit([n.x, n.y, n.z], 3.6, .7, 16); }
      if (n.t >= BURN) return false; const at = [n.x, n.y, n.z], k = heat(n.t), beat = .9 + .06 * Math.sin(n.t * 61 + f.turn) + .04 * Math.sin(n.t * 37), glow = [...HOT.map(v => v * beat * (.25 + .75 * k)), 1], quick = Math.hypot(n.v.x, n.v.y, n.v.z);
      if (quick > 3) f.way.forEach((a, i) => { const b = f.way[i + 1] || at, s = (i + 1) / f.way.length; items.push({ mesh: cap, a, b, r: [.03 * s, .03 * s + .002], glow, alpha: .7 * s * Math.min(1, quick / 8), noShadow: true }); });
      if (Math.random() < dt * (quick > 3 ? 70 : 28) * k) this.spit(at, quick > 3 ? .9 : 1.6, .45, 1);
      items.push({ mesh: cap, a: at, b: at, r: Array(2).fill(.03 + .03 * k), glow: [...CORE.map(v => v * beat * (.25 + .75 * k)), 1], noShadow: true }); for (const [r, a] of [[.10, .34], [.17, .16], [.27, .08]]) items.push({ mesh: cap, a: at, b: at, r: Array(2).fill(r * (.4 + .6 * k)), glow, alpha: a * k, noShadow: true });
      if (!best || k > best.k) best = { at, k, beat }; return true;
    });
    if (best) { const { at: [x, y, z], k, beat } = best, L = site ? LIGHT : SMALL, low = site ? cast(x, y, z, 0, -1, 0, ABOVE) : ABOVE, up = clamp(ABOVE - low, 0, ABOVE); flashes.push({ at: [x, y + up, z], dir: [0, -1, 0], reach: L.reach, soft: L.soft || 0, colour: L.colour.map(v => v * k * beat), big: true, keep: true }); }
    this.bits = this.bits.filter(b => { b.t += dt; const k = 1 - b.t / b.life; if (k <= 0) return false; b.v[1] -= 6 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; items.push({ mesh: cap, a: b.p, b: b.p.map((v, i) => v - b.v[i] * .02), r: [.014 * k, .006 * k], glow: [...HOT.map(v => v * (.3 + .7 * k)), 1], noShadow: true }); return true; });
  }
}
/* which lights of this picture get one of n places: the first ones, but one that is to be kept always */
export function chosen(flashes, n) { const i = flashes.findLastIndex(q => q.keep); return i < n ? flashes.slice(0, n) : [...flashes.slice(0, n - 1), flashes[i]]; }
