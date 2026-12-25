/* What Hallam Ridge draws of its own (js/scene.js, LEVEL_LOOKS): a plain stand-in out of boxes and capsules, so that nothing there is invisible, until step 6 of T-564 (notes/sealed/T-564.md) gives it a look.
   What something is about to do is told by its light, as in machine-look.js: pale is harmless, orange gets ready, red hurts */
import { hex } from './shapes.js';
import { paperThings, beamThings } from './level-look.js';
import { RIDGE_WORKS as W } from './core/ridge.js';
import { WORKS } from './core/ridge-works.js';
import { MIRRORS } from './core/ridge-log.js';

const DARK = hex('#25292c'), STEEL = hex('#8c9399'), PAINT = hex('#c9a23a'), PALE = hex('#d9dcd6'), PLATE = hex('#5b6a70'), FAR = 60;
const HOT = [9, 7.6, 5.2, 1], THIN = [1.1, .9, .6, .5], KIND = { steam: [3.2, 1.1, .3], flue: [.3, 2, 2.6], solder: [2.6, 2, .3], core: [3.4, 2.6, 1.2] }, WAY = { east: [1, 0, 0], west: [-1, 0, 0], north: [0, 0, -1], south: [0, 0, 1], up: [0, 1, 0] };
export function ridgeThings(items, scene, eng) {
  const { mode: m, level } = eng, { eye } = scene, T = performance.now() / 1000, near = (x, z, d = FAR) => Math.hypot(x - eye.x, z - eye.z) < d, bar = (a, b, r, more) => items.push({ mesh: scene.cap, a, b, r: Array.isArray(r) ? r : [r, r], ...more }), box = (x, y, z, sx, sy, sz, more) => items.push({ mesh: scene.cap2, m: new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]), size: [sx, sy, sz], ...more });
  /* right, up, ahead of the feet of somebody who looks along yaw */
  const on = (p, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw), at = (r, y, a) => [p.x + c * r + s * a, p.y + y, p.z + s * r - c * a]; return { at, block: (r, y, a, sx, sy, sz, more) => { const [x, h, z] = at(r, y, a); items.push({ mesh: scene.cap2, m: new Float32Array([c * sx, 0, s * sx, 0, 0, sy, 0, 0, -s * sz, 0, c * sz, 0, x, h, z, 1]), size: [sx, sy, sz], ...more }); } }; };
  /* the line of light, and the glow where it ends */
  for (const { from: a, to: b, thin } of m.net.segments) { bar([a.x, a.y, a.z], [b.x, b.y, b.z], thin ? .02 : .1, { glow: thin ? THIN : HOT, alpha: thin ? .5 : 1, noShadow: true }); if (!thin) { bar([a.x, a.y, a.z], [b.x, b.y, b.z], WORKS.radius, { glow: [1.6, 1.3, .8, .12], alpha: .12, noShadow: true }); if (near(b.x, b.z, 30)) box(b.x, b.y, b.z, .3, .3, .3, { glow: HOT, noShadow: true }); } }
  /* the glass on its foot, and an arrow the way it sends */
  const held = m.log.boss === 2 && m.log.goal === 'held'; for (const { id, x, v, y } of W.mirrors) if (near(x, -v) && !(held && id === 'm7')) { const d = WAY[MIRRORS[id].names[m.log.m[id]]], h = y + 1.3, side = d[0] ? [0, 0, 1] : [1, 0, 0]; bar([x - side[0] * .45, h, -v - side[2] * .45], [x + side[0] * .45, h, -v + side[2] * .45], .16, { tint: PALE }); bar([x, y + 1.95, -v], [x + d[0] * .7, y + 1.95 + d[1] * .7, -v + d[2] * .7], [.07, .02], { glow: [2.4, 1.7, .5, 1], noShadow: true }); }
  for (const { mirror, x, v, y } of W.cranks) if (near(x, -v)) { box(x, y + .5, -v, .18, 1, .18, { tint: DARK }); bar([x - .28, y + 1.05, -v], [x + .28, y + 1.05, -v], .05, { tint: PAINT }); if (!mirror) box(x, y + 1.3, -v, .1, .1, .1, { tint: PAINT }); }
  /* what it can end on: a disc in the colour of its kind, brighter while it is lit. And over a gate that belongs to one a lamp of the same colour, dark while it is shut, blinking faster the sooner it closes: a gate that opens far away is seen as well as heard */
  const { on: lit, hold } = m.net.state; for (const r of W.receivers) {
    const c = KIND[r.kind], done = m.log.melted.includes(r.id), k = done ? .02 : .12 + (lit[r.id] || 0) / (WORKS[r.kind].wait || 1) * .9; if (near(r.x, -r.v)) for (const s of [.42, .2]) box(r.x, r.y, -r.v, s, s, s, { glow: [...c.map(q => q * k), 1], noShadow: true });
    const g = r.gate && level.gates.find(q => q.id === r.gate); if (!g || r.kind !== 'steam' || !near(g.x, g.z)) continue; const left = hold[r.id] || 0, open = left > 0, blink = !open ? .06 : left > 5 ? 1 : .35 + .65 * (Math.sin(T * (16 - left * 2)) > 0), high = (g.y || 0) + 2.75; for (const s of [-1, 1]) { const off = g.axis === 'v' ? [s * .5, 0] : [0, s * .5]; box(g.x + off[0], high, g.z + off[1], .22, .22, .22, { glow: [...c.map(q => q * 1.4 * blink), 1], noShadow: true }); }
    if (open) for (let i = 0; i < 6; i++) { const q = (T * .9 + i / 6) % 1, s = i % 2 ? 1 : -1, off = g.axis === 'v' ? [s * 1.1, 0] : [0, s * 1.1]; bar([g.x + off[0], high - q * .2 + q * 1.1, g.z + off[1]], [g.x + off[0] * (1 + q * .5), high + q * 1.3, g.z + off[1] * (1 + q * .5)], .08 + q * .2, { glow: [.7, .7, .68, .3 * (1 - q)], alpha: .3 * (1 - q), noShadow: true }); }
  }
  /* warm air */
  for (const f of W.flues) if (m.net.works(f.plate)) { const [a, b, c, d] = f.at, x = (a + c) / 2, z = -(b + d) / 2; if (near(x, z)) for (let i = 0; i < 9; i++) { const q = (T * .55 + i / 9) % 1, w = i * 2.4, y = f.y0 + q * (f.y1 - f.y0 + 1); bar([x + Math.sin(w) * (c - a) * .36, y, z + Math.cos(w) * (d - b) * .36], [x + Math.sin(w) * (c - a) * .36, y + .9, z + Math.cos(w) * (d - b) * .36], .02, { glow: [.4, 1.5, 1.9, .5], alpha: .5, noShadow: true }); } }
  { const { x, v, y } = W.port; if (!m.log.port && near(x, -v)) { box(x, y + 1.1, -v, .1, .3, .2, { tint: DARK }); bar([x, y + 1.2, -v], [x + .3, y + 1.5, -v], .04, { tint: PAINT }); } }
  paperThings(items, scene, eng); beamThings(items, scene, eng, T);
  for (const f of eng.foes) if (!(f.dead > 0) && near(f.p.x, f.p.z, 90)) {
    if (f.bearer) { const { block } = on(f.p, f.yaw), up = f.plate; block(up ? 0 : .5, up ? .95 : .45, up ? .62 : .35, .95, up ? 1.5 : .8, .06, { tint: PLATE }); if (up) block(0, 1.35, .66, .4, .12, .03, { glow: [.5, .6, .6, 1], noShadow: true }); }
    else if (f.cutter) cutter(on(f.p, f.yaw), bar, f, T); else if (f.mender) mender(on(f.p, f.yaw), bar, f, T); else if (f.glint) glint(bar, f, T); else if (f.boss) keeper(bar, on, f, T, m);
  }
}
function cutter({ at, block }, bar, f, T) {
  const hot = f.state === 'wind' || f.state === 'lunge', out = f.state === 'sleep' || f.wreck, tilt = f.wreck ? -.12 : 0, spin = T * 40 * f.spin; block(0, .42 + tilt, -.12, .62, .42, .9, { tint: PAINT }); for (const r of [-.4, .4]) block(r, .2, -.1, .18, .36, 1.05, { tint: DARK });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + spin; bar(at(0, .5 + tilt, .7), at(Math.sin(a) * .42, .5 + tilt + Math.cos(a) * .1, .7 + Math.cos(a) * .3), .035, hot ? { glow: [5, .7, .15, 1], noShadow: true } : { tint: STEEL }); }   // the disc lies nearly flat
  block(0, .78 + tilt, .15, .3, .14, .1, { glow: out ? [.05, .05, .05, 1] : hot ? [5, .4, .1, 1] : f.state === 'jam' ? [.2, 1.8, .6, 1] : [2.2, 1.6, .5, 1], noShadow: true }); block(0, .62 + tilt, -.6, .34, .24, .08, { glow: f.state === 'jam' ? [.4, 3, .9, 1] : [.15, .9, .3, 1], noShadow: true });
}
function mender({ at, block }, bar, f, T) {
  block(0, .62, 0, .5, .5, .6, { tint: PALE }); for (const r of [-.26, .26]) bar(at(r, .16, -.2), at(r, .16, .25), .15, { tint: DARK }); block(0, 1.05, .1, .26, .18, .22, { glow: [.4, 1.3, 2.4, 1], noShadow: true }); const k = f.state === 'mend'; for (const r of [-.3, .3]) bar(at(r, .8, .2), at(r * .5, k ? .35 : .6, .85), .04, { tint: STEEL }); if (k && Math.sin(T * 47) > -.3) bar(at(-.1, .4, .85), at(.1, .3 + Math.sin(T * 31) * .1, 1.1), .03, { glow: [2, 4, 8, 1], noShadow: true });
}
function glint(bar, f, T) {
  const { p, dir: d } = f, at = k => [p.x + d.x * k, p.y + d.y * k, p.z + d.z * k], hum = f.state === 'hum', ray = f.state === 'ray'; bar(at(-.35), at(.1), [.2, .3], { tint: DARK }); bar(at(.1), at(.2), [.34, .56], { tint: STEEL }); bar(at(-.42), at(-.36), .12, { glow: f.open ? [.4, 3.2, 1, 1] : [.2, .7, .3, 1], noShadow: true });
  bar(at(.2), at(.26), .2, { glow: ray ? HOT : hum ? [2 + 4 * f.t / 1.4, 1.2, .3, 1] : [.5, .45, .35, 1], noShadow: true }); if (!hum && !ray) return; const { from, dir, far } = f.ray, to = [from.x + dir.x * far, from.y + dir.y * far, from.z + dir.z * far]; bar([from.x, from.y, from.z], to, ray ? .09 : .012, { glow: ray ? HOT : [2.4, 1.3, .3, .6], alpha: ray ? 1 : .6, noShadow: true }); if (hum) bar(to, to, .16 + .05 * Math.sin(T * 30), { glow: [3, 1.6, .3, 1], noShadow: true });
}
function keeper(bar, on, f, T, m) {
  const { p } = f, bare = f.phase !== 1, box = on(p, f.yaw), sh = s => box.at(s * .85, .75, 0); bar([p.x, p.y - .75, p.z], [p.x, p.y + .75, p.z], [.85, .95], { tint: bare ? DARK : STEEL }); if (!bare) for (let i = 0; i < 3; i++) if (i < Math.ceil(f.armour / 6)) box.block(0, -.6 + i * .6, .1, 1.95, .5, 1.95, { tint: PALE, ...(f.hot > .05 ? { glow: [2.4 * f.hot, .8 * f.hot, .2 * f.hot, 1] } : {}) });
  f.hands.forEach((q, i) => { const s = i ? 1 : -1, a = sh(s); bar(a, [q.x, q.y, q.z], [.2, .13], { tint: PLATE }); bar([q.x, q.y - .1, q.z], [q.x, q.y + .1, q.z], .22, { tint: DARK }); }); { const l = f.lamp, wild = f.act === 'draw' || f.act === 'rear' || f.act === 'wind' || f.act === 'load'; bar([l.x, l.y, l.z], [l.x, l.y - .02, l.z], .24, { glow: f.blind ? [.3, .3, .3, 1] : wild ? [6, .6, .1, 1] : [4, 3.4, 2.2, 1], noShadow: true }); }
  if (f.act === 'open' || f.act === 'tired') box.block(0, 0, .9, .5, .5, .2, { glow: [.5, 3.4, 1, 1], noShadow: true });
  if (f.carrying) { const { from, dir, far } = f.ray, foot = m.net.segments.find(s => s.hit.mirror === 'm7')?.to; bar([from.x, from.y, from.z], [from.x + dir.x * far, from.y + dir.y * far, from.z + dir.z * far], .16, { glow: HOT, noShadow: true }); if (foot) bar([foot.x, foot.y, foot.z], [f.lamp.x, f.lamp.y, f.lamp.z], .05, { glow: THIN, alpha: .5, noShadow: true }); }
  for (const s of f.salts) { const k = Math.min(1, s.t / s.time), l = (a, b) => a + (b - a) * k, y = l(s.from.y, .15) + Math.sin(Math.PI * k) * 1.6; bar([l(s.from.x, s.to.x), y, l(s.from.z, s.to.z)], [l(s.from.x, s.to.x), y + .02, l(s.from.z, s.to.z)], .2, { glow: [5, 2.4, .6, 1], noShadow: true }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; bar([s.to.x + Math.sin(a) * 1.7, .04, s.to.z + Math.cos(a) * 1.7], [s.to.x + Math.sin(a + .5) * 1.7, .04, s.to.z + Math.cos(a + .5) * 1.7], .05, { glow: [3, .8, .1, 1], noShadow: true }); } }
  f.place.vats.forEach(({ x, v }, i) => { if (m.log.cut.includes(i)) return; bar([x, 1.1, -v], [x, 12, -v], .03, { tint: DARK }); bar([x, 12, -v], [x, 13, -v], .8, { tint: PLATE }); bar([x, 1.05, -v], [x, 1.2, -v], .14, { glow: [2.6, 2, .3, 1], noShadow: true }); });
}
