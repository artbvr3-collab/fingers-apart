/* An enemy of the rooms. It sees the body of the player and never the camera, needs a moment to react
   after it has seen somebody, and aims like a human: worse at first, and worse at whoever moves. It has the
   health, the shield and the weapons of the player (combat.js), and is helpless while it reloads.
     camper: keeps to its hiding place and looks out of it
     runner: goes from one place to another
     pusher: comes to the player, at once when it hears a reload
     rat: only in the sites; hides and waits
   In the sites a crew (squad.js) hands out tasks, which go before the kind: { do: 'hold' a hiding place like a camper, 'go' somewhere,
   'press' like a pusher }. There a pusher goes to where it last saw or heard the player (`at`, `news` seconds ago); in the older
   rooms it always knows. `mute`: does not shoot now, `cover`: one burst at the place where the player was. */
import { clamp, ease, lerp, smooth, wrap } from './util.js';
import { clear, headroom, resolve, support } from './world.js';
import { veiled } from './smoke.js';
import { MAX } from './difficulty.js';
import { GUNS, HEALTH, SHIELD, STITCHER, BLAST } from './combat.js';
import { QUICK } from './player.js';

/* All numbers that decide how hard a fight is, from level 0 to level 10. Damage and health are not among them. */
export const foeTune = level => {
  const at = (a, b) => lerp(a, b, clamp(level / MAX, 0, 1));
  return {
    react: at(.55, .28), error: at(.066, .038),   // seconds; radians
    lead: at(.3, .85), rest: at(1.4, .8),        // how well it leads a runner; seconds between bursts
    burst: Math.round(at(4, 7)), speed: at(2, 3.7), turn: at(4.5, 9),
    flee: at(.45, .9),                           // how often it runs from a frag
    call: at(1.8, .6), flank: at(.6, 1),      // sites: seconds until the others of a team know; how often one goes round
    late: at(6, 3), help: at(.35, .85),          // seconds of a fight until a neighbour may come to help, and how often
    more: at(.2, .8), third: at(-.25, .4),     // chances of a second and a third enemy in a room
  };
};
export const RADIUS = .32, TALL = 1.7, SIGHT = 80 * Math.PI / 180, HEAR = { reload: 9, run: 5, clink: 5 }, BULLET = 38;
/* the head reaches this share of the height down from the top */
export const HEAD = .16;
const AIM = [.6, .75, 1 - HEAD / 2], CALM = 2;   // chest, shoulders, head: shares of the height; seconds without the player in sight before a half-empty magazine is changed
const DREAD = BLAST.far + .8;   // metres to a frag that nobody likes
const HID = 5, AGAIN = 1.5;     // seconds after which it looks for whoever vanished in smoke as it does without smoke; between two shots it fires at because it heard them
const STAY = [1.3, 2.6], HIDE = [.7, 1.5];

export class Foe {
  shape = { r: .3, from: .25, to: 1.55, mid: 1.1 };
  /* what figure() reads */
  state = 'run'; grounded = true; down = 0; running = false; spring = 0; dip = 0; lean = 0; side = 1; ads = 1; reload = 0; swap = 0; kick = 0; pitch = 0; time = 0; stride = 0;
  constructor(kind, spot, rand, watch, weapon = STITCHER) {
    Object.assign(this, { kind, spot, rand, watch, weapon, hp: HEALTH, shield: SHIELD, ammo: GUNS[weapon].mag }); this.up = kind === 'camper' && !spot.low && rand() < .5; const p = this.up ? spot.out : spot; this.p = { x: p.x, y: p.y || 0, z: p.z }; this.v = { x: 0, y: 0, z: 0 };
    this.low = spot.low && kind === 'camper' ? 1 : 0; this.yaw = this.body = this.to(watch); this.dead = this.flash = 0; this.see = this.alert = this.vis = false; this.tick = rand() / 30; this.eye = 0; this.lost = 9; this.wait = 0; this.burst = 0; this.cool = 0; this.timer = this.between(STAY); this.rush = 0; this.met = null; this.stuck = 0; this.sway = rand() < .5 ? -1 : 1; this.hid = this.blind = this.deaf = 0; this.guess = this.wild = false;
    this.news = Infinity; this.task = null; this.mute = this.cover = this.strike = false; if (kind === 'rat') this.low = spot.low ? 1 : 0;
  }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  get height() { return lerp(1.5, .95, this.low); }
  /* where the head is drawn: it comes forward when the body goes down */
  get skull() { const k = smooth(0, 1, this.low), f = .03 + .21 * k; return { x: this.p.x + Math.sin(this.body) * f, y: this.p.y + lerp(1.7, 1.22, k), z: this.p.z - Math.cos(this.body) * f, r: .15 }; }
  to(q) { return Math.atan2(q.x - this.p.x, this.p.z - q.z); }
  between([a, b]) { return a + this.rand() * (b - a); }
  hear(at, soon, shot) { this.alert = true; this.news = 0; if (!this.see || !this.at) this.at = { x: at.x, y: at.y, z: at.z }; if (soon) this.rush = 3; if (shot && this.blind && this.deaf <= 0) { this.guess = true; this.deaf = AGAIN; } }
  hit() { this.flash = 1; if (this.kind === 'camper' && this.up && this.rand() < .4) this.timer = Math.min(this.timer, .2); }

