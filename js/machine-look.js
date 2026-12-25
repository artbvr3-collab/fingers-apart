/* The loader and the watchers of the Freight Yard (core/machines.js) out of boxes and capsules. What they are about to do is told by their lights: the loader's
   lamps are white while it hunts, red when it is going to charge, dark while it is dazed; the light of a watcher turns from white to red */
import { hex } from './shapes.js';
import { SIGHT_OF } from './core/machines.js';

const PAINT = hex('#d08a1f'), DARK = hex('#25292c'), STEEL = hex('#8c9399'), RUST = hex('#6b4632'), CELLS = hex('#3f6f4c');
export function machineThings(items, scene, eng, T) {
  for (const f of eng.foes) if (f.machine && !(f.dead > 0)) { if (f.loader) loader(items, scene, f, T); else if (f.watcher) watcher(items, scene, f, T); }
}
function loader(items, scene, f, T) {
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), mad = f.state === 'charge' || f.state === 'rev', out = f.state === 'dazed' || f.state === 'sleep', shiver = f.state === 'rev' ? Math.sin(T * 70) * .02 : 0;
  /* right, up, ahead of the middle; ahead is where it looks */
  const box = (r, y, a, sx, sy, sz, more) => items.push({ mesh: scene.cap2, m: new Float32Array([c * sx, 0, s * sx, 0, 0, sy, 0, 0, -s * sz, 0, c * sz, 0, f.p.x + c * r + s * a, y + shiver, f.p.z + s * r - c * a, 1]), size: [sx, sy, sz], ...more }), at = (r, y, a) => [f.p.x + c * r + s * a, y + shiver, f.p.z + s * r - c * a], bar = (p, q, r, more) => items.push({ mesh: scene.cap, a: at(...p), b: at(...q), r: [r, r], ...more });
  box(0, .75, -.1, 1.5, .7, 2, { tint: PAINT }); box(0, 1.25, -.75, 1.4, .5, .8, { tint: PAINT }); box(0, .42, 0, 1.3, .2, 2.3, { tint: DARK }); for (const r of [-.68, .68]) for (const a of [-.8, .75]) bar([r - .1, .36, a], [r + .1, .36, a], .34, { tint: DARK });
  for (const r of [-.62, .62]) { bar([r, 1.1, .5], [r, 2.2, .35], .05, { tint: DARK }); bar([r, 1.4, -.95], [r, 2.2, -.7], .05, { tint: DARK }); } box(0, 2.24, -.18, 1.4, .08, 1.25, { tint: PAINT });   // the cage over an empty seat
  box(0, 1.1, 1.0, 1.7, 1.5, .1, { tint: STEEL }); box(0, 1.1, 1.06, 1.72, .16, .06, { tint: PAINT }); for (const r of [-.45, .45]) { bar([r, .3, .98], [r, 2.3, .98], .06, { tint: DARK }); box(r, f.fork, 1.75, .16, .07, 1.4, { tint: STEEL }); }   // the shield in front, the mast, the fork
  box(0, 1.0, -1.28, 1.05, .75, .32, { tint: CELLS }); for (const r of [-.3, 0, .3]) box(r, 1.0, -1.45, .16, .5, .04, { glow: [.3, 2.4, .8, 1], noShadow: true }); bar([.35, 1.42, -1.2], [-.35, 1.42, -1.2], .03, { tint: RUST });   // the battery at the back glows: here
  for (const r of [-.55, .55]) box(r, 2.05, .5, .26, .16, .08, { glow: out ? [.15, .13, .1, 1] : mad ? [6 + 3 * Math.sin(T * 30), .4, .1, 1] : [3.4, 3.2, 2.6, 1], noShadow: true }); if (f.state !== 'sleep') box(0, 2.38, -.5, .2, .2, .2, { glow: [2.6 * (Math.sin(T * 7) > 0), 1.2 * (Math.sin(T * 7) > 0), 0, 1], noShadow: true });
}
function watcher(items, scene, f, T) {
  const { x, y, z } = f.p, cp = Math.cos(f.pitch), d = [Math.sin(f.yaw) * cp, Math.sin(f.pitch), -Math.cos(f.yaw) * cp], along = k => [x + d[0] * k, y + d[1] * k, z + d[2] * k], side = Math.sign(x), bar = (a, b, r, more) => items.push({ mesh: scene.cap, a, b, r, ...more });
  bar([x + side * .4, y + .5, z], [x, y + .3, z], [.05, .05], { tint: DARK }); bar(along(-.28), along(.24), [.17, .2], { tint: PAINT }); if (!f.on) { bar(along(.27), along(.3), [.12, .12], { tint: DARK }); return; }
  const k = f.fill, blink = k > .99 ? .5 + .5 * Math.sin(T * 25) : 1, glow = [3.2 + 3 * k, 3 * (1 - k), 2.6 * (1 - k)].map(v => v * blink); bar(along(.27), along(.3), [.13, .13], { glow: [...glow, 1], noShadow: true }); const far = 9; bar(along(.35), along(far), [.1, Math.tan(SIGHT_OF.wide) * far * .8], { glow: glow.map(v => v * .16).concat(.05), alpha: .05, noShadow: true });
}
