/* The picture behind the menus: the chosen building with the player standing in it, in the chosen skin. Always the same
   moment, drawn once; the light of the place has to be traced before (scene.js). */
import { Engine } from './core/engine.js';
import { Site } from './modes/site.js';
import { close } from './core/site.js';
import { support, setLevel } from './core/world.js';
import { rng } from './core/util.js';

/* where the camera stands [x, v, y of the floor], how high, where it looks (degrees, 0 inwards, 90 east; up), and the player: metres
   ahead, share of the half picture to the right, degrees turned away from the camera; `key`: the lamp beside it */
const SHOTS = {
  factory: { at: [3.6, 2.2, 0], tall: 1.2, yaw: -25, pitch: 3, ahead: 2.9, right: .5, turn: 25 },
  institute: { at: [-12, 35.4, 0], tall: 1.2, yaw: 40, pitch: 5, ahead: 2.9, right: .5, turn: 25 },
  quay: { at: [3.4, 42, 0], tall: 1.2, yaw: 200, pitch: 5, ahead: 2.9, right: .5, turn: 25, key: [2, 2, 2.2] },
  cistern: { at: [1.3, 24, 0], tall: 1.2, yaw: 0, pitch: 2, ahead: 2.9, right: .5, turn: 25 },
};
const FOV = 46, RAD = Math.PI / 180, STILL = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };

export function stage(place, settings, shot = SHOTS[place]) {
  const eng = new Engine({ ...settings }), mode = new Site(eng, { level: 0, place, rand: rng(11) }), { level, player: P } = eng, { at: [x, v, y], tall, yaw, pitch, ahead, right, turn } = shot, a = yaw * RAD, u = pitch * RAD;
  mode.step = () => {}; eng.foes = []; level.loot = []; for (const g of level.gates) if (!['start', 'exit'].includes(g.id)) { g.open = true; g.k = 1; } close(level);
  const side = () => right * ahead * Math.tan(FOV / 2 * RAD) * Math.min(1.9, innerWidth / innerHeight), stand = () => { const s = innerWidth > 900 ? side() : 0, p = { x: x + Math.sin(a) * ahead + Math.cos(a) * s, z: -v - Math.cos(a) * ahead + Math.sin(a) * s }; setLevel(level); Object.assign(P.p, p, { y: support(p.x, p.z, y + .3, .1) }); P.v = { x: 0, y: 0, z: 0 }; };
  stand(); eng.face((yaw + 180 - turn) * RAD); eng.frame(.2, STILL);
  eng.view = () => { stand(); return { p: P.p, e: null, foes: [], cam: { x, y: y + tall, z: -v, far: ahead, f: { x: Math.sin(a) * Math.cos(u), y: Math.sin(u), z: -Math.cos(a) * Math.cos(u) } } }; };
  /* a soft lamp beside the camera, so that whoever stands there is seen in the dark places too */
  eng.lamp = () => { const d = [P.p.x, P.p.y + 1.15, P.p.z], from = [x - Math.cos(a) * .9 + Math.sin(a) * .5, y + 2.3, -v - Math.sin(a) * .9 - Math.cos(a) * .5], w = d.map((q, i) => q - from[i]), l = Math.hypot(...w); return [{ at: from, dir: w.map(q => q / l), reach: 7, soft: 1, big: true, colour: (shot.key || [5, 5, 5.4]) }]; };
  /* the settings as they are now, but the lens of this picture */
  eng.fit = now => { eng.s = { ...now, fov: FOV }; return eng; };
  return eng.fit(settings);
}
