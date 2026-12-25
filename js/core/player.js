/* The runner: movement, weapon and the timers of both. All feel numbers are in FEEL.
   step() is always called with the same small step, so nothing here depends on the frame rate.
   Rule of the feel: the look and the trigger answer at once, the body has weight. A stance change,
   once begun, is finished before the next one starts; a press made meanwhile waits for its turn. */
import { ease, lerp, smooth, wrap, clamp } from './util.js';
import { slope, support, resolve, hits, floor, headroom, stairAt, RISE } from './world.js';
import { BATON } from './melee.js';
import { SNAP, pullOf } from './rope.js';
import { ahead as overIt, onto, caught, inOf, bodyOf, wayOf, PALM } from './vault.js';

/* Speeds, slide, roll and camera follow the owner's recording of ARC Raiders (notes/arc-raiders.md), in metres of a person 1.8 tall */
export const FEEL = {
  radius: .35, tall: 1.8, low: .9, squat: 1.1,
  jog: 2.85, sprint: 5.3, aiming: 2.1, crouch: 1.65, healing: 1.6,   // every direction of a jog is as fast
  accel: 42, brake: 40, air: 10,              // m/s²: a jog is reached in 0.07 s, a full turn-round takes 0.14 s
  sprintIn: .45, sprintOut: .14,              // from a jog to a full sprint and back
  stairs: 3.5, stairsIn: .22, stairsAhead: .14,   // a sprint on stairs, three steps at a time; seconds until it is that slow or fast again, and how long before a stair or its end that begins; ours (owner: slower there, so that the feet meet the steps)
  bare: 1.12,                                 // times as fast in a jog and a sprint with the gun on the back; ours
  stow: .42, unstow: .38,                     // seconds the swap button is held until the gun goes on the back; from there until it can shoot
  crouchIn: .26, crouchOut: .32,              // going down and standing up
  windup: .075, windupLow: .2,                // knees bend before a jump; longer from a crouch
  landing: .16, landingSlow: .72,             // after a jump: no new jump or roll, and slower legs
  jump: 1.15, gravity: 21, fall: 27,          // metres up; heavier on the way down
  slideFrom: 4.2, slide: 5.8, slideIn: .1, slideMin: 2.5, slideDrag: 2.8, slideTime: 1.1, slideSteer: 1.6,
  /* a roll: seconds and metres, by the speed before it; sideways and backwards a share of that. Out of a jog and a sprint measured, the others estimates */
  double: .3,                                 // a second press of crouch within this rolls
  roll: .7, rollLong: .8,                     // from standing or a jog; out of a sprint
  rollStand: 2.6, rollJog: 2.9, rollSprint: 4.2, rollSide: .9, rollBack: .8,
  rollIn: .06, rollEnd: .88,                  // until it is at full speed; the speed it ends with, as a share of the run after it
  rollPause: .35,                             // before the next one, or rolling would beat running
  dodgeFrom: .04, dodgeTo: .34,
  /* over something low, a hand on top (vault.js). Metres: how high it may be over the feet; from how far away, standing and more for every m/s;
     how deep it may be; the feet pass so much below its top; room over the top; the body meanwhile; how much farther a quick one may land.
     The way may meet its face at `vaultTurn`, the cosine of the angle, or straighter */
  vaultFrom: .5, vaultTo: 1.3, vaultReach: .25, vaultRun: .12, vaultTurn: .7, vaultDeep: 1.45, vaultLow: .6, vaultRoom: 1.2, vaultTall: 1.25, vaultFar: 1.3,
  vaultPace: 2.7, vaultLeast: .84, vaultMost: 1.1, vaultFly: .47,   // m/s over it at least; seconds at least and at most: a barrier takes .8 in ARC Raiders (notes/arc-raiders.md); the seconds of her speed that a quick one may land ahead
  /* only out of a sprint: slower than `vaultFast` she gets up onto it, if it can be stood on. A way up: metres high at most, from how far away, how straight
     (as vaultTurn), room over the top; seconds, and more for every metre, as in ARC Raiders; more for a pull out of the air; the share of the hips' way down that the camera takes */
  vaultFast: 3.4, climbTo: 2.5, climbReach: .45, climbTurn: .766, climbRoom: 1.85, climbTime: .42, climbMore: .55, climbCaught: .45, eyeClimb: .9,
  /* in the air her hands take what comes within reach, if Jump took her there or is held (vault.js, caught()). Metres: from the feet up to the hands at most, vaultFrom at least;
     from how far away, and more for every m/s; m/s²: how quickly the arms take a fall; seconds until she takes the same edge again after letting go; the stick is pulled back so far */
  catchTo: 2, catchReach: .2, catchRun: .06, catchDrag: 40, catchAgain: .4, pullBack: .5,
  /* what she will catch in the air is seen so many seconds ahead: her arms go up to it, the gun to the back, the camera out. wide: metres the camera goes back for a climb and a catch,
     for something low this share of it; how quickly out and in again, 1/s, and the seconds it stays */
  soon: [.06, .13, .2, .28, .36], look: 1 / 40, keeps: .12, wide: .85, wideLow: .5, wideOut: 7, wideIn: 3.2, wideStay: .2,
  railFloor: .24,                             // the floor a rail stands on is no more metres over her feet, or she takes no hold there: up a ledge only where there is no rail (owner). With more the pull-up at a rail and over it (`over` in vault.js) is back
  railDown: 1.3,                              // over a rail only by looking at it: the floor behind is no more metres down. Pushed over it she goes, however deep
  letGo: .1,                                  // the stick is let go; between this and `push` it is on its way
  edge: .5,                                   // up on top, the push that brought her there ends so many metres before a drop
  push: .2,                                   // the stick is meant, not drifting: the dead zone may be 0
  buffer: .2, coyote: .1, slideBuffer: .35,
  aimIn: .38,                                 // the camera goes to the shoulder and back, gently at both ends
  eye: 1.575, eyeLow: 1.12, eyeSlide: .85, eyeRoll: 1.25,   // height the camera turns around: standing, crouched (low cover, 1.2, still hides), sliding, rolling
  shoulder: .24,                              // the camera crosses to the other shoulder
  quiet: 2.5, quietRun: .5,                   // seconds without aiming or firing until the pistol hangs in one hand; in a sprint. Only the picture: the first shot is as quick as ever
  raise: .16,                                 // the weapon comes up after a sprint or a roll
};
export const WEAPONS = [
  { name: 'Rifle', mag: 30, every: .11, auto: true, damage: 9, reload: 1.25, kick: .0062, side: .0035 },
  { name: 'Pistol', mag: 8, every: .2, auto: false, damage: 24, reload: 1.3, kick: .063, side: .018, jolt: true },
];
export const QUICK = .65;                      // a reload with rounds left takes this share of one from empty
/* The cone a bullet leaves in, radians from its middle to its edge. Weapons without `hip` are exact. From the hip it is
   wider, more so on the move, in the air and in a long burst, narrower crouched; the zoom closes it.
   HIP: standing still. `smg` is the gun of the balls and what the Stitcher had until the owner asked for a wider one (2026-12-24, T-547);
   the guns of the rooms have theirs in combat.js. The pistol is an estimate, for both. Crouched every cone is narrower, aimed or not. */
