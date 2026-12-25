/* Grenades: one in the hand of the player and those that fly. The arc that is shown and the flight come out of the same function with
   the same steps, so the arc cannot lie. Heal (heal.js) owns the stock and the wheel, this reads the buttons: `grenade` takes
   the last one into the hand or puts it away, holding `fire` brings the arm back, letting go throws. No cooking: the time of a
   grenade begins when it leaves the hand, so it can be held as long as one likes.
   P.nade: { i: which of the ITEMS, t: seconds in the hand, armed: the trigger was pulled, arm: seconds the arm has been going back,
   free: let go, go: seconds of the swing } ; P.toss: { i, t }: the arm after the throw. */
import { ITEMS, FRAG, SMOKE } from './heal.js';
import { cast, meet } from './world.js';
import { Cloud, CLOUD } from './smoke.js';
import { clamp, RAD } from './util.js';

/* seconds: until it can be thrown; the arm goes back; the swing until it leaves the hand; the gun is back after it; after putting it away */
export const DRAW = .3, BACK = .25, SWING = .07, AFTER = .35, AWAY = .2;
/* One strength; how far it goes comes from the look: 10 m on flat ground looking level. The speed of the legs does not count, or
   moving would spoil every throw. LIFT: so much steeper than the look. NEAR: it is thrown at what the reticle is on, but never at anything
   nearer to the player than this. SIDE, OVER: where it leaves the hand, beside the head on the side of the camera and over the eyes */
export const FLY = { speed: 15, gravity: 14, bounce: .4, slide: .75, roll: 1.1, drag: 4.5, r: .06, step: 1 / 120 }, FUSE = 3, WAIT = .6;
const LIFT = 9 * RAD, NEAR = 4, SIDE = .44, OVER = .14, FAR = 40;

/* one step of FLY.step seconds. Returns what it struck: { up: a floor, v: how hard } or null */
export function fly(n) {
  const h = FLY.step, v = n.v; if (n.rest) { n.t += h; return null; } let left = 1, hit = null; v.y -= FLY.gravity * h;
  for (let i = 0; i < 4 && left > 1e-6; i++) {
    const d = { x: v.x * h * left, y: v.y * h * left, z: v.z * h * left }, m = meet(n, d, FLY.r), k = m ? m.k : 1; n.x += d.x * k; n.y += d.y * k; n.z += d.z * k; if (!m) break; left *= 1 - k; n[m.axis] += m.sign * 1e-4; const into = Math.abs(v[m.axis]), up = m.axis === 'y' && m.sign > 0;
    if (up && into < FLY.roll) { v.y = 0; const flat = Math.hypot(v.x, v.z), keep = Math.max(0, flat - FLY.drag * h * left) / (flat || 1); v.x *= keep; v.z *= keep; if (flat * keep < .15) { n.rest = true; v.x = v.z = 0; } n.floor = true; if (!n.met) hit = { up, v: into }; if (n.rest) break; }
    else { const s = m.sign * into * FLY.bounce; for (const c of ['x', 'y', 'z']) v[c] *= FLY.slide; v[m.axis] = s; hit = { up, v: into }; }
    n.met ??= n.t; if (up) n.floor = true;
  }
  n.t += h; return hit;
}
/* does it go off now? A frag after its time, smoke at the first floor or soon after it has met anything */
export const due = n => n.i === SMOKE ? n.floor || n.met !== undefined && n.t - n.met >= WAIT || n.t >= FUSE : n.t >= FUSE;

