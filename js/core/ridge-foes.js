/* The people of Hallam Ridge: who stands where, by hand (level-foes.js tells what a line means, and runs them), and the two new kinds among them. `id` is what the record calls them.
     Bearer: a plate before him that no bullet goes through. He walks slowly at whoever he is after and turns slowly; while he reloads, or after the baton, the plate is down
     Operator: turns the mirror of the gallery back when nobody looks
     call: somebody has told him where they are, and he comes, until he has met one
     unseen: [[x, v, y], …] places he comes in at instead, the first one nobody looks at */
import { Hand, Puppet } from './level-foes.js';
import { STITCHER, ANVIL, TORO, FERRO } from './combat.js';
import { UP } from './site.js';
import { TOP } from './ridge.js';
import { clear } from './world.js';
import { wrap } from './util.js';

export const PLATE = { front: 50, fast: 1.6, far: 2.8, near: 15, turn: Math.PI / 2 };   // degrees to each side; m/s, and as long as he has nobody in sight within so many metres; radians a second
const front = (f, q) => Math.abs(wrap(Math.atan2(q.p.x - f.p.x, f.p.z - q.p.z) - f.yaw)) < PLATE.front * Math.PI / 180;
export class Bearer extends Hand {
  bearer = true;
  get plate() { return !(this.reload > 0 || this.daze > 0 || this.dead > 0); }
  get extra() { return +this.plate; }
  dudFor(q) { return this.plate && front(this, q); }
  /* he does not hide and does not step aside: he comes */
  react() { this.answer = null; this.sting = 0; this.stir = false; this.near = false; }
  step(h, k, w) { const calm = !this.see || Math.hypot(w.P.p.x - this.p.x, w.P.p.z - this.p.z) > PLATE.near; super.step(h, { ...k, speed: (calm ? PLATE.far : PLATE.fast) / (this.rush ? 1.35 : this.see || this.reload ? .75 : 1), turn: PLATE.turn, flee: 0 }, w); }
}
export class Bearing extends Puppet { bearer = true; get plate() { return this.extra === 1 && !(this.dead > 0); } dudFor(q) { return this.plate && front(this, q); } }

const TURN = { stand: 1.1, time: .9, rest: 14 };   // metres from the mirror; seconds at it; seconds until he does it again
export class Operator extends Hand {
  operator = true; pause = 0; at0 = 0;
  /* w.mirror: { p, wrong: is it turned away from how the crew had it, back() } */
  step(h, k, w) {
    this.pause -= h; const m = this.mirror; if (m && this.dead <= 0) {
      const looked = () => w.preys.some(q => q.down <= 0 && Math.hypot(q.p.x - m.p.x, q.p.z - m.p.z) < 26 && clear({ x: q.p.x, y: q.p.y + 1.5, z: q.p.z }, { ...m.p, y: m.p.y + 1.3 })), may = this.pause <= 0 && m.wrong && !this.sting && !this.see && !looked();
      if (may && !this.busy) { this.busy = true; const a = Math.atan2(this.p.x - m.p.x, m.p.z - this.p.z); this.task = { do: 'go', why: 'mirror', t: 0, at: { x: m.p.x + Math.sin(a) * TURN.stand, y: m.p.y, z: m.p.z - Math.cos(a) * TURN.stand } }; this.at0 = 0; } else if (!may && this.busy) { this.busy = false; this.task = null; }
      if (this.busy && this.task?.done && (this.at0 += h) > TURN.time) { m.back(); this.busy = false; this.task = null; this.pause = TURN.rest; }
    } super.step(h, k, w);
  }
}

/* kind, gun, area, the place they keep to (x, v, y: the nearest hiding place of the area) and the point they look at. call: 1 the first gate has hissed, 2 the last crew comes up the iron stair */
export const FOLK = [
  { id: 1, crew: 'a', kind: 'camper', weapon: ANVIL, zone: 'ridge-boiler', at: [-36.4, 14.9, UP], watch: [-32, 20], when: l => l.call === 1, unseen: [[-44.4, 4.4, UP], [-44.6, 8.6, UP], [-24, 16.4, UP]] },
  { id: 2, crew: 'a', kind: 'runner', weapon: STITCHER, zone: 'ridge-boiler', at: [-24.6, 14.6, 0], watch: [-24, 20], hunt: true, call: true, when: l => l.call === 1, unseen: [[-19.4, 10.6, 0], [-13, 9, 0]] },
  { id: 3, crew: 'a', kind: 'pusher', weapon: TORO, zone: 'ridge-boiler', at: [-31.2, 14.2, 0], watch: [-35, 20], hunt: true, call: true, when: l => l.call === 1, unseen: [[-18.6, 9.2, 0], [-12.4, 11, 0]] },
  { id: 4, crew: 'b', kind: 'pusher', weapon: TORO, zone: 'ridge-bridge', at: [22.6, 28.6, TOP], watch: [-20, 25], free: true, hunt: true, call: true, make: Bearer, puppet: Bearing },
  { id: 5, crew: 'b', kind: 'runner', weapon: STITCHER, zone: 'ridge-bridge', at: [24.4, 27, TOP], watch: [-20, 25], free: true, hunt: true, call: true },
  { id: 6, crew: 'b', kind: 'pusher', weapon: ANVIL, zone: 'ridge-roofs', at: [-43.4, 8.2, TOP], watch: [-30, 20], free: true, hunt: true, call: true, when: l => l.melted.includes('s1'), unseen: [[-43.4, 8.2, TOP], [-44, 31, TOP], [-23.6, 5.2, TOP]] },
  { id: 7, crew: 'c', kind: 'runner', weapon: STITCHER, zone: 'ridge-gallery', at: [37.4, 20.4, 0], watch: [22, 24], make: Operator },
  { id: 8, crew: 'c', kind: 'camper', weapon: FERRO, zone: 'ridge-gallery', at: [41.4, 24, UP], watch: [22, 24], free: true, sniper: true, posts: [24, 19] },
  { id: 9, crew: 'c', kind: 'pusher', weapon: TORO, zone: 'ridge-gallery', at: [38.4, 32.2, TOP], watch: [20, 28], hunt: true, make: Bearer, puppet: Bearing },
  { id: 10, crew: 'd', kind: 'camper', weapon: ANVIL, zone: 'ridge-cut', at: [-5.1, 30, 0], watch: [6, 18] },
  { id: 11, crew: 'd', kind: 'runner', weapon: STITCHER, zone: 'ridge-cut', at: [5.4, 30.6, 0], watch: [16, 20] },
  { id: 12, crew: 'e', kind: 'pusher', weapon: TORO, zone: 'ridge-salt', at: [-8.2, 44.6, 0], watch: [8, 36], make: Bearer, puppet: Bearing },
  { id: 13, crew: 'e', kind: 'runner', weapon: STITCHER, zone: 'ridge-salt', at: [9.4, 47, 0], watch: [8, 36] },
  { id: 14, crew: 'e', kind: 'pusher', weapon: ANVIL, zone: 'ridge-salt', at: [17, 44, 0], watch: [10, 36] },
  { id: 15, crew: 'f', kind: 'runner', weapon: STITCHER, zone: 'ridge-fins', at: [-20.4, 54.4, 0], watch: [-17, 48], hunt: true, call: true, when: l => l.call === 2, free: true },
  { id: 16, crew: 'f', kind: 'pusher', weapon: TORO, zone: 'ridge-fins', at: [-22.4, 57.4, 0], watch: [-17, 48], hunt: true, call: true, when: l => l.call === 2, free: true },
];