export const HIP = { smg: .024, pistol: .024 };
export const LOOSE = { move: .4, air: .5, heat: .5, most: 1.58, crouch: .8, zoomed: 3, closed: .92, cool: 3.2 };   // shares of the hip cone, all together never more than `most` times it; times the aimed cone in a long burst; `ads` at which it is closed; heat lost per second
export const spreadOf = P => { const w = P.arms[P.weapon]; if (!w.hip) return 0; const low = lerp(1, LOOSE.crouch, clamp(P.low, 0, 1)), hip = w.hip * low * Math.min(LOOSE.most, 1 + LOOSE.move * Math.min(1.4, P.speed / FEEL.jog) + (P.grounded ? 0 : LOOSE.air) + LOOSE.heat * P.heat); return lerp(hip, w.aimed * low * (1 + LOOSE.zoomed * P.heat), smooth(0, LOOSE.closed, P.ads)); };
/* The reload as the reticle shows it: `part` 0…1 is full in the very step in which a shot is possible again, then `since` counts
   the seconds of the sign that says so. Null as soon as something breaks the reload off (a swap, an item, a new start). */
export const READY = .3;
export const loadOf = P => P.load && !P.swap && !P.healing && !P.nade && (P.load.full || P.reload) ? P.load : null;
export const SWAP = .55, HANDS = .3;          // the old weapon goes down, at HANDS seconds left the new one comes up

export class Player {
  constructor(x = 0, z = 14) {
    this.p = { x, y: floor(x, z), z }; this.v = { x: 0, y: 0, z: 0 };
    this.yaw = 0; this.pitch = 0; this.body = 0; this.punch = { x: 0, y: 0 }; this.climb = this.lift = 0;        // recoil: added to the aim, returns by itself
    this.grounded = true; this.state = 'run'; this.time = 0;       // time spent in the state
    this.want = 0; this.goal = 0; this.low = 0;                    // crouch: asked for, being done now, how far it is (0 stands, 1 is down)
    this.sprint = false; this.rush = this.onStairs = 0; this.zoom = 0; this.ads = 0; this.eye = FEEL.eye; this.dip = 0; this.stride = 0; this.lean = 0;
    this.shoulder = 1; this.side = 1; this.spring = 0; this.heavy = 0; this.unready = 0;
    this.arms = WEAPONS; this.slots = [0, 1]; this.strict = false;                     // strict: nothing reloads by itself, and a full magazine is left alone
    this.quiet = 0;                                               // seconds since the gun was last needed: the picture lowers it then (figure.js)
    this.dry = this.reloads = this.quicks = 0; this.heat = 0; this.mend = 15;   // mend: health that comes back by itself, per second
    this.healing = null; this.lock = false;                       // an item being used; the wheel of items is open, so no shooting
    this.nade = null; this.toss = null;                           // a grenade in the hand; the arm that has just thrown one (nades.js)
    this.hook = null; this.flung = null;                          // the snap hook in the hand (hook.js); in the air after its rope has let go: { x, z: the way it pulled, left: seconds she still gets over an edge there, wall: one is before her }
    this.bare = false; this.keep = -1; this.drawing = 0;          // the gun is on the back; seconds the swap button has been held since a swap began, −1: let go; until the gun can shoot again
    this.melee = null;                                            // a blow with the baton: { t, n: which one in a row, e: the hand, leap }, see melee.js
    this.weapon = 0; this.ammo = WEAPONS.map(w => w.mag); this.reload = 0; this.swap = 0; this.cool = 0; this.kick = 0; this.shots = 0; this.load = null;
    this.pouch = null; this.fill = this.special = this.sort = 0;     // where the rounds come from (pack.js), null: they never run out; how many are in after this reload, the special load it brings; what kind the last shot was
    this.buf = { jump: 0, roll: 0, slide: 0, fire: 0, swap: 0, reload: 0, melee: 0 }; this.tap = { left: 0, speed: 0, sprint: false }; this.heard = []; this.from = this.rest = 0; this.flow = false;   // the last press of crouch; the speed before a double press; what was pressed, a double press as a roll; the pause after a roll; running on out of one
    this.move = null; this.stay = null; this.leapt = false; this.loose = null;                                             // the way over something low (vault.js); `back`: a gate has closed where it ends; leapt: Jump brought her into the air; loose: the edge she has let go, { hand, dir, left: seconds }
    this.soon = null; this.looked = this.kept = 0; this.wide = this.widens = this.widening = 0;                                                       // the edge she is about to catch, as caught() gives it; seconds until she looks again, and that it is kept without being seen; how far the camera is out for that, 0…1, and the seconds it stays there
    this.plate = 70;                                              // as much charge as the shield she wears holds (pack.js)
    this.haste = this.heft = 1;                                   // rules of two players (room.js): times as fast on the feet, times as heavy in the air; a jump leaves the floor as quickly as ever
    this.airTime = 0; this.hp = 100; this.shield = 0; this.hurt = 9; this.down = 0;
  }
  get tall() { const F = FEEL; return this.state === 'roll' ? F.low : this.move ? this.move.climb && (this.time < this.move.time * .62 || this.time > this.move.time * .9) ? F.tall : F.vaultTall : this.state === 'slide' ? lerp(F.tall, F.low, Math.min(1, this.time / F.slideIn)) : lerp(F.tall, F.squat, smooth(0, 1, this.low)); }
  /* the gun a swap brings: of all there are, two are carried */
  get other() { return this.slots[this.weapon === this.slots[0] ? 1 : 0]; }
  get crouched() { return this.low > .5; }
  get dodging() { return this.state === 'roll' && this.time > FEEL.dodgeFrom && this.time < FEEL.dodgeTo; }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  /* the whole body is at something: no gun, no blow, no throw */
  get busy() { return this.state === 'roll' || !!this.move; }
  /* seconds until it is done with that */
  get left() { return this.state === 'roll' ? this.dir.time - this.time : this.move.back ? this.time : this.move.time - this.time; }
  go(state, move = null) { this.state = state; this.time = 0; this.move = move; this.stay = null; }
  settle(low, want) { this.go('run'); this.low = low; this.want = this.goal = want; }   // out of a roll or a slide: getting up takes its time