  /* w: { P the player, nav, spots, free(spot), token(foe), shoot(foe, at) } */
  step(h, k, w) {
    this.flash = Math.max(0, this.flash - h * 9); this.kick = ease(this.kick, 0, 16, h); this.time += h; this.cool = Math.max(0, this.cool - h);
    if (this.dead > 0) { this.dead -= h; this.down = 1; return; }
    const { P } = w, up = P.down <= 0, d = Math.hypot(P.p.x - this.p.x, P.p.y - this.p.y, P.p.z - this.p.z);
    if ((this.tick -= h) <= 0) { this.tick += 1 / 30; const was = this.see; this.see = up && this.look(P, w); if (this.see) { this.hid = 0; this.guess = this.wild = this.cover = false; } else if (this.blind) { if (was) this.guess = true; if (this.alert && this.at) this.hid = HID; } }   // it vanishes: one burst at where it was
    this.hid = Math.max(0, this.hid - h); this.deaf = Math.max(0, this.deaf - h);
    this.news = this.see ? 0 : this.news + h; if (this.see) { this.delay ??= k.react * (.8 + .5 * this.rand()); this.eye += h; this.lost = 0; this.alert = true; this.at = { x: P.p.x, y: P.p.y, z: P.p.z }; }
    else { this.lost += h; if (this.lost > .3 && this.eye) { this.eye = 0; this.delay = k.react * (.5 + .3 * this.rand()); } if (this.lost > 4) this.delay = undefined; }
    this.rush = Math.max(0, this.rush - h); this.dread(h, k, w); this.move(h, k, w, d);

    const lostIt = this.hid && !this.see && Math.hypot(this.at.x - this.p.x, this.at.z - this.p.z) < .6, task = this.task, watch = this.see ? this.to(P.p) : task?.done && task.why === 'search' ? this.yaw + Math.sin(this.time * 1.6) : task?.watch && this.speed < 1.2 ? this.to(task.watch) : lostIt ? this.yaw + Math.sin(this.time * 1.3) : this.alert && this.at && this.speed < 1.2 ? this.to(this.at) : this.speed > .5 ? Math.atan2(this.v.x, -this.v.z) : this.alert && this.at ? this.to(this.at) : this.to(this.watch), off = wrap(watch - this.yaw);
    this.yaw = wrap(this.yaw + clamp(off, -k.turn * h, k.turn * h)); this.body = this.yaw; this.pitch = this.see ? ease(this.pitch, Math.atan2(P.p.y + P.tall * .6 - this.p.y - this.height, d), 10, h) : ease(this.pitch, 0, 5, h);

    const gun = GUNS[this.weapon]; if (this.reload > 0 && (this.reload -= h) <= 0) { this.reload = 0; this.ammo = gun.mag; }
    if (!this.reload && !this.burst && (!this.ammo || this.lost > CALM && this.ammo <= gun.mag / 2)) { this.reload = gun.reload * (this.ammo ? QUICK : 1); w.reload?.(d); }
    this.wait -= h; if (this.burst > 0) { if (this.lost > .2 && !this.wild || !up || !this.ammo || this.refuge) this.burst = 0; else if (!this.cool) { this.cool = gun.every; this.ammo--; this.burst--; this.kick = 1; w.shoot(this, this.aim); } if (!this.burst) { this.wait = k.rest * (.7 + .6 * this.rand()); this.wild = false; } }
    else if (this.mute) this.cover = false;
    else if (this.see && this.eye > this.delay && Math.abs(off) < .2 && this.wait <= 0 && !this.reload && !this.cool && !this.refuge && w.token(this)) this.burst = gun.auto ? k.burst : 1;
    else if ((this.guess && this.hid || this.cover) && !this.see && this.at && Math.abs(off) < .2 && this.wait <= 0 && !this.reload && !this.cool && !this.refuge && w.token(this)) { this.guess = this.cover = false; this.wild = true; this.aim ??= 1.1; this.burst = gun.auto ? Math.ceil(k.burst / 2) : 1; }
  }
  /* the chest of the player, and the head only when nothing else is to be seen; a little more than the wall itself counts as cover */
  look(P, w = {}) {
    this.blind = 0; if (!this.alert && Math.abs(wrap(this.to(P.p) - this.yaw)) > SIGHT) return false; const from = { x: this.p.x, y: this.p.y + this.height, z: this.p.z };
    for (const y of AIM.map(k => k * P.tall)) if (clear(from, { x: P.p.x, y: P.p.y + y, z: P.p.z }, .08)) { if (veiled(w.clouds, from, { x: P.p.x, y: P.p.y + y, z: P.p.z })) { this.blind = 1; this.aim ??= y; continue; } this.aim = y; this.blind = 0; return true; } return false;
  }
  /* A frag: whoever sees it, or hears it land close by, may run from it after the usual moment, to the nearest hiding place it does not reach. */
  dread(h, k, w) {
    const n = w.frags?.find(n => n.id === this.fear?.id) || w.frags?.find(n => Math.hypot(n.x - this.p.x, n.y - this.p.y, n.z - this.p.z) < DREAD && (n.met !== undefined && Math.hypot(n.x - this.p.x, n.y - this.p.y, n.z - this.p.z) < HEAR.clink || Math.abs(wrap(this.to(n) - this.yaw)) < SIGHT && clear({ x: this.p.x, y: this.p.y + this.height, z: this.p.z }, n)));
    if (!n) { this.refuge = this.fear = null; return; } if (this.fear?.id !== n.id) this.fear = { id: n.id, t: k.react * (.8 + .5 * this.rand()), run: this.rand() < k.flee }; const f = this.fear; if (!f.run || (f.t -= h) > 0) return; f.t = .3;
    const at = { x: n.x, y: n.y + .15, z: n.z }, safe = s => Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) > BLAST.far || [.1, 1, 1.5].every(y => !clear(at, { x: s.x, y: s.y + y, z: s.z })); if (this.refuge && safe(this.refuge)) return;
    let best = null, score = Infinity; for (const q of this.spots || w.spots) for (const s of [q, q.out]) { if (Math.abs((s.y || 0) - this.p.y) > .6 || !safe(s)) continue; const away = Math.hypot(s.x - this.p.x, s.z - this.p.z), past = Math.hypot((s.x + this.p.x) / 2 - n.x, (s.z + this.p.z) / 2 - n.z), l = away + Math.max(0, 3 - past) * 2; if (l < score) { score = l; best = s; } }
    if (!best) { const x = this.p.x - n.x, z = this.p.z - n.z, l = Math.hypot(x, z) || 1; best = { x: this.p.x + x / l * 4, y: this.p.y, z: this.p.z + z / l * 4, wild: true }; } this.refuge = best;
  }
  move(h, k, w, d) {
    const { p, v, task } = this, { nav } = w, as = task ? { hold: 'camper', press: 'pusher', go: 'go' }[task.do] : this.kind; this.timer -= h; let goal = null, fast = k.speed, low = 0;
    if (this.refuge) { goal = this.refuge; fast *= 1.35; low = +(Math.hypot(goal.x - p.x, goal.z - p.z) < .5); } else if (as === 'go') {
      goal = task.at; fast *= task.slow ? .6 : 1.1; if (Math.hypot(goal.x - p.x, goal.z - p.z) < .35 && Math.abs((goal.y || 0) - p.y) < .6) task.done = true;
    } else if (as === 'rat') { goal = this.strike ? this.spot.out : this.spot; low = this.spot.low && !this.strike && Math.hypot(goal.x - p.x, goal.z - p.z) < .8 ? 1 : 0;
    } else if (as === 'camper') {
      if (this.reload && this.up) { this.up = false; this.timer = this.reload; }   // changes the magazine out of sight
      if (this.timer <= 0 && !this.burst && (this.alert || this.spot.low)) { this.up = !this.up; this.timer = this.between(this.up ? STAY : HIDE); }
      goal = this.up ? this.spot.out : this.spot; low = this.spot.low && !this.up ? 1 : 0;
    } else if (as === 'runner') {
      if (this.timer <= 0 && !this.burst) { const free = (this.spots || w.spots).filter(s => s !== this.spot && w.free(s)); if (free.length) this.spot = free[Math.floor(this.rand() * free.length)]; this.timer = 9; this.there = false; }
      goal = this.spot.out; if (!this.alert) fast *= .7; if (!this.there && Math.hypot(goal.x - p.x, goal.z - p.z) < .3) { this.there = true; this.timer = this.between([.9, 2.2]); }
    } else {
      if (!this.alert || !this.at) goal = this.spot; else if (d > 2.8 || !this.see) goal = this.hid || w.crew ? this.at : w.P.p; else { goal = { y: p.y, x: p.x + (p.z - w.P.p.z) / d * this.sway, z: p.z - (p.x - w.P.p.x) / d * this.sway }; if (this.timer <= 0) { this.sway = -this.sway; this.timer = .6 + this.rand(); } }   // near enough: steps from side to side
      if (this.rush) fast *= 1.35; else if (this.see || this.reload) fast *= .75;
    }
    let tx = 0, tz = 0; const other = Math.abs((goal.y || 0) - p.y) > .6, left = Math.hypot(goal.x - p.x, goal.z - p.z) + (other ? 2 : 0);   // `other`: another floor, the way there is never straight
    if (left > .12) {
      let q = goal; const far = task?.way && left > 1.6; if (left > .9 && (far || other || !(nav.direct ? nav.direct(p, goal) : clear({ x: p.x, y: .5, z: p.z }, { x: goal.x, y: .5, z: goal.z }, RADIUS + .02)))) {
        if (far) this.way = null; else { this.path = (this.path || 0) - h; if (!this.way || this.path <= 0 || this.goal !== goal) { this.goal = goal; this.path = .35; this.way = nav.field(goal.x, goal.z, goal.y); } } q = nav.ahead(far ? task.way : this.way, p.x, p.z, p.y) || goal; }
      const x = q.x - p.x, z = q.z - p.z, l = Math.hypot(x, z) || 1, s = Math.min(fast, left * 7); tx = x / l * s; tz = z / l * s;
    }
    const a = Math.min(1, 16 * h / (Math.hypot(tx - v.x, tz - v.z) || 1)); v.x += (tx - v.x) * a; v.z += (tz - v.z) * a;
    const x = p.x, z = p.z; p.x += v.x * h; p.z += v.z * h; resolve(p, v, RADIUS, lerp(TALL, 1.1, this.low)); this.stand(h); this.stride += this.speed * h; this.moved = Math.hypot(p.x - x, p.z - z) / h;
    this.stuck = left > .4 && this.moved < .3 ? this.stuck + h : 0; if (this.stuck > 1) { this.stuck = 0; this.timer = 0; this.sway = -this.sway; }
    /* something low above or just ahead: go down, and stay down until it is behind */
    if (headroom(p.x, p.z, p.y, RADIUS + .05) < TALL || (this.speed > .1 || this.stuck) && headroom(p.x + (tx || v.x) * .25, p.z + (tz || v.z) * .25, p.y, RADIUS + .1) < TALL) low = 1;
    this.low = low ? Math.min(1, this.low + h / .26) : Math.max(0, this.low - h / .32); this.shape.to = lerp(1.55, 1, this.low); this.shape.mid = lerp(1.1, .7, this.low);
  }
  /* feet on the ground, up and down stairs, and down from a ledge */
  stand(h) {
    const { p, v } = this, ground = support(p.x, p.z, p.y, RADIUS * .5);
    if (this.grounded && p.y - ground <= .32) p.y = ground; else { this.grounded = false; v.y -= 27 * h; p.y += v.y * h; if (p.y <= ground) { p.y = ground; v.y = 0; this.grounded = true; } }
  }
}