export class Nades {
  constructor(eng, heal) { Object.assign(this, { eng, heal, P: eng.player, thrown: 0, live: [], late: 0, clouds: eng.level.clouds = [] }); heal.hand = this; }
  clear() { this.live = []; this.clouds.length = 0; this.P.nade = this.P.toss = null; }
  /* where it would leave the hand now and how fast */
  aim(i) {
    const { P, eng: { cam: c } } = this, s = Math.sin(P.yaw), k = Math.cos(P.yaw), f = c.f, body = { x: P.p.x, y: P.p.y + P.eye - P.dip + OVER, z: P.p.z }, out = { x: k * SIDE * P.side, y: 0, z: s * SIDE * P.side }, m = meet(body, out, FLY.r + .02), share = m ? Math.max(0, m.k - .02) : 1, at = { x: body.x + out.x * share, y: body.y, z: body.z + out.z * share };
    const far = Math.max(c.far + NEAR, cast(c.x, c.y, c.z, f.x, f.y, f.z, FAR)), x = c.x + f.x * far - at.x, y = c.y + f.y * far - at.y, z = c.z + f.z * far - at.z, flat = Math.hypot(x, z) || 1, up = clamp(Math.atan2(y, flat) + LIFT, -1.4, 1.4), v = FLY.speed * Math.cos(up); return { i, ...at, v: { x: x / flat * v, y: FLY.speed * Math.sin(up), z: z / flat * v }, t: 0 };
  }
  /* the way it would take: { at: points, end: where it goes off, rest: it lies still there } */
  arc(i = this.P.nade.i) {
    const n = this.aim(i), at = [[n.x, n.y, n.z]], low = this.floor; let hops = 0; for (let k = 1; !due(n); k++) { const hit = fly(n); if (hit) hops++; if (hit || k % 3 === 0) at.push([n.x, n.y, n.z]); if (n.rest && n.i !== SMOKE || n.y < low) break; } at.push([n.x, n.y, n.z]); return { at, end: [n.x, n.y, n.z], hops };
  }
  get floor() { return (this.eng.level.base || 0) - 3; }
  take(i) {
    const { P, heal } = this; if (P.down > 0 || P.nade?.i === i) return; heal.cancel(); heal.want = -1; heal.hook?.away(); heal.nade = i; P.nade = { i, t: 0, armed: false, arm: 0, free: false, go: 0 }; P.reload = 0; P.load = null; this.eng.emit('draw', { item: i });
  }
  /* back into the pocket; the gun comes up again */
  away() { const { P } = this; if (!P.nade) return; P.nade = null; P.unready = Math.max(P.unready, AWAY); this.eng.emit('stow'); }
  relax() { const n = this.P.nade; if (n) Object.assign(n, { armed: false, free: false, arm: 0, go: 0 }); }

  step(h, pressed, input) {
    this.late += h; while (this.late > FLY.step - 1e-9) { this.late -= FLY.step; this.live = this.live.filter(n => this.pass(n)); }
    const { clouds } = this; for (const c of clouds) c.step(h); while (clouds.length && (clouds[0].dead || clouds.length > CLOUD.most)) clouds.shift(); this.hold(h, pressed, input);
  }
  pass(n) {
    n.was = { x: n.x, y: n.y, z: n.z }; const hit = fly(n), { p } = this.P, far = Math.hypot(n.x - p.x, n.y - p.y, n.z - p.z); if (n.y < this.floor) return false; if (hit && hit.v > .5) this.eng.emit('clink', { far, v: hit.v, item: n.i }); if (!due(n)) return true;
    this.burst(n, far); return false;
  }
  burst(n, far) { const at = { x: n.x, y: n.y, z: n.z }; const hits = n.i === FRAG && this.blast?.(at, n) || 0; this.eng.emit(n.i === SMOKE ? 'hiss' : 'blast', { at, far, hits }); if (n.i === SMOKE) this.clouds.push(new Cloud(at)); }
  /* between two steps, for the picture */
  at(n) { const k = clamp((this.late + this.eng.left) / FLY.step, 0, 1), w = n.was || n; return [w.x + (n.x - w.x) * k, w.y + (n.y - w.y) * k, w.z + (n.z - w.z) * k]; }

  hold(h, pressed, { held }) {
    const { P, heal } = this; if (P.toss && (P.toss.t += h) > AFTER) P.toss = null; if (P.down > 0) { P.nade = P.toss = null; return; }
    if (pressed.includes('grenade')) { if (P.nade) this.away(); else { const i = heal.stock[heal.nade] ? heal.nade : [FRAG, SMOKE].find(q => heal.stock[q]) ?? heal.nade; if (heal.stock[i]) this.take(i); else this.eng.emit('healNo', { why: 'none', item: i }); return; } }
    const n = P.nade; if (!n) return;
    if (pressed.includes('swap') || pressed.includes('melee')) { this.away(); return; } if (pressed.includes('reload')) { this.away(); P.buf.reload = AWAY; return; }
    if (P.swap) return; n.t += h; if (pressed.includes('fire')) { n.armed = true; n.free = false; }
    if (P.busy) { n.armed = n.armed && !!held.fire; n.free = false; n.arm = n.go = 0; return; }   // both arms are needed; who still holds the trigger goes on afterwards
    if (!n.armed || n.t < DRAW) return; if (!held.fire) n.free = true; n.arm += h; if (n.free && n.arm >= BACK && (n.go += h) >= SWING) this.launch(n.i);
  }
  launch(i) {
    const { P, heal } = this; heal.stock[i]--; this.thrown++; if (!heal.stock[i]) heal.nade = [FRAG, SMOKE].find(q => heal.stock[q]) ?? i;
    P.nade = null; P.toss = { i, t: 0 }; P.unready = Math.max(P.unready, AFTER); const n = { ...this.aim(i), id: this.thrown }; this.live.push(n); this.eng.emit('toss', { item: i, at: [n.x, n.y, n.z], v: [n.v.x, n.v.y, n.v.z] });
  }
}
export const isNade = i => !!ITEMS[i]?.nade;