  /* The second quick press of crouch is a roll. The first has been answered already, and the roll starts from what was before it */
  twice(pressed) {
    if (!pressed.includes('slide')) return pressed; const { tap } = this;
    return pressed.map(a => {
      if (a !== 'slide') return a; if (tap.left <= 0) { Object.assign(tap, { left: FEEL.double, speed: this.speed, sprint: this.sprint }); return a; }
      tap.left = 0; this.buf.slide = 0; this.buf.roll = FEEL.slideBuffer; this.sprint ||= tap.sprint; this.from = Math.max(tap.speed, this.speed); return 'roll';
    });
  }
  /* metres and seconds of a roll along (x, z), and from them its speeds: even braking from `fast` to `end` */
  rolling(x, z) {
    const F = FEEL, from = this.from || this.speed, rush = clamp((from - F.jog) / (F.sprint - F.jog), 0, 1), ahead = x * Math.sin(this.yaw) - z * Math.cos(this.yaw), way = lerp(F.rollSide, ahead > 0 ? 1 : F.rollBack, Math.abs(ahead));
    const time = lerp(F.roll, F.rollLong, rush), far = lerp(lerp(F.rollStand, F.rollJog, Math.min(1, from / F.jog)), F.rollSprint, rush) * way, end = lerp(F.jog, F.sprint, rush) * F.rollEnd * way, { v } = this; this.from = 0;
    /* what the first moments take away: they blend from the speed before */
    const fast = (far - end * time / 2 - (v.x * x + v.z * z) * F.rollIn / 2) / ((time - F.rollIn) / 2); return { x, z, time, rush, fast, end, vx: v.x, vz: v.z };
  }

  /* one step of the way over something or up onto it. Afterwards she runs on as before; where the floor is lower she falls the rest. How she leaves the
     top is the stick's (x, z, in the world) until the body moves in. Before it does, crouch, a knockdown and a gate that closes up there make her let go */
  carried(h, emit, x, z) {
    const F = FEEL, { p, v, move: m } = this; if (m.back) this.time -= 2 * h; else if (hits(m.to.x, m.to.z, m.to.y, F.tall, F.radius - .02).length) { if (!m.climb) m.back = true; else if (this.time < m.time * inOf(m)) return this.drop(emit); }
    if (m.climb && (this.buf.slide || this.down > 0 || x * m.dir.x + z * m.dir.z < -F.pullBack) && this.time < m.time * inOf(m)) { this.buf.slide = 0; return this.drop(emit); }
    if (m.climb && this.time < m.time * inOf(m)) m.out = F.jog * Math.max(0, x * m.dir.x + z * m.dir.z); const q = wayOf(m, this.time); v.x = (q.x - p.x) / h; v.y = (q.y - p.y) / h; v.z = (q.z - p.z) / h; Object.assign(p, q); if (!m.back && this.time - h < m.time * PALM && this.time >= m.time * PALM) emit('palm');
    if (m.back ? this.time > 0 : this.time < m.time - 1e-6) return;
    const on = m.back ? 0 : m.out; v.x = m.dir.x * on; v.z = m.dir.z * on; if (m.back && m.air !== undefined) { v.y = 0; this.grounded = false; this.airTime = 9; } else if (m.back || !m.drops) { v.y = 0; emit('land'); } else { this.grounded = false; this.airTime = 9; this.leapt = true; }
    this.go('run'); if (m.climb && !m.over && !m.back) this.stay = { dir: m.dir, stick: null }; this.unready = F.raise; if (this.buf.fire) this.buf.fire = F.raise + F.buffer; return on;
  }
  /* Up on top she stays: the push that brought her there takes her to the edge, not over it, wherever she looks and also along a wall she is pushed against.
     Let go, the stick turned to another side, a jump, a sprint or a roll, and it is free again. True: no step further */
  held(x, y, pressed) {
    const F = FEEL, { stay, p, v, yaw } = this, m = Math.hypot(x, y), s = Math.sin(yaw), c = Math.cos(yaw), X = (x * c - y * s) / (m || 1), Z = (x * s + y * c) / (m || 1), way = Math.atan2(x, -y);
    if (m <= F.letGo || !this.grounded || this.state !== 'run' || pressed.some(a => a === 'jump' || a === 'sprint' || a === 'roll') || Math.cos(way - (stay.stick ??= way)) < .35 || !stay.on && X * stay.dir.x + Z * stay.dir.z < .35) { this.stay = null; return false; }
    stay.on = true; if (m <= F.push) return true; const drops = (a, b) => support(p.x + a * F.edge, p.z + b * F.edge, p.y, 0) < p.y - .4, q = { x: p.x + X * .02, y: p.y, z: p.z + Z * .02 }; resolve(q, { x: 0, y: 0, z: 0 }, F.radius, this.tall);
    const a = q.x - p.x, b = q.z - p.z, far = Math.hypot(a, b), sp = this.speed; return drops(X, Z) || far > 1e-4 && drops(a / far, b / far) || sp > .5 && drops(v.x / sp, v.z / sp);   // where the stick points, where a wall sends her, where she still goes
  }
  /* in the air: what her hands get hold of, if she wants to go there; x, z: where the stick points, of length 1 */
  grabs(x, z, held) {
    const { buf, loose: l } = this; if (!(this.leapt || held.jump || buf.jump) || held.slide || buf.slide) return null; const m = caught(this.p, { x, z }, this.v, -this.shoulder);
    return m && l && m.dir.x * l.dir.x + m.dir.z * l.dir.z > .9 && Math.abs(m.hand.y - l.hand.y) < .05 && Math.abs((m.hand.x - l.hand.x) * l.dir.x + (m.hand.z - l.hand.z) * l.dir.z) < .1 ? null : m;
  }
  /* The rope pulls: its speed grows, the stick only leads her a little to a side. What stands in the way is climbed, as far as the rope helps */
  haul(h, L, x, z) {
    const { p, v } = this, d = pullOf(p, L.to), flat = Math.hypot(d.x, d.z), k = 1 - Math.exp(-12 * h); L.speed = Math.min(SNAP.fast, L.speed + SNAP.pull * h); if (flat * d.l > .5) L.way = { x: d.x / flat, z: d.z / flat };
    const side = (z * L.way.x - x * L.way.z) * SNAP.steer; let up = d.y * L.speed; if (L.wall) up = Math.max(up, SNAP.lift); else if (d.y > -.3 && p.y - support(p.x, p.z, p.y, FEEL.radius * .5) < .25) up = Math.max(up, SNAP.hop);
    v.x += (d.x * L.speed - L.way.z * side - v.x) * k; v.z += (d.z * L.speed + L.way.x * side - v.z) * k; v.y += (up - v.y) * k;
  }
  /* the same a moment ahead, along the way she flies, or will as soon as she is off the floor. Only what both hands take */
  foresees(x, z, held) {
    const F = FEEL, { p, v, spring } = this, y = spring > 0 ? Math.sqrt(2 * F.gravity * F.jump) : v.y; if (!this.leapt && !held.jump && !(spring > 0) || held.slide || this.buf.slide) return null;
    for (const t of F.soon) { const u = Math.max(0, t - Math.max(0, spring)), pull = F.gravity * this.heft, fall = F.fall * this.heft, up = y > 0 ? Math.min(u, y / pull) : 0, down = u - up, vy = y - pull * up - fall * down; const m = caught({ x: p.x + v.x * t, y: p.y + y * up - pull * up * up / 2 + (y - pull * up) * down - fall * down * down / 2, z: p.z + v.z * t }, { x, z }, { x: v.x, y: vy, z: v.z }, -this.shoulder); if (m) return m.climb && m.high > F.vaultTo ? m : null; }
    return null;
  }
  drop(emit) { this.loose = { hand: this.move.hand, dir: this.move.dir, left: FEEL.catchAgain }; this.leapt = false; this.go('run'); this.v.x = this.v.y = this.v.z = 0; this.grounded = false; this.airTime = 9; this.unready = FEEL.raise; emit('drop'); }

