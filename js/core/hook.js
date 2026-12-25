/* The snap hook, after the one of ARC Raiders (measured in the owner's recordings, notes/hook.md). It is taken from the wheel like a grenade and
   stays in the right hand, both guns on the back; `fire` shoots the hook at what the reticle is on, a moment later the rope pulls her there, and `aim`
   lets go at any time. She keeps the speed she has then, so letting go early is a leap. An edge on the way is caught without the stick.
   Half of the charge a shot; it comes back by itself. Nothing is ever used up.
   P.hook: { t: seconds in the hand, bare: the gun was on the back before, ask: seconds a press still waits, deaf: the button that let go is still held,
   line: the rope while it is out }
   line: { from, to: where it left the hand and where it holds, axis, sign: where that side looks, t: seconds since the shot, fly: seconds until it is there,
   far: metres, on: it holds, pulls: she is being pulled, speed, wall: something is in her way, way: over the floor to it, best, stuck }
   The pull itself is a part of the body's step: player.js, haul(); the numbers are in rope.js. */
import { SNAP, pullOf } from './rope.js';
import { FEEL, HANDS } from './player.js';
import { cast, meet, hits, support } from './world.js';

const STEP = .5, FAR = 60, SIDE = .3, OVER = .06, EDGE = 1.6, UNDER = .15, BACK = .7, SLIPS = new Set(['glass', 'gate']);   // metres: between two looks along the way (less than meet() allows); of the look; the hand beside the head and over the eyes; so far below the edge of a roof the hook still goes to that edge, it holds so far under it, and there is a floor so far behind it

export class Hook {
  constructor(eng, heal) { Object.assign(this, { eng, heal, P: eng.player, charge: 1, rest: 0, fired: 0 }); heal.hook = this; }
  clear() { this.charge = 1; this.rest = 0; this.P.hook = this.P.flung = null; }
  /* a pause: nothing that was pressed before it counts */
  relax() { const n = this.P.hook; if (n) n.ask = 0; }
  take() {
    const { P, heal } = this; if (P.down > 0 || P.hook) return; heal.cancel(); heal.want = -1; heal.hand?.away(); if (P.swap > HANDS) P.weapon = P.other; P.swap = P.reload = 0; P.keep = -1; P.load = null;
    P.hook = { t: 0, bare: P.bare, ask: 0, deaf: false, line: null }; P.bare = true; P.quiet = 0; this.eng.emit('hookDraw');
  }
  /* back into the pocket, and the gun comes from the back, if it was not there before */
  away() {
    const { P } = this, n = P.hook; if (!n) return; if (n.line) this.off('away'); P.hook = null; P.bare = n.bare; if (n.bare) this.eng.emit('stow'); else { P.drawing = FEEL.unstow; P.keep = -1; this.eng.emit('unstow'); }
  }
  /* What it would hold on to now: { from, to, far, axis, sign, why: '' or why it does not hold }. It flies from the hand, not from the camera, to what the reticle is on */
  aim() {
    const { P, eng: { cam: c } } = this, s = Math.sin(P.yaw), k = Math.cos(P.yaw), f = c.f, body = { x: P.p.x, y: P.p.y + P.eye - P.dip + OVER, z: P.p.z }, out = { x: k * SIDE, y: 0, z: s * SIDE }, m = meet(body, out, .1), share = m ? Math.max(0, m.k - .02) : 1, from = { x: body.x + out.x * share, y: body.y, z: body.z + out.z * share };
    const deep = Math.max(c.far + SNAP.least, cast(c.x, c.y, c.z, f.x, f.y, f.z, FAR)), x = c.x + f.x * deep - from.x, y = c.y + f.y * deep - from.y, z = c.z + f.z * deep - from.z, l = Math.hypot(x, y, z) || 1, d = { x: x / l * STEP, y: y / l * STEP, z: z / l * STEP }, q = { ...from };
    for (let far = 0; far < FAR; far += STEP) {
      const hit = meet(q, d, SNAP.r); if (hit) { const at = far + hit.k * STEP, to = { x: q.x + d.x * hit.k, y: q.y + d.y * hit.k, z: q.z + d.z * hit.k }, b = hit.box; if (b?.ledge && hit.axis !== 'y' && to.y > b.y1 - EDGE && to.y < b.y1 - UNDER && !hits(to.x, to.z, b.y1 + .02, .6, SIDE).length && Math.abs(support(to.x - (hit.axis === 'x' ? hit.sign * BACK : 0), to.z - (hit.axis === 'z' ? hit.sign * BACK : 0), b.y1) - b.y1) < .01) to.y = b.y1 - UNDER; return { from, to, far: at, axis: hit.axis, sign: hit.sign, why: SLIPS.has(hit.box?.kind) ? 'slips' : at > SNAP.range ? 'far' : at < SNAP.least ? 'near' : '' }; }
      q.x += d.x; q.y += d.y; q.z += d.z;
    }
    return { from, to: q, far: FAR, axis: '', sign: 0, why: 'far' };
  }
  get ready() { return this.charge >= SNAP.cost - 1e-6; }

