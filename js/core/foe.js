/* An enemy of the rooms. It sees the body of the player and never the camera, needs a moment to react
   after it has seen somebody, and aims like a human: worse at first, and worse at whoever moves. It has the
   health, the shield and the weapons of the player (combat.js), and is helpless while it reloads.
     camper: keeps to its hiding place and looks out of it
     runner: goes from one place to another
     pusher: comes to the player, at once when it hears a reload
     rat: only in the sites; hides and waits
   In the sites a crew (squad.js) hands out tasks, which go before the kind: { do: 'hold' a hiding place like a camper, 'go' somewhere,
   'press' like a pusher }. There a pusher goes to where it last saw or heard the player (`at`, `news` seconds ago); in the older
   rooms it always knows. `mute`: does not shoot now, `cover`: one burst at the place where the player was.
   Under fire it has an `answer`, which goes before everything but the fear of a frag: into cover, from side to side while it shoots,
   down on its knees, or it stands its ground, which it does only as long as it shoots. */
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
    first: at(1.6, 1.1),                         // how much worse it aims in the first 1.2 seconds of seeing somebody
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
/* what it does when it is shot at: how often, by kind; `come`: just goes on towards the player */
const ANSWERS = { camper: { cover: 4, dodge: 3, crouch: 2, stand: 1 }, runner: { cover: 3, dodge: 4, crouch: 1, stand: .5 }, pusher: { cover: 2, dodge: 2.5, crouch: .5, stand: .5, come: 3 }, rat: { cover: 4, dodge: 3, crouch: 1.5, stand: .5 } };
const STING = 1, BARE = 4, SPOOK = { near: .8, often: .15 };   // seconds a hit is felt; seconds after it in which nobody hides or holds fire; a miss: metres beside the body, how often it counts like a hit
const SHELTER = 10, SHY = 3, WEAK = 60, SIDE = 1.1, REFUSED = .6;   // metres to a hiding place, at least so many from the player; health and shield below which cover is dearer; metres of a step aside; seconds it waits for its turn to shoot

export class Foe {
  shape = { r: .3, from: .25, to: 1.55, mid: 1.1 };
  /* what figure() reads */
  state = 'run'; grounded = true; down = 0; running = false; spring = 0; dip = 0; lean = 0; side = 1; ads = 1; reload = 0; swap = 0; kick = 0; pitch = 0; time = 0; stride = 0;
  constructor(kind, spot, rand, watch, weapon = STITCHER) {
    Object.assign(this, { kind, spot, rand, watch, weapon, hp: HEALTH, shield: SHIELD, ammo: GUNS[weapon].mag }); this.up = kind === 'camper' && !spot.low && rand() < .5; const p = this.up ? spot.out : spot; this.p = { x: p.x, y: p.y || 0, z: p.z }; this.v = { x: 0, y: 0, z: 0 };
    this.low = spot.low && kind === 'camper' ? 1 : 0; this.yaw = this.body = this.to(watch); this.dead = this.flash = 0; this.see = this.alert = this.vis = false; this.tick = rand() / 30; this.eye = 0; this.lost = 9; this.wait = 0; this.burst = 0; this.cool = 0; this.timer = this.between(STAY); this.rush = 0; this.met = null; this.stuck = 0; this.sway = rand() < .5 ? -1 : 1; this.hid = this.blind = this.deaf = 0; this.guess = this.wild = false;
    this.news = Infinity; this.task = null; this.mute = this.cover = this.strike = false; this.answer = null; this.sting = this.exposed = this.refused = this.retry = 0; this.near = this.stir = false; this.held = this.pass = this.daze = 0; this.bold = rand(); if (kind === 'rat') this.low = spot.low ? 1 : 0;
  }
  get role() { return this.task ? { hold: 'camper', press: 'pusher', go: 'go' }[this.task.do] : this.kind; }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  get height() { return lerp(1.5, .95, this.low); }
  /* where the head is drawn: it comes forward when the body goes down */
  get skull() { const k = smooth(0, 1, this.low), f = .03 + .21 * k; return { x: this.p.x + Math.sin(this.body) * f, y: this.p.y + lerp(1.7, 1.22, k), z: this.p.z - Math.cos(this.body) * f, r: .15 }; }
  to(q) { return Math.atan2(q.x - this.p.x, this.p.z - q.z); }
  between([a, b]) { return a + this.rand() * (b - a); }
  hear(at, soon, shot) { this.alert = true; this.news = 0; if (!this.see || !this.at) this.at = { x: at.x, y: at.y, z: at.z }; if (soon) this.rush = 3; if (shot) this.near = true; if (shot && this.blind && this.deaf <= 0) { this.guess = true; this.deaf = AGAIN; } }
  /* the shock of the baton: thrown back a little, and for a moment it can do nothing. Who hit it is known */
  stun(dir, { daze, push }, at) { this.daze = daze; this.burst = 0; this.reload = 0; this.answer = null; this.v.x = dir.x * push; this.v.z = dir.z * push; this.hit(); this.hear(at); }
  hit() { this.flash = 1; this.sting = STING; this.exposed = BARE; }