  /* in: { x, y (−1..1, up on the stick is −1), held: {}, pressed: [] }; emit(name, data) tells sound and picture */
  step(h, input, emit) {
    const F = FEEL, { p, v, buf } = this;
    let { x, y, held, pressed } = input;
    if (this.down > 0) { this.down -= h; x = y = 0; held = {}; pressed = []; this.melee = null; this.buf.melee = 0; }
    const stays = !!this.stay && this.held(x, y, pressed);
    if (!buf.roll) this.from = 0; pressed = this.heard = this.twice(pressed); this.tap.left -= h; if (this.state !== 'roll') this.rest = Math.max(0, this.rest - h);
    const tool = this.nade || this.hook, L = this.hook?.line, rope = L?.pulls ? L : null; if (this.lock || tool) { held = { ...held, fire: false }; pressed = pressed.filter(a => a !== 'fire' && !(tool && (a === 'swap' || a === 'reload'))); buf.fire = 0; }   // with a grenade or the hook in the hand these three belong to it
    for (const k in buf) if (k === 'slide' ? !this.move : k !== 'roll' || (!this.rest && !this.heavy)) buf[k] = Math.max(0, buf[k] - h);   // a roll waits for the legs, a crouch for the end of a vault
    for (const a of pressed) {
      if (a === 'jump' || a === 'roll' || a === 'fire') buf[a] = Math.max(buf[a], F.buffer);
      if (a === 'swap' || a === 'reload') buf[a] = SWAP;
      if (a === 'melee' && !this.lock) buf.melee = BATON.next;
      if (a === 'slide') buf.slide = F.slideBuffer;
      if (a === 'sprint' && !this.healing) { this.sprint = true; this.want = 0; }
      if (a === 'shoulder') { this.shoulder = -this.shoulder; emit('shoulder'); }
    }
    this.time += h; this.heavy = Math.max(0, this.heavy - h); if (this.loose && (this.loose.left -= h) <= 0) this.loose = null;

    const m = Math.min(1, Math.hypot(x, y)), s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const wx = m ? (x * c - y * s) / Math.hypot(x, y) : 0, wz = m ? (x * s + y * c) / Math.hypot(x, y) : 0, push = m > F.push;   // where the stick points in the world
    if (m < .5 || stays || Math.atan2(Math.abs(x), -y) > 1.4) this.sprint = false;     // sprint ends when the stick is let go or pulled back
    this.blow(h, emit); const aiming = !!held.aim && !this.busy && !this.healing && !this.melee && !rope && !this.hook?.deaf, busy = aiming || held.fire || !!this.nade?.armed || !!this.melee;
    if (this.goal || !this.low || this.state !== 'run') this.flow = false;
    this.running = this.sprint && !busy && this.state === 'run' && (this.low < .35 || this.flow);
    this.rush = clamp(this.rush + (this.running ? h / F.sprintIn : -h / F.sprintOut), 0, 1);

    const ahead = this.grounded ? F.stairsAhead : 0; this.onStairs = clamp(this.onStairs + (stairAt(p.x + v.x * ahead, p.z + v.z * ahead, p.y) ? h : -h) / F.stairsIn, 0, 1);

    /* what starts now */
    const free = this.state === 'run' || this.state === 'slide', ready = free && !this.heavy && !this.spring, roof = headroom(p.x, p.z, p.y, F.radius + .03);   // under something low nobody jumps or stands up
    let over = null; if (buf.jump && ready && this.grounded && this.state === 'run') {   // over it in a sprint, else up onto it; what nobody can stand on is vaulted by whoever moves, a rail also by who stands before it. Without the stick the look says where
      const to = push ? { x: wx, z: wz } : { x: s, z: -c }, args = [p, to, Math.max(0, v.x * to.x + v.z * to.z), -this.shoulder], vaults = () => overIt(...args, !push, v), climbs = () => onto(...args, v); over = this.running && this.speed > F.vaultFast ? vaults() || climbs() : climbs() || vaults();
    } else if (!this.grounded && !this.spring && this.state === 'run') { const to = rope ? rope.way : push ? { x: wx, z: wz } : this.flung?.left > 0 ? this.flung : null; if (to) over = this.grabs(to.x, to.z, held); if (over && rope && rope.to.y > over.hand.y + SNAP.past && rope.stuck < SNAP.stuck / 2) over = null; }   // before the next line: it needs less room above than a jump. The rope takes her to an edge without the stick, and past those far below where it holds
    if (roof < F.tall + F.jump && !this.move) buf.jump = 0;
    if (buf.roll && this.grounded && ready && !this.rest) {
      this.dir = push ? this.rolling(wx, wz) : this.rolling(s, -c); buf.roll = buf.slide = 0; this.go('roll'); emit('roll');
    } else if (over) {
      over.rush = this.rush; buf.jump = buf.slide = 0; this.want = this.goal = 0; this.go(over.climb ? 'climb' : 'vault', over); this.time = (over.begin || 0) * over.time + h; this.grounded = true; emit(this.state, { time: over.time, tall: over.high > F.vaultTo });
    } else if (buf.jump && ready && (this.grounded || this.airTime < F.coyote)) {
      this.spring = this.low > .5 ? F.windupLow : F.windup; this.want = this.goal = 0; buf.jump = 0; emit('spring');
    } else if (buf.slide && this.grounded && this.state === 'run' && !this.spring) {
      if (this.sprint && this.speed > lerp(F.slideFrom, F.jog + .2, this.onStairs)) {
        const k = Math.max(this.speed, F.slide) / this.speed; v.x *= k; v.z *= k; buf.slide = 0; this.go('slide'); emit('slide');
      } else { buf.slide = 0; this.want = 1 - this.want; if (this.want) this.sprint = false; }
    } else if (buf.slide && this.state === 'slide' && pressed.includes('slide')) { buf.slide = 0; this.time = F.slideTime; }   // a second press gets up early
    if (this.spring > 0 && (this.spring -= h) <= 0) {
      this.spring = 0; v.y = Math.sqrt(2 * F.gravity * F.jump); this.grounded = false; this.leapt = true; this.airTime = 9; if (this.state === 'slide') this.settle(.6, 0); emit('jump');
    }
    if (this.low === this.goal && this.want !== this.goal && this.state === 'run' && (this.want || roof >= F.tall)) { this.goal = this.want; emit(this.goal ? 'crouch' : 'stand'); }
    if (!this.goal && this.low && roof < lerp(F.tall, F.squat, smooth(0, 1, this.low)) + .06) this.goal = 1;   // on the way up it met a ceiling: down again, `want` stands up behind it
    if (this.low !== this.goal) this.low = this.goal ? Math.min(1, this.low + h / F.crouchIn) : Math.max(0, this.low - h / F.crouchOut);

    /* horizontal speed */
    const rides = !!this.move;   // its way is worked out already: no weight, nothing pushes
    if (this.state === 'roll') {
      const d = this.dir, k = Math.min(1, this.time / F.rollIn), sp = lerp(d.fast, d.end, Math.min(1, this.time / d.time)); v.x = lerp(d.vx, d.x * sp, k); v.z = lerp(d.vz, d.z * sp, k);
      if (this.time >= d.time) {   // up and on: the legs run at once while the body comes up, held crouch stays down
        const low = held.slide ? 1 : 0; this.settle(.75, low); if (low) buf.slide = 0; else this.flow = true; this.unready = F.raise; this.rest = F.rollPause; if (this.sprint && !low && !held.aim && !held.fire) this.rush = d.rush; else if (low) this.sprint = false;
      }
    } else if (this.move) {
      const { rush } = this.move; if (this.carried(h, emit, wx * m, wz * m) && this.sprint && !held.aim && !held.fire) this.rush = rush;
    } else if (this.state === 'slide') {
      if (this.grounded) {
        const sp = this.speed || 1e-6, left = Math.max(0, sp - F.slideDrag * h) / sp; v.x *= left; v.z *= left;
        v.z -= slope(p.z) * F.gravity * h;                                   // downhill carries
      }
      const sp = this.speed; if (m && sp > .1) { v.x += wx * F.slideSteer * m * h * 4; v.z += wz * F.slideSteer * m * h * 4; const n = this.speed; if (n > sp) { v.x *= sp / n; v.z *= sp / n; } }
      if (this.speed < F.slideMin || this.time > F.slideTime) { this.settle(1, 1); this.want = held.slide ? 1 : 0; }   // stays down only while the button is held
    } else if (rope && !this.grounded) this.haul(h, rope, wx * m, wz * m);
    else {
      const slow = this.heavy > 0 ? F.landingSlow : 1, top = Math.max(this.flung ? this.speed : 0 /* what the rope gave her is steered, never braked */, stays ? 0 : Math.min(this.healing ? F.healing : 99, slow * lerp(aiming ? F.aiming : lerp(F.jog, lerp(F.sprint, F.stairs, smooth(0, 1, this.onStairs)), this.rush) * (this.bare ? F.bare : 1), F.crouch, this.flow ? 0 : smooth(0, 1, this.low))) * this.haste), tx = wx * m * top, tz = wz * m * top;
      const dx = tx - v.x, dz = tz - v.z, d = Math.hypot(dx, dz), a = (this.grounded ? push ? F.accel : F.brake : push ? F.air : 0) * h;
      const { leap, t } = this.melee || {}; if (leap && t < BATON.hit && this.grounded) { v.x = leap.x; v.z = leap.z; } else if (d > 0) { const k = Math.min(1, a / d); v.x += dx * k; v.z += dz * k; }   // the step before a blow
    }

    const fl = rides ? this.flung = null : this.flung; if (fl && (fl.left -= h) > 0 && fl.wall && !held.slide && !buf.slide && !(push && wx * fl.x + wz * fl.z < -.3)) { const a = clamp(SNAP.onto - v.x * fl.x - v.z * fl.z, 0, 20 * h); v.x += fl.x * a; v.z += fl.z * a; }

    /* up and down; the position uses the mean speed of the step, exact for constant gravity. Only the rope and a jump that weighs less than usual take her up to a ceiling: another jump under one does not even begin */
    if (!rides) {
      if (!this.grounded) { const g = rope ? 0 : (v.y > 0 ? F.gravity : F.fall) * this.heft; let up = v.y * h - g * h * h / 2; v.y -= g * h; this.airTime += h; if (up > 0 && (rope || fl || this.heft < 1)) { const room = Math.max(0, headroom(p.x, p.z, p.y, F.radius) - this.tall - .005); if (up > room) { up = room; v.y = 0; } } p.y += up; }
      p.x += v.x * h; p.z += v.z * h; const met = resolve(p, v, F.radius, this.tall); if (rope) rope.wall = met; else if (fl && met) fl.wall = true;
      const ground = support(p.x, p.z, p.y, F.radius * .5);
      if (rope) { if (p.y < ground) { p.y = ground; v.y = Math.max(0, v.y); } }
      else if (this.grounded) { if (p.y - ground > .32) { this.grounded = this.leapt = false; this.airTime = 0; v.y = 0; } else p.y = ground; }
      else if (v.y <= 0 && p.y <= ground) { this.dip = Math.min(.2, -v.y * .024); if (v.y < -4) this.heavy = F.landing; p.y = ground; v.y = 0; this.grounded = true; this.airTime = 0; emit('land'); if (fl) { this.flung = null; if ((held.slide || buf.slide) && this.speed > F.slideFrom && this.state === 'run') { buf.slide = 0; this.go('slide'); emit('slide'); } } }
    }

    const shot = this.hands(h, held, pressed, emit); this.progress(h, shot); this.quiet = shot || aiming || held.fire || this.reload || this.swap || this.healing || tool || this.toss || this.down > 0 ? 0 : this.quiet + h * (this.running ? F.quiet / F.quietRun : 1);

    /* what the camera and the figure follow */
    if (this.move || this.state !== 'run' || !push || busy || rope || (this.grounded && !(this.spring > 0)) || this.loose) { this.soon = null; this.looked = 0; } else if ((this.looked -= h) <= 0) { this.looked = F.look; const m = this.foresees(wx, wz, held); this.kept = m ? F.keeps : this.kept - F.look; if (m || this.kept <= 0) this.soon = m; }
    const far = this.soon || rope ? 1 : this.move ? this.move.high > F.vaultTo ? 1 : F.wideLow : 0; this.widens = far ? F.wideStay : Math.max(0, this.widens - h); { const to = far > this.widening || !this.widens ? far : this.widening, k = far ? F.wideOut : F.wideIn; this.widening = ease(this.widening, to, k * 2, h); this.wide = ease(this.wide, this.widening, k * 2, h); }
    this.zoom = clamp(this.zoom + (aiming ? h : -h) / F.aimIn, 0, 1); this.ads = smooth(0, 1, this.zoom);
    this.side += clamp(this.shoulder - this.side, -2 * h / F.shoulder, 2 * h / F.shoulder);
    const share = this.move ? clamp(this.time / this.move.time, 0, 1) : 0, down = this.move?.climb ? (bodyOf(this.move, 0).hip - bodyOf(this.move, share).hip) * F.eyeClimb * smooth(1, .8, share) : 0;   // on the way up she kneels and crouches: the camera goes down with her, not into her knees at the landing
    this.eye = ease(this.eye, this.state === 'roll' ? F.eyeRoll : this.state === 'slide' ? F.eyeSlide : lerp(F.eye, F.eyeLow, smooth(0, 1, this.low)) - (this.spring ? .1 : 0) - down, this.state === 'run' || this.move ? 18 : 10, h);
    this.dip = ease(this.dip, 0, 9, h); this.stride += this.speed * h;
    const face = this.state === 'roll' ? Math.atan2(this.dir.x, -this.dir.z) : this.move ? Math.atan2(this.move.dir.x, -this.move.dir.z) : this.state === 'slide' || (this.running && m && !rope) ? Math.atan2(v.x, -v.z) : rope ? Math.atan2(rope.way.x, -rope.way.z) : this.yaw;
    this.body = wrap(this.body + wrap(face - this.body) * (1 - Math.exp(-18 * h)));
    this.lean = ease(this.lean, clamp((v.x * c + v.z * s) / F.sprint, -1, 1), 11, h);
    this.hurt += h; if (this.hurt > 4 && this.down <= 0) this.hp = Math.min(100, this.hp + this.mend * h);
    return shot;
  }
  /* the clock of the baton; another press in time follows with the next blow from the other side */
  blow(h, emit) {
    if (this.melee && ((this.melee.t += h) >= BATON.time || this.busy || this.healing)) this.melee = null; const { melee: m, buf } = this;
    if (!buf.melee || this.nade || this.hook || this.healing || this.lock || this.busy || m && m.t < BATON.next) return;
    if (this.swap > HANDS) this.weapon = this.other; this.swap = this.reload = 0; this.keep = -1; this.load = null; buf.melee = buf.fire = 0; this.melee = { t: 0, n: m ? m.n + 1 : 0, e: m?.e ?? (this.bare ? 1 : -1) * (this.shoulder), done: false }; emit('swing', { n: this.melee.n });
  }
  /* the weapon works apart from the legs; a sprint or a roll lowers it, and it needs a moment to come back up */
  hands(h, held, pressed, emit) {
    const F = FEEL, { buf } = this; this.cool = Math.max(0, this.cool - h); this.kick = ease(this.kick, 0, 16, h);
    this.heat = Math.max(0, this.heat - (this.arms[this.weapon].calm || LOOSE.cool) * h); this.unready = this.running || this.healing || this.nade || this.melee || this.busy ? F.raise : Math.max(0, this.unready - h);
    const gun = this.arms[this.weapon], back = gun.jolt ? Math.max(9, 4 / gun.every) : 9;   // a fast pistol is down again by the next shot
    this.punch.x = ease(this.punch.x, 0, back, h); this.punch.y = ease(this.punch.y, 0, back, h);
    if (this.climb) { const up = this.climb < 1e-4 ? this.climb : this.climb * (1 - Math.exp(-14 * h)); this.climb -= up; this.lift += up; }   // the rest of a kick that stays; engine.js adds `lift` to the look
    const R = gun.rounds; if (R && this.reload) { if (buf.fire && this.reload > R.shut && this.ammo[this.weapon]) { this.reload = R.shut; this.cut = true; buf.fire = R.shut + .05; } if (!this.cut) this.bring(this.fill - (this.reload > R.shut ? Math.ceil((this.reload - R.shut) / R.each - 1e-9) : 0)); }   // round by round: what is in stays in, and the trigger breaks it off (`cut`): no more rounds, the gun is shut and fires
    if (this.reload > 0 && (this.reload -= h) <= 0) { this.reload = 0; if (this.load) this.load.full = true; if (!gun.rounds) this.bring(this.fill); if (this.special && !(gun.rounds && this.cut)) this.pouch?.heat(this.weapon, this.special); this.reloads++; if (this.fast) this.quicks++; emit('loaded', { quick: this.fast, weapon: this.weapon }); }
    /* On the back: whatever needs the gun brings it back, a shot waits for it. The swap button alone does so too, without a change */
    this.drawing = Math.max(0, this.drawing - h); if (this.bare && !this.melee && !this.nade && !this.hook && !this.healing && !this.busy && !this.lock && (held.fire || buf.fire || held.aim || buf.swap || buf.reload)) { this.bare = false; this.drawing = F.unstow; this.keep = -1; buf.swap = 0; if (buf.fire) buf.fire = F.unstow + F.buffer; if (buf.reload) buf.reload = F.unstow + F.buffer; emit('unstow'); }
    /* a swap: pressed shortly the other gun comes up; as long as the button is held none does, and after `stow` the one it was goes on the back */
    if (this.keep >= 0) this.keep = held.swap ? this.keep + h : -1;
    if (this.swap > 0) {
      const was = this.swap; this.swap = Math.max(0, was - h); if (was > HANDS && this.swap <= HANDS) { if (this.keep >= F.stow) { this.swap = 0; this.keep = -1; this.bare = true; this.quiet = 0; emit('bare'); } else if (this.keep >= 0) this.swap = HANDS + 1e-6; else this.weapon = this.other; }
    }
    if (buf.swap && !this.swap && !this.melee) { this.swap = SWAP; this.reload = 0; buf.swap = 0; this.keep = 0; emit('swap'); }
    if (buf.reload && !this.reload && !this.swap && !this.healing && !this.melee && !this.drawing) { buf.reload = 0; this.startReload(emit); }
    if (!held.fire) this.clicked = false;
    const w = this.arms[this.weapon]; if (!(w.auto ? held.fire || buf.fire : buf.fire) || this.cool || this.reload || this.swap || this.unready || this.bare || this.drawing || this.melee || this.busy) return false;
    buf.fire = 0; if (!this.ammo[this.weapon]) { if (!this.strict) this.startReload(emit); else if (!this.clicked) { this.clicked = true; this.dry++; emit('empty'); } return false; }
    this.ammo[this.weapon]--; this.sort = this.pouch ? this.pouch.spend(this.weapon) : 0; this.cool = w.every; this.kick = 1; this.shots++;
    return true;
  }
  /* The magazine is not all: a roll, a knockdown or the gun coming up may hold the first shot longer. They have an end, so the arc
     slows down and still arrives with the shot; it never goes back. A sprint has none: there it ends with the magazine */
  progress(h, shot) {
    const F = FEEL, L = this.load = loadOf(this); if (!L) return; if (L.part >= 1) { if ((L.since += h) > READY) this.load = null; return; }
    const left = shot ? 0 : Math.max(this.reload, this.cool, this.down, this.busy ? this.left + F.raise : this.running ? 0 : this.unready); L.part = left > 0 ? Math.min(.9999, L.part + (1 - L.part) * h / (left + h)) : 1;
  }
  /* after the bullet has left: it goes where the reticle was */
  recoil() { const w = this.arms[this.weapon], k = this.crouched ? .7 : 1; if (w.stay) { this.lift += w.kick * k * .78; this.climb += w.kick * k * .22; } else this.punch.y += w.kick * k; this.punch.x += w.side * k * Math.sin(this.shots * 2.4); this.heat = Math.min(1, this.heat + (w.heat || 0)); }
  /* the magazine holds `n` now; what is new comes out of the pouch */
  bring(n) { const had = this.ammo[this.weapon]; if (n <= had) return; this.pouch?.take(this.weapon, n - had); this.ammo[this.weapon] = n; }
  /* `special`: a special load is put in as well, that takes a reload even when the magazine is full */
  startReload(emit, special = 0) { const w = this.arms[this.weapon], left = this.ammo[this.weapon]; if (this.strict && left >= w.mag && !special) return; const fill = this.pouch ? Math.max(left, Math.min(w.mag, left + this.pouch.left(this.weapon))) : w.mag; if (fill <= left && !special) { emit('empty', { none: true }); return; } this.fill = fill; this.special = special; this.fast = left > 0; this.cut = false; const R = w.rounds; this.reload = R ? R.first + R.each * Math.max(0, fill - left - 1) + R.shut : w.reload * (this.fast ? QUICK : 1); this.load = { part: 0, since: 0, full: false }; emit('reload', { time: this.reload, weapon: this.weapon }); }
}

