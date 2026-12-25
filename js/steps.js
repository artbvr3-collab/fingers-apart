/* Footsteps, the player's and everybody else's, by the simple rules of Counter-Strike: whoever runs is heard, whoever goes slowly, crouched
   or aiming is not; a step is heard STEP.far metres away, evenly quieter until there, through walls and floors alike. A step sounds
   in the moment the picture puts the foot down (the gait in figure.js) and like the floor that is drawn there. Only sound: what the
   enemies hear is decided in modes/fight.js. Loudness by distance: `carry`, used by audio.js. */
import { rampAt } from './core/world.js';
import { UP, zoneAt } from './core/site.js';
import { dressOf } from './plant.js';
import { floorOf } from './house.js';

export const STEP = { hush: 1.9, far: 20 };   // m/s up to which nobody is heard, less than a jog and more than a crouched walk; metres
export const carry = far => Math.max(0, 1 - far / STEP.far) ** 1.3;
export const SURFACES = ['concrete', 'tile', 'metal', 'wood', 'snow'];
/* the materials of glsl.js by how they sound */
const MATTER = { 1: 'tile', 3: 'tile', 4: 'tile', 5: 'concrete', 6: 'concrete', 7: 'tile', 8: 'metal', 9: 'tile', 10: 'concrete', 11: 'metal', 15: 'wood', 16: 'metal', 19: 'snow', 21: 'metal', 22: 'tile', 23: 'tile' };
/* things somebody may climb on; all others are of metal */
const THINGS = { wood: ['crates', 'parcels', 'cargo', 'desk', 'table', 'bench', 'workbench', 'counter', 'bunk', 'seats', 'news', 'shelves', 'boat', 'dinghy', 'sofa', 'bed', 'lots', 'rostrum', 'chairs', 'piano', 'easel', 'tree', 'rootwall', 'roots'], concrete: ['blocks', 'barrier', 'sacks', 'planter', 'low', 'sill', 'wall', 'pier', 'weir', 'mud', 'statue'], snow: ['icebox', 'cores'] };
const OF = Object.fromEntries(Object.entries(THINGS).flatMap(([on, kinds]) => kinds.map(k => [k, on]))), FLOOR = new Set(['earth', 'lid', 'deck', 'ground']);
const NEAR = .06, ROUND = .16;   // metres a foot may be off the height of what carries it; how far over an edge one still stands

/* what somebody with the feet at p stands on, one of SURFACES */
export function surface(level, p) {
  if (!level) return 'tile';   // the pool
  const on = (level.index ? level.index.at(p.x, p.z) : level.solid).find(b => !b.thin && !b.step && Math.abs(b.y1 - p.y) < NEAR && p.x > b.x0 - ROUND && p.x < b.x1 + ROUND && p.z > b.z0 - ROUND && p.z < b.z1 + ROUND);
  if (on && !FLOOR.has(on.kind)) return OF[on.kind] || 'metal';
  if (!on && level.ramps?.some(q => Math.abs(rampAt(q, p.x, p.z, ROUND) - p.y) < NEAR && p.y > Math.min(q.y0, q.y1) + NEAR)) return 'metal';   // the treads of every stair are plates
  if (!level.zones) return MATTER[floorOf(level.place)] || 'concrete';
  const { look, plain, out } = dressOf(level.place), y = p.y + .3; return MATTER[(look[zoneAt(level.zones, { x: p.x, y, z: p.z })] || y > UP + 1 && out || plain).floor[1]] || 'concrete';
}
/* can this one be heard walking now? `zoom` belongs to the player alone */
export const heavy = P => P.grounded && P.state === 'run' && !(P.down > 0) && !(P.dead > 0) && P.low < .5 && !(P.zoom > .5) && P.speed > STEP.hush;

export class Steps {
  feet = new WeakMap();
  /* did a foot of this one come down since the last picture? */
  landed(who, pose) {
    const feet = pose?.gait?.feet; if (!feet) return false; const now = feet.map(f => f.down), was = this.feet.get(who) || now; this.feet.set(who, now); return now.some((down, i) => down && !was[i]);
  }
  /* after every picture: the events for audio.js. `pose`: that of the player, `poses`: those of the others */
  after({ player: P, foes, level, mate }, { pose, poses }) {
    const all = []; if (this.landed(P, pose) && heavy(P)) all.push({ name: 'step', on: surface(level, P.p), own: true, speed: P.speed });
    for (const f of [...(foes || []).filter(f => !f.mate), ...(mate?.here ? [mate] : [])]) { if (!this.landed(f, poses.get(f)) || !heavy(f)) continue; const { x, y, z } = f.p, far = Math.hypot(x - P.p.x, y - P.p.y, z - P.p.z); if (far < STEP.far) all.push({ name: 'step', on: surface(level, f.p), at: { x, y: y + .1, z }, far, speed: f.speed }); }
    return all;
  }
}
