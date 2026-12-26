/* The works of Hallam Ridge (js/core/ridge.js, `ridgeWorks`; notes/sealed/T-564.md): one line of light that mirrors send through the place, and what it does where it ends.
   Pure: no DOM, no dice. Everything that lasts is in `state`, small and plain, so it can be sent (pack, adopt); the rest follows from it.
   state: { m: { mirror: number of its position }, turn: { mirror: seconds until its line burns }, on: { receiver: seconds it has been lit }, hold: { receiver: seconds it still works },
            melted: [solders], port: is the shield open, doors: [bolts that are open for good] }
   The place the works belong to has to be in force (setLevel), because the line ends where cast() ends. */
import { cast, Index } from './world.js';
import { LINE } from './ridge.js';

export const WORKS = {
  turn: 1,                                   // seconds until the line of a mirror that was turned burns; until then it is thin and harmless
  hand: .35,                                 // seconds to turn one
  steam: { wait: 1.5, hold: 15 },            // seconds of light until the gate opens; it stays open so long after the light has gone, or after the valve was turned by hand
  flue: { wait: 1.5, hold: 4, rise: 5, float: .9, sink: 4.5 },   // the same for the air; m/s upwards; metres over the upper floor where one floats; the fastest fall in a cold one
  solder: { wait: 2.5 },                     // seconds until it has melted, for good; it cools down as fast as it got warm
  core: { wait: 4, hold: .5 },               // the bottom of the crucible: that long in the light and it opens, if the record lets it
  radius: .35, body: .3, tall: 1.8, low: .9, // metres: the line; whoever stands in it; high as somebody standing, and as somebody who slides, who passes under it
  hurt: 24, every: .25,                      // what it takes, and how often
  spare: 3,                                  // seconds it leaves somebody alone who has just got up: whoever falls in it lies in it, and would fall again in his friend's hands
  warms: [5, 9, 15], cools: 1.5,             // what the first touches take from a player, one after the other, before it takes all of that; so many seconds out of it and it begins with the first again
  far: 120, near: .7,                        // metres: the longest line; a receiver is hit that near its middle
};
const WAY = { east: [1, 0, 0], west: [-1, 0, 0], north: [0, 0, -1], south: [0, 0, 1], up: [0, 1, 0] };
const same = (a, b) => Math.abs(a - b) < .05;

export const fresh = plan => ({ m: Object.fromEntries(plan.mirrors.map(q => [q.id, q.start])), turn: {}, on: {}, hold: {}, melted: [], port: false, doors: [] });

/* The way of the light from the source on: [{ from, to, axis, hit, thin }]; hit: { mirror } or { receiver } or {}; thin: it does not burn yet, because it comes from a mirror that is still turning.
   What is shut has to be shut in the level before (Works.close) */
export function trace(plan, state) {
  const out = [], seen = new Set(); let at = { x: plan.source.x, y: plan.source.y, z: -plan.source.v }, way = plan.source.way, thin = false;
  for (;;) {
    const d = WAY[way], far = cast(at.x, at.y, at.z, ...d, WORKS.far); let next = null, t = far;
    for (const q of plan.mirrors) { const y = q.y + LINE, p = [q.x - at.x, y - at.y, -q.v - at.z], k = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (k > .1 && k < t && p.every((c, i) => same(c, d[i] * k))) { t = k; next = q; } }
    const to = next ? { x: next.x, y: next.y + LINE, z: -next.v } : { x: at.x + d[0] * t, y: at.y + d[1] * t, z: at.z + d[2] * t }, r = !next && plan.receivers.find(q => Math.hypot(q.x - to.x, q.y - to.y, -q.v - to.z) < WORKS.near);
    out.push({ from: at, to, axis: d[0] ? 'x' : d[1] ? 'y' : 'z', way, hit: next ? { mirror: next.id } : r ? { receiver: r.id } : {}, thin }); if (!next || seen.has(next.id)) return out;
    seen.add(next.id); way = next.names[state.m[next.id]]; thin ||= state.turn[next.id] > 0; at = to;
  }
}