  /* w: { P the player, nav, spots, free(spot), token(foe), shoot(foe, at) } */
  step(h, k, w) {
    this.flash = Math.max(0, this.flash - h * 9); this.kick = ease(this.kick, 0, 16, h); this.time += h; this.cool = Math.max(0, this.cool - h);
    if (this.dead > 0) { this.dead -= h; this.down = 1; return; }
    if (this.daze > 0) { this.daze = Math.max(0, this.daze - h); const { p, v } = this, k = Math.exp(-6 * h); v.x *= k; v.z *= k; p.x += v.x * h; p.z += v.z * h; resolve(p, v, RADIUS, lerp(TALL, 1.1, this.low)); this.stand(h); return; }
    const { P } = w, up = P.down <= 0, d = Math.hypot(P.p.x - this.p.x, P.p.y - this.p.y, P.p.z - this.p.z);
    if ((this.tick -= h) <= 0) { this.tick += 1 / 30; const was = this.see; this.see = up && this.look(P, w); if (this.see) { this.hid = 0; this.guess = this.wild = this.cover = false; } else if (this.blind) { if (was) this.guess = true; if (this.alert && this.at) this.hid = HID; } }   // it vanishes: one burst at where it was
    this.hid = Math.max(0, this.hid - h); this.deaf = Math.max(0, this.deaf - h);
    this.news = this.see ? 0 : this.news + h; if (this.see) { this.delay ??= k.react * (.8 + .5 * this.rand()); this.eye += h; this.lost = 0; this.alert = true; this.at = { x: P.p.x, y: P.p.y, z: P.p.z }; }
    else { this.lost += h; if (this.lost > .3 && this.eye) { this.eye = 0; this.delay = k.react * (.5 + .3 * this.rand()); } if (this.lost > 4) this.delay = undefined; }
    this.rush = Math.max(0, this.rush - h); this.dread(h, k, w); this.react(h, k, w); this.move(h, k, w, d);

    const lostIt = this.hid && !this.see && Math.hypot(this.at.x - this.p.x, this.at.z - this.p.z) < .6, task = this.task, watch = this.see ? this.to(P.p) : task?.done && task.why === 'search' ? this.yaw + Math.sin(this.time * 1.6) : task?.watch && this.speed < 1.2 ? this.to(task.watch) : lostIt ? this.yaw + Math.sin(this.time * 1.3) : this.alert && this.at && this.speed < 1.2 ? this.to(this.at) : this.speed > .5 ? Math.atan2(this.v.x, -this.v.z) : this.alert && this.at ? this.to(this.at) : this.to(this.watch), off = wrap(watch - this.yaw);
    this.yaw = wrap(this.yaw + clamp(off, -k.turn * h, k.turn * h)); this.body = this.yaw; this.pitch = this.see ? ease(this.pitch, Math.atan2(P.p.y + P.tall * .6 - this.p.y - this.height, d), 10, h) : ease(this.pitch, 0, 5, h);

    const gun = GUNS[this.weapon]; if (this.reload > 0 && (this.reload -= h) <= 0) { this.reload = 0; this.ammo = gun.mag; }
    if (!this.reload && !this.burst && (!this.ammo || this.lost > CALM && this.ammo <= gun.mag / 2)) { this.reload = gun.reload * (this.ammo ? QUICK : 1); w.reload?.(d, this); }
    this.wait -= h; if (this.burst > 0) { if (this.lost > .2 && !this.wild || !up || !this.ammo || this.refuge) this.burst = 0; else if (!this.cool) { this.cool = gun.every; this.ammo--; this.burst--; this.kick = 1; w.shoot(this, this.aim); } if (!this.burst) { this.wait = k.rest * (.7 + .6 * this.rand()); this.stir = !this.wild; this.wild = false; } }
    else if (this.mute) this.cover = false;
    else if (this.see && this.eye > this.delay && Math.abs(off) < .2 && this.wait <= 0 && !this.reload && !this.cool && !this.refuge) { if (w.token(this)) { this.burst = gun.auto ? k.burst : 1; this.refused = 0; } else if ((this.refused += h) > REFUSED) { this.refused = 0; this.stir = true; } }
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
  /* Being shot at, a reload in view of the player and a pause between two bursts: nobody just stands there. */
  react(h, k, w) {
    const { P } = w, as = this.role; this.exposed = Math.max(0, this.exposed - h); this.sting = Math.max(0, this.sting - h); this.retry -= h;
    if (this.near) { this.near = false; const x = this.p.x - P.p.x, z = this.p.z - P.p.z, a = Math.atan2(x, -z) - P.yaw; if (!this.sting && this.vis && Math.cos(a) > 0 && Math.abs(Math.sin(a)) * Math.hypot(x, z) < SPOOK.near && this.rand() < SPOOK.often) { this.sting = STING; this.exposed = BARE; } }
    if (this.task?.late > 0) this.task.late = this.sting ? 0 : this.task.late - h;
    if (this.refuge || as === 'go') { this.answer = null; this.sting = 0; this.stir = false; this.due = undefined; return; }   // on its way already
    const a = this.answer; if (a) {
      a.t -= h; a.age += h; if (a.do === 'cover') { if (Math.hypot(a.at.x - this.p.x, a.at.z - this.p.z) < .35) { if (!this.reload) a.rest -= h; a.seen = this.see ? a.seen + h : 0; if (a.rest <= 0) a.t = 0; else if (a.seen > .4) { a.t = 0; this.sting = STING; this.again = true; } } }
      else if (a.do === 'dodge') { if (this.lost > .5) a.t = 0; else if ((a.flip -= h) <= 0 || a.age > .3 && this.moved < .3) { a.age = 0; a.flip = this.between([.45, 1.1]); if (this.room(w, -a.side)) a.side = -a.side; else if (!this.room(w, a.side)) a.t = 0; } else if ((a.look -= h) <= 0) { a.look = .1; if (!this.room(w, a.side)) a.flip = 0; } }
      else { if (this.burst) a.shot = true; if (a.shot && !this.burst || this.reload || this.lost > .5 || this.refused > REFUSED / 2) { a.t = 0; if (this.exposed > BARE - STING * 1.5) this.sting = STING; } }
      if (a.t > 0) { this.stir = false; return; } this.answer = null; if (a.do === 'cover') this.timer = as === 'runner' ? 9 : 0;
    }
    if (this.sting) { this.due ??= k.react * (.4 + .6 * this.rand()); if ((this.due -= h) <= 0) { this.due = undefined; this.sting = 0; this.choose(w, as); } return; } this.due = undefined;
    if (this.reload && this.see && this.retry <= 0) { this.retry = .3; if (!this.shelter(w)) this.dodge(w); }
    else if (this.stir && this.see && as !== 'pusher') { if (as === 'camper' && this.up && this.rand() < .35) this.timer = Math.min(this.timer, .1); else this.dodge(w, Math.max(.5, Math.min(1.6, this.wait))); } this.stir = false;
  }
  choose(w, as) {
    const can = this.see && !this.reload && this.ammo && this.wait < .5 && w.token(this), odds = { come: 0, ...ANSWERS[this.kind] }, again = this.again || this.last === 'cover' && this.rand() < .5; this.again = false; if (as !== 'pusher') odds.come = 0; if (!can) odds.stand = odds.crouch = 0; if (!this.see) odds.dodge = 0;
    odds.cover *= (1.5 - this.bold) * (this.hp + this.shield < WEAK ? 2.5 : 1); odds.stand *= .5 + this.bold; odds.dodge *= .5 + this.bold; if (this.last) odds[this.last] *= .5;   // not the same again and again
    if (as === 'rat') this.strike = true;   // found: no more hiding here
    for (;;) {
      let r = this.rand() * Object.values(odds).reduce((a, b) => a + b, 0), what = null; for (const [n, o] of Object.entries(odds)) if (o > 0) { what = n; if ((r -= o) < 0) break; } if (!what) return;
      if (what === 'cover' ? this.shelter(w, again || as === 'rat') : what === 'dodge' ? this.dodge(w) : true) { this.last = what; if (what === 'come') this.rush = 1.5; else if (what === 'crouch' || what === 'stand') { this.answer = { do: what, t: this.between([1, 2]), age: 0 }; this.wait = Math.min(this.wait, .15); } return; } odds[what] = 0;
    }
  }
  /* is there room for a step to this side, seen from the player? */
  aside(w, side) { const { p } = this, x = w.P.p.x - p.x, z = w.P.p.z - p.z, l = Math.hypot(x, z) || 1; return { x: p.x - z / l * side * SIDE, y: p.y, z: p.z + x / l * side * SIDE }; }
  room(w, side) { const { p } = this, q = this.aside(w, side); return w.nav.direct ? w.nav.direct(p, q) : clear({ x: p.x, y: .5, z: p.z }, { x: q.x, y: .5, z: q.z }, RADIUS + .02); }
  dodge(w, t = this.between([1.2, 2.4])) { let side = this.rand() < .5 ? -1 : 1; if (!this.room(w, side) && !this.room(w, side = -side)) return false; this.answer = { do: 'dodge', side, t, flip: this.between([.45, 1.1]), look: .1, age: 0 }; return true; }
  /* to the nearest hiding place the player cannot see into; other: not the one it has now */
  shelter(w, other = false) {
    if (!this.at) return false; const { p, at } = this, eye = { x: at.x, y: (at.y || 0) + 1.5, z: at.z }, far = s => Math.hypot(s.x - at.x, s.z - at.z), now = far(p); let best = null, score = Infinity;
    for (const s of this.spots || w.spots) {
      if (Math.abs((s.y || 0) - p.y) > .6 || (s === this.spot ? other : !w.free(s))) continue; const l = Math.hypot(s.x - p.x, s.z - p.z), d = far(s); if (l > SHELTER || d < SHY) continue; const n = l + Math.max(0, now - d) * .8 + (l > 1 && w.nav.direct && !w.nav.direct(p, s) ? 2 : 0);
      if (n < score && [.4, s.low ? .9 : 1.4].every(y => !clear(eye, { x: s.x, y: (s.y || 0) + y, z: s.z }))) { score = n; best = s; }
    }
    if (!best) return false; this.spot = best; if (this.task?.spot) this.task.spot = best; this.up = this.there = false; this.answer = { do: 'cover', at: best, t: 6, rest: this.between(HIDE), seen: 0, age: 0 }; return true;
  }
  move(h, k, w, d) {
    const { p, v, task, answer } = this, { nav } = w, as = this.role; this.timer -= h; let goal = null, fast = k.speed, low = 0;
    if (this.refuge) { goal = this.refuge; fast *= 1.35; low = +(Math.hypot(goal.x - p.x, goal.z - p.z) < .5); }
    else if (answer) { if (answer.do === 'cover') { goal = answer.at; fast *= 1.3; low = goal.low && Math.hypot(goal.x - p.x, goal.z - p.z) < .8 ? 1 : 0; } else if (answer.do === 'dodge') { goal = this.aside(w, answer.side); fast *= .85; } else { goal = p; low = +(answer.do === 'crouch'); } }
    else if (task?.late > 0) { goal = p; low = this.low > .5 ? 1 : 0; }   // has just heard it
    else if (as === 'go') {
      goal = task.at; fast *= task.slow ? .6 : 1.1; if (Math.hypot(goal.x - p.x, goal.z - p.z) < .35 && Math.abs((goal.y || 0) - p.y) < .6) task.done = true;
    } else if (as === 'rat') { goal = this.strike ? this.spot.out : this.spot; low = this.spot.low && !this.strike && Math.hypot(goal.x - p.x, goal.z - p.z) < .8 ? 1 : 0;
    } else if (as === 'camper') {
      if (this.reload && this.up) { this.up = false; this.timer = this.reload; }   // changes the magazine out of sight
      if (this.timer <= 0 && !this.burst && (this.alert || this.spot.low)) { this.up = !this.up; this.timer = this.between(this.up ? STAY : HIDE); }
      goal = this.up ? this.spot.out : this.spot; low = this.spot.low && !this.up ? 1 : 0;
    } else if (as === 'runner') {
      if (this.timer <= 0 && !this.burst) { const free = (this.spots || w.spots).filter(s => s !== this.spot && w.free(s)), good = this.alert && this.at ? free.filter(s => { const l = Math.hypot(s.out.x - this.at.x, s.out.z - this.at.z); return l > SHY && l < 14 && clear({ x: s.out.x, y: (s.out.y || 0) + 1.5, z: s.out.z }, { x: this.at.x, y: (this.at.y || 0) + 1.15, z: this.at.z }); }) : []; if (good.length) this.spot = good[Math.floor(this.rand() * good.length)]; else if (free.length) this.spot = free[Math.floor(this.rand() * free.length)]; this.timer = 9; this.there = false; }
      goal = this.spot.out; if (!this.alert) fast *= .7; if (!this.there && Math.hypot(goal.x - p.x, goal.z - p.z) < .3) { this.there = true; this.timer = this.between([.9, 2.2]); }
    } else {
      if (!this.alert || !this.at) goal = this.spot; else if (d > 2.8 || !this.see) goal = this.hid || w.crew ? this.at : w.P.p; else { goal = { y: p.y, x: p.x + (p.z - w.P.p.z) / d * this.sway, z: p.z - (p.x - w.P.p.x) / d * this.sway }; if (this.timer <= 0) { this.sway = -this.sway; this.timer = .6 + this.rand(); } }   // near enough: steps from side to side
      if (this.rush) fast *= 1.35; else if (this.see || this.reload) fast *= .75;
    }
    let tx = 0, tz = 0; const other = Math.abs((goal.y || 0) - p.y) > .6, left = Math.hypot(goal.x - p.x, goal.z - p.z) + (other ? 2 : 0); this.left = left;   // `other`: another floor, the way there is never straight
    if (left > .12) {
      let q = goal; const far = task?.way && left > 1.6; if (left > .9 && (far || other || !(nav.direct ? nav.direct(p, goal) : clear({ x: p.x, y: .5, z: p.z }, { x: goal.x, y: .5, z: goal.z }, RADIUS + .02)))) {
        const step = far && nav.ahead(task.way, p.x, p.z, p.y); if (step) { this.way = null; q = step; } else { this.path = (this.path || 0) - h; if (!this.way || this.path <= 0 || this.goal !== goal) { this.goal = goal; this.path = .35; this.way = nav.field(goal.x, goal.z, goal.y); } q = nav.ahead(this.way, p.x, p.z, p.y) || goal; } }   // a planned way is a narrow strip: whoever has left it takes the usual one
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
