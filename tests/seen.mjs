/* Runs in the page: how well can an enemy be seen at every hiding place of the factory? For each place a point is looked for from
   which a player would see it, 5 to 12 m away, with the flashlight turned `aside` by so many degrees; 0: straight at the enemy, up or down too. The picture is drawn with the enemy, without, and
   with the enemy all white, which tells the pixels it covers. `look`: one of the looks of models.js, or they take turns. `marks`: the setting “Enemy highlight”; `every`: only each so many-th place; `from`: these points to look from instead of the first good one. `crowd`: so many others come before that enemy in the list, out of sight. `far`: mean distance of the colours of those pixels from what is behind
   them, 0…1; `share`: how many of them differ clearly; `n`: how many there are. */
import { Foe } from '../js/core/foe.js';
import { close } from '../js/core/site.js';
import { clear, support } from '../js/core/world.js';

const W = 640, H = 360, CLEAR = .055, ENOUGH = 120, STILL = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
/* Points on the floor from which the head or the belt of a figure at `at` can be seen. */
function* views(at) {
  const head = { x: at.x, y: at.y + 1.2, z: at.z }, belt = { ...head, y: at.y + .7 };
  for (const d of [8, 10, 6.5, 12, 5]) for (let i = 0; i < 24; i++) {
    const a = i * 2.399, x = at.x + Math.sin(a) * d, z = at.z - Math.cos(a) * d;
    for (const y of new Set([at.y, 6.8, 3.4, 0, -3.4])) {
      const eye = { x, y: y + 1.75, z };
      if (support(x, z, y + .1, .3) === y && clear(head, eye, .1) && clear(belt, eye, .05) && clear({ x, y: y + .5, z }, { x, y: y + 2, z }, .4)) { yield { x, y, z }; break; }
    }
  }
}
export async function seen(app, { aside = 24, bright = 1, look: wear, marks = true, every = 1, from: eyes = null, crowd = 0 } = {}) {
  const { eng: e, scene } = app, m = e.mode, l = e.level, gl = scene.r.gl, P = e.player, out = [];
  m.t = 1; m.step = () => {}; app.state = 'still'; e.s = { ...e.s, bright, marks, detail: 2 }; l.loot = []; P.down = 0; P.hp = 100;   // he may have been shot while the light was made, and whoever lies there has no flashlight
  for (const g of l.gates) if (!['start', 'exit'].includes(g.id)) { g.open = true; g.k = 1; }
  close(l);
  const shot = () => { scene.r.size(W, H); scene.draw(e, 0); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
  const others = Array.from({ length: crowd }, (_, i) => { const q = { x: i, y: -60, z: 0 }, f = new Foe('camper', { ...q, out: q }, () => .3, q, 0); f.zone = l.zones[0]; f.step = () => {}; return f; });
  const look = (z, s, at, from) => {
    const f = new Foe('camper', { ...at, out: at }, () => .3, from, 0); f.zone = z; if (wear) scene.looks.set(f, wear); f.step = () => {}; f.yaw = f.body = Math.atan2(from.x - at.x, at.z - from.z) + .6;
    Object.assign(P.p, from); P.v = { x: 0, y: 0, z: 0 }; e.foes = [...others, f]; e.face(Math.atan2(at.x - from.x, from.z - at.z) + aside * Math.PI / 180 * (s.x > 0 ? 1 : -1));
    e.frame(1 / 60, STILL); if (!aside) P.pitch = Math.atan2(at.y + 1 - from.y - 1.6, Math.hypot(at.x - from.x, at.z - from.z)); e.frame(.3, STILL); scene.hand = scene.eye = null; shot();
    const A = shot(); scene.person = function (who, P, at, pose, more, ...rest) { return Object.getPrototypeOf(this).person.call(this, who, P, at, pose, P === f ? { ...more, glow: [2.2, 2.1, 1.7, .99] } : more, ...rest); }; const F = shot(); delete scene.person; e.foes = others; const B = shot(); let n = 0, sum = 0, good = 0;
    for (let k = 0; k < A.length; k += 4) {
      if (Math.min(F[k], F[k + 1], F[k + 2]) < 215 || Math.max(F[k] - B[k], F[k + 1] - B[k + 1], F[k + 2] - B[k + 2]) < 30) continue;
      const c = Math.hypot(A[k] - B[k], A[k + 1] - B[k + 1], A[k + 2] - B[k + 2]) / 441.7; n++; sum += c; good += c > CLEAR;
    }
    return { zone: z.id, at: [at.x, -at.z, at.y], from: [+from.x.toFixed(2), +(-from.z).toFixed(2), from.y], yaw: +(P.yaw * 180 / Math.PI).toFixed(0), n, far: n ? +(sum / n).toFixed(3) : 0, share: n ? +(good / n).toFixed(2) : 0 };
  };
  let nth = 0; for (const z of l.zones) for (const s of z.spots) {
    if (nth++ % every) continue;
    let best = null, left = 8;
    for (const from of eyes || views(s.out)) { const r = look(z, s, s.out, from); if (!best || r.n > best.n) best = r; if (r.n >= ENOUGH || !--left) break; }
    out.push(best?.n >= ENOUGH ? best : { zone: z.id, at: [s.out.x, -s.out.z, s.out.y], far: null });
  }
  return out;
}