export class Works {
  constructor(level, plan = level.plan.ridgeWorks, state = fresh(plan)) {
    this.level = level; this.plan = plan; this.state = state; this.of = Object.fromEntries(plan.receivers.map(r => [r.id, r])); this.segments = []; this.key = null;
    /* the leaf of the bridge: a floor that is there or not. Two indexes, made once */
    const kind = plan.leaf?.floor, all = level.solid; this.floors = kind && all.some(b => b.kind === kind) ? [false, true].map(down => { const solid = down ? all : all.filter(b => b.kind !== kind); return { solid, index: new Index(solid, level.bounds) }; }) : null; this.leaf = all.find(b => b.kind === kind);
    this.close();
  }
  melted(id) { return this.state.melted.includes(id); }
  works(id) { return this.state.hold[id] > 0; }
  /* is this gate open? Null for one that does not belong to the works */
  opens(id) {
    const { plan, state } = this, r = plan.receivers.find(q => q.gate === id); if (r) return r.kind === 'solder' ? this.melted(r.id) : this.works(r.id);
    if (id === plan.port.gate) return state.port; if (id in plan.bolts) return state.doors.includes(id); const f = plan.flues.find(q => q.flap === id); return f ? this.works(f.plate) : null;
  }
  /* puts every gate and the leaf as the state has them and sends the light anew; true if anything was different */
  close() {
    const { level, plan, state } = this, open = level.gates.map(g => this.opens(g.id)), key = JSON.stringify([open, state.m, plan.mirrors.map(q => state.turn[q.id] > 0)]); if (key === this.key) return false;
    level.gates.forEach((g, i) => { if (open[i] !== null) { g.open = open[i]; g.k = +open[i]; } }); if (this.floors && plan.leaf) Object.assign(level, this.floors[+!!this.opens(plan.leaf.gate)]);
    level.shut = level.gates.filter(g => g.k < .6).map(g => g.box); this.key = key; this.segments = trace(plan, state); return true;
  }
  /* which receivers are lit: [ids] */
  lit() { return this.segments.filter(s => s.hit.receiver && !s.thin).map(s => s.hit.receiver); }
  /* a mirror goes on to its next position, or to a given one */
  turn(id, to = null) { const q = this.plan.mirrors.find(p => p.id === id), { m, turn } = this.state; if (!q) return false; const n = to ?? (m[id] + 1) % q.names.length; if (!(n in q.names)) return false; m[id] = n; turn[id] = WORKS.turn; this.close(); return true; }
  /* a steam gate by hand, from inside */
  valve(gate) { const r = this.plan.receivers.find(q => q.gate === gate && q.kind === 'steam'); if (!r) return false; this.state.hold[r.id] = Math.max(this.state.hold[r.id] || 0, WORKS.steam.hold); this.close(); return true; }
  bolt(id) { const { doors } = this.state; if (!(id in this.plan.bolts) || doors.includes(id)) return false; doors.push(id); this.close(); return true; }
  shield() { if (this.state.port) return false; this.state.port = true; this.close(); return true; }
  /* time goes on; tells what happened: [{ id, what: 'burns' | 'on' | 'off' | 'melted' }] */
  step(h) {
    const { state, plan } = this, { turn, on, hold } = state, news = []; for (const id of Object.keys(turn)) if ((turn[id] -= h) <= 1e-9) { delete turn[id]; news.push({ id, what: 'burns' }); }
    this.close(); const lit = this.lit();
    for (const r of plan.receivers) {
      const now = lit.includes(r.id), rule = WORKS[r.kind];
      if (r.kind === 'solder') { if (this.melted(r.id)) continue; const t = now ? (on[r.id] || 0) + h : Math.max(0, (on[r.id] || 0) - h); if (t >= rule.wait - 1e-9) { state.melted.push(r.id); delete on[r.id]; news.push({ id: r.id, what: 'melted' }); } else if (t) on[r.id] = t; else delete on[r.id]; continue; }
      const was = hold[r.id] > 0; if (now) on[r.id] = Math.min(rule.wait, (on[r.id] || 0) + h); else delete on[r.id];
      if (now && on[r.id] >= rule.wait - 1e-9) hold[r.id] = rule.hold; else if (was && (hold[r.id] -= h) <= 1e-9) delete hold[r.id];
      if (was !== hold[r.id] > 0) news.push({ id: r.id, what: was ? 'off' : 'on' });
    }
    this.close(); return news;
  }
  /* the line that touches a body with its feet at p, or null; tall: how high it is just now */
  burns(p, tall = WORKS.tall, r = WORKS.radius + WORKS.body) {
    return this.segments.find(({ from: a, to: b, axis, thin }) => { if (thin) return false; const c = k => Math.max(Math.min(a[k], b[k]), Math.min(Math.max(a[k], b[k]), p[k])), y0 = Math.min(a.y, b.y) - WORKS.radius, y1 = Math.max(a.y, b.y) + WORKS.radius; return p.y < (axis === 'y' ? y1 : a.y + WORKS.radius) && p.y + tall > (axis === 'y' ? y0 : a.y - WORKS.radius) && Math.hypot(p.x - c('x'), p.z - c('z')) < r; }) || null;
  }
  /* the shaft somebody is in: { id, hot, rise: how fast the air carries upwards, float: the height at which it holds, sink: the fastest fall, y0, y1 }, or null */
  lift(p) {
    for (const f of this.plan.flues) { const [a, b, c, d] = f.at; if (p.x < a || p.x > c || -p.z < b || -p.z > d || p.y < f.y0 - .5 || p.y > f.y1 + WORKS.flue.float + 1.5) continue; const hot = this.works(f.plate); return { id: f.id, hot, rise: hot ? WORKS.flue.rise : 0, float: f.y1 + WORKS.flue.float, sink: WORKS.flue.sink, y0: f.y0, y1: f.y1 }; }
    return null;
  }
  /* the nodes of the ways (nav.js, made with the leaf down) nobody who walks upright may use: under a burning line, and the leaf while it is up */
  closed(nav, tall = WORKS.tall) {
    const out = [], up = this.leaf && !this.opens(this.plan.leaf.gate) ? this.leaf : null, lines = this.segments.filter(s => !s.thin && s.axis !== 'y'), r = WORKS.radius + WORKS.body;
    const boxes = lines.map(({ from: a, to: b }) => ({ x0: Math.min(a.x, b.x) - r, x1: Math.max(a.x, b.x) + r, z0: Math.min(a.z, b.z) - r, z1: Math.max(a.z, b.z) + r, y0: a.y - WORKS.radius - tall, y1: a.y + WORKS.radius })); if (up) boxes.push({ x0: up.x0 - .3, x1: up.x1 + .3, z0: up.z0, z1: up.z1, y0: up.y1 - .1, y1: up.y1 + .1 });
    for (const q of boxes) for (let j = Math.max(0, Math.floor((q.z0 - nav.z0) / .4)); j <= Math.min(nav.h - 1, Math.floor((q.z1 - nav.z0) / .4)); j++) for (let i = Math.max(0, Math.floor((q.x0 - nav.x0) / .4)); i <= Math.min(nav.w - 1, Math.floor((q.x1 - nav.x0) / .4)); i++) { const c = j * nav.w + i; for (let u = nav.first[c]; u < nav.first[c + 1]; u++) if (nav.X[u] > q.x0 && nav.X[u] < q.x1 && nav.Z[u] > q.z0 && nav.Z[u] < q.z1 && nav.Y[u] > q.y0 && nav.Y[u] < q.y1) out.push(u); }
    return [...new Set(out)];
  }
  /* the state as a short list, and back; times in hundredths of a second */
  pack() { const { plan, state: s } = this, t = o => v => Math.round((o[v] || 0) * 100), ids = plan.receivers.map(r => r.id); return [plan.mirrors.map(q => s.m[q.id]), plan.mirrors.map(q => q.id).map(t(s.turn)), ids.map(t(s.on)), ids.map(t(s.hold)), ids.filter(i => s.melted.includes(i)), +s.port, [...s.doors]]; }
  adopt([m, turn, on, hold, melted, port, doors]) {
    const { plan } = this, ids = plan.receivers.map(r => r.id), back = (names, l) => Object.fromEntries(names.map((n, i) => [n, l[i] / 100]).filter(([, v]) => v > 0)), names = plan.mirrors.map(q => q.id);
    this.state = { m: Object.fromEntries(names.map((n, i) => [n, m[i]])), turn: back(names, turn), on: back(ids, on), hold: back(ids, hold), melted: [...melted], port: !!port, doors: [...doors] }; this.close();
  }
}