  step(h, pressed, { held }) {
    const { P, eng } = this; if (this.rest > 0) this.rest -= h; else this.charge = Math.min(1, this.charge + SNAP.fill * h); const n = P.hook; if (!n) return;
    if (P.down > 0) { P.hook = P.flung = null; P.bare = n.bare; return; } n.t += h; n.ask = Math.max(0, n.ask - h); if (!held.aim) n.deaf = false;
    if (pressed.includes('swap') || pressed.includes('melee')) { this.away(); return; } if (pressed.includes('reload')) { this.away(); P.buf.reload = FEEL.unstow + FEEL.buffer; return; }
    if (n.line) { if (pressed.includes('aim')) { n.deaf = true; this.off('let'); } else this.pass(h, n.line); return; }
    if (pressed.includes('fire') && !P.lock) n.ask = SNAP.ask; if (!n.ask || n.t < SNAP.draw || P.busy) return; n.ask = 0;
    if (!this.ready) { eng.emit('hookNo', { why: 'empty' }); return; } const a = this.aim(); if (a.why) { eng.emit('hookNo', { why: a.why }); return; }
    this.charge -= SNAP.cost; this.rest = SNAP.rest; this.fired++; n.line = { ...a, t: 0, fly: a.far / SNAP.fly, on: false, pulls: false, speed: 0, wall: false, way: null, best: Infinity, stuck: 0 }; eng.emit('hook', { at: a.from, to: a.to }); this.noise?.();
  }
  /* the rope is out */
  pass(h, L) {
    const { P, eng } = this; L.t += h; if (!L.on && L.t >= L.fly) { L.on = true; eng.emit('hookOn', { at: L.to, far: L.far }); }
    if (!L.pulls) { if (L.t < SNAP.wait || !L.on || P.busy) return; if (gap(P.p, L.to) > SNAP.range + SNAP.over) { this.off('far'); return; } this.start(L); return; }
    if (P.busy) { this.off('edge'); return; }   // the hands have an edge, or there was room to roll
    const l = gap(P.p, L.to); if (l < SNAP.near) { this.off('there'); return; } if (l < L.best - SNAP.gains) { L.best = l; L.stuck = 0; } else if ((L.stuck += h) > SNAP.stuck) this.off('stuck');
  }
  start(L) {
    const { P } = this, x = L.to.x - P.p.x, z = L.to.z - P.p.z, l = Math.hypot(x, z) || 1, d = pullOf(P.p, L.to); if (P.state === 'slide') P.settle(1, 0); P.want = P.goal = 0; P.spring = 0; P.grounded = false; P.leapt = true; P.airTime = 9; P.flung = null;
    L.pulls = true; L.way = { x: x / l, z: z / l }; L.speed = Math.max(0, P.v.x * d.x + P.v.y * d.y + P.v.z * d.z); this.eng.emit('hookPull');
  }
  off(why) {
    const { P } = this, n = P.hook, L = n.line; n.line = null; if (L.pulls && !P.move && P.state === 'run') P.flung = { ...L.way, left: SNAP.drives, wall: L.wall || L.axis !== 'y' && why === 'there' }; this.eng.emit('hookOff', { why });
  }
}
const gap = (p, to) => pullOf(p, to).l;