/* Over the shoulder (`side` 1 is the right one, −1 the left); closer when aiming. Never goes through a wall.
   `room` holds the numbers for indoors (CAMERA in rooms.js); there `p.reach` says how far out the camera may be now. */
export const OUT = .34;
export function cameraOf(p, cast, room = null) {
  const s = Math.sin(p.yaw + p.punch.x), c = Math.cos(p.yaw + p.punch.x), pitch = p.pitch + p.punch.y, cp = Math.cos(pitch), sp = Math.sin(pitch), a = p.ads;
  const f = { x: s * cp, y: sp, z: -c * cp }, side = (room ? room.shoulder : OUT) * Math.abs(p.side), to = p.side < 0 ? -1 : 1, back = (room ? room.back - room.closer * a : 1.19 - .27 * a) + FEEL.wide * (p.wide || 0) * (1 - a), up = .025;
  let x = p.p.x, y = p.p.y + p.eye + up - p.dip, z = p.p.z;
  if (room) return indoors(p, cast, room, { x, y, z }, f, { x: c * to, z: s * to }, side, back);
  const out = Math.max(0, Math.min(side, cast(x, y, z, c * to, 0, s * to, side + .2, .05) - .2)) * to; x += c * out; z += s * out;
  let far = Math.max(.04, Math.min(back, cast(x, y, z, -f.x, -f.y, -f.z, back + .2, .05) - .2));
  /* the floor behind may be higher or the look may go up from below: stop where the ray meets it */
  const over = t => y - f.y * t - floor(x - f.x * t, z - f.z * t) - .22; let clear = 0;
  for (let i = 1; i <= 6; i++) { const t = far * i / 6, o = over(t); if (o < 0) { const q = over(clear); far = q > 0 ? clear + (t - clear) * q / (q - o) : clear; break; } clear = t; }
  return { x: x - f.x * far, y: y - f.y * far, z: z - f.z * far, f, far };
}
/* Between walls: a height the camera never passes (over the feet where there are several floors: `rise`), and a sideways distance that gives way
   where it would leave no room behind (a door frame). Pulls in at once; follow() lets it out again. */
const TOUCH = .06, GRAZE = .8;   // metres; the share of `pad` that has to stay
function indoors(p, cast, room, o, f, r, side, back) {
  const reach = p.reach || { side: 1, far: back, lift: 0 }, { pad, gap } = room, ground = floor(o.x, o.z), top = room.top + (room.rise ? p.p.y : 0), y = Math.min(o.y + reach.lift * room.lift, top - .05, p.p.y + headroom(p.p.x, p.p.z, p.p.y, FEEL.radius - TOUCH) - pad - .02);   // under a shutter: below it, but not for a ceiling the body only touches with its side
  const wide = Math.max(0, Math.min(side, cast(o.x, y, o.z, r.x, 0, r.z, side + gap, pad) - gap));
  const behind = (out, dx = 0, dz = 0, dy = 0, turn = 0, near = pad) => {
    let F = f, q = r; if (turn) { const c = Math.cos(turn), s = Math.sin(turn); F = { x: f.x * c - f.z * s, y: f.y, z: f.z * c + f.x * s }; q = { x: r.x * c - r.z * s, z: r.z * c + r.x * s }; out = Math.max(0, Math.min(out, cast(o.x, y, o.z, q.x, 0, q.z, side + gap, pad) - gap)); }
    const x = o.x + dx + q.x * out, z = o.z + dz + q.z * out; let far = Math.min(back, cast(x, y + dy, z, -F.x, -F.y, -F.z, back + gap, near) - gap); if (f.y < 0) far = Math.min(far, (top - y) / -f.y); else if (f.y > 0) far = Math.min(far, (y - ground - .22) / f.y); return Math.max(.04, far); };
  const out = Math.min(wide, side * reach.side), full = behind(out), most = behind(out, 0, 0, 0, 0, pad * GRAZE), far = Math.min(most, reach.far);   // full: with all of the distance to walls, where it wants to be; most: what it never passes, so a corner that is only grazed pulls it in softly
  return { x: o.x + r.x * out - f.x * far, y: y - f.y * far, z: o.z + r.z * out - f.z * far, f, far, out, full, most, wide, side, behind };
}
/* how much higher the feet will be in t seconds: on stairs what is behind the camera comes nearer from above */
const climb = ({ p, v, grounded }, t) => { const y = grounded ? support(p.x + v.x * t, p.z + v.z * t, p.y + RISE, 0) - p.y : 0; return Math.abs(y) < 1.2 ? y + Math.sign(y) * .06 : 0; };
/* once a step, before cameraOf(): where the camera wants to be, approached smoothly */
const AHEAD = [.02, .04, .06, .09, .13, .2, .3];   // seconds
const RIDE = [.04, .08, .12, .18, .25, .33, .42, .52], CALM = .4, START = .1;   // during a move the way is known: the camera looks further along it, comes in at this share of the pace, and takes so many seconds to get to that
const SPIN = 9;   // radians a second, more than that is no turn but a new place
/* out again. The long way of a climb has a soft start: a corner she rises past gives the room behind free in one step */
const GATHERS = 26;   // m/s²
function outwards(p, reach, goal, room, h) {
  const to = ease(reach.far, goal, room.out, h), rate = Math.max(0, to - reach.far) / h; if (!p.wide || p.wide < .01) { reach.outs = rate; return to; }
  reach.outs = Math.min(rate, (reach.outs || 0) + GATHERS * h); return reach.far + reach.outs * h;
}
export function follow(p, cast, room, h) {
  const reach = p.reach ||= { side: 1, far: room.back, lift: 0 }, c = cameraOf(p, cast, room); let want = 1;
  if (c.side > .05) { const top = c.wide / c.side, tries = [1, .8, .6, .4, .2, 0].map(k => { const at = Math.min(top, k); return [at, c.behind(at * c.side)]; }), most = Math.max(...tries.map(t => t[1])); want = tries.find(t => t[1] >= most * .7)[0]; }
  reach.side = ease(reach.side, want, room.sideways, h); reach.lift = ease(reach.lift, 1 - want, room.sideways, h);
  /* a frame the body walks past would cut the view in one picture: look where the body will be and start earlier */
  const far = p.wide > .01;   // still out after a climb: it looks further ahead then, too, and comes in with a soft start and end
  let goal = c.full, last = 0; const pace = p.speed, spin = clamp(wrap(p.yaw - (reach.yaw ?? p.yaw)) / h, -SPIN, SPIN); reach.yaw = p.yaw;
  if (pace > .5 || Math.abs(spin) > .3 || p.move) {
    if (p.move) {
      const { move, time } = p, now = wayOf(move, time), early = room.early * CALM; for (const t of RIDE) { const q = wayOf(move, Math.max(0, time + (move.back ? -t : t))); goal = Math.min(goal, c.behind(c.out, q.x - now.x, q.z - now.z, q.y - now.y, spin * Math.min(t, .16)) + early * last); last = t; }
      if (goal < reach.far) reach.outs = 0;
      reach.rate = goal < reach.far ? Math.min(early, (reach.rate || 0) + early * h / START) : 0; reach.far = Math.min(c.most, goal < reach.far ? Math.max(goal, reach.far - reach.rate * h) : outwards(p, reach, goal, room, h)); return;
    }
    const free = pace > .5 ? Math.max(0, cast(p.p.x, p.p.y + 1, p.p.z, p.v.x / pace, 0, p.v.z / pace, pace * .3) - .05) / pace : 0;   // seconds until the body meets something
    /* what shows up between two of these moments may be there right after the first one, so that is the time left */
    for (const t of far ? RIDE : AHEAD) { const go = Math.min(t, free); goal = Math.min(goal, c.behind(c.out, p.v.x * go, p.v.z * go, room.rise ? climb(p, go) : 0, spin * Math.min(t, .16)) + room.early * last); last = t; }
  }
  if (goal < reach.far) reach.outs = 0;
  reach.rate = far && goal < reach.far ? Math.min(room.early, (reach.rate || 0) + room.early * h / START, (reach.far - goal) * 14 + .2) : 0; reach.far = Math.min(c.most, goal < reach.far ? Math.max(goal, reach.far - (far ? reach.rate : room.early) * h) : outwards(p, reach, goal, room, h));
}
