/* The one who keeps the furnace hall of Hallam Ridge, and how it moves (notes/sealed/T-564.md, 4). The page of the host runs it, the other one shows it out of pack().
   It hangs from a grid of holds under the roof and goes hand over hand: one hand keeps its hold, the body swings through below it like a pendulum, the other hand comes from
   behind, low past the hip, and takes the next hold. Its forearms are telescopes, so it can let itself down to the floor. When there is nothing left to hang from it gallops
   on its fists: both are put down ahead, the body goes over them.
     phase 1: plates; only the burning line takes them. 2: it carries the light itself; 3: on the floor, plainly
     place: { xs, vs, y } the holds, { x0, v0, x1, v1 } the hall, { x, v } its middle, vats: [{ x, v }] the posts on the floor to which the vats under the roof are tied, sealed with solder */
import { Machine } from './machines.js';
import { cast, clear } from './world.js';
import { clamp, ease, lerp, wrap } from './util.js';

export const KEEPER = 40;
export const BODY = { r: 1.05, tall: 1.35, shoulder: .85, up: .75, arm: 2.55, short: 1.5, low: 7.25 };   // half the width, half the height; from the middle to a shoulder, sideways and up; how long an arm is when it hangs, drawn up, let down to the floor
export const PLATES = 3, SIXTHS = 6, NEED = .4, RAYS = 2;   // groups of plates, sixths of one, seconds in the line for a sixth; how often it has to be brought down in the second phase
const HP = { carry: 700, plain: 1050 }, SHARE = .5;      // health of the second and the third phase; the share one opening may take
export const TIME = { hang: .9, swing: .92, hunt: .64, draw: 1, drop: .3, low: 2.4, haul: 1.1, wind: .75, wipe: .6, load: .9, throw: .5, reel: 1.6, take: 3.4, rip: 2.2, fall: .7, open: 6, climb: 1.8, crash: 1.5, rise: 1.3, gallop: 2.6, rear: .8, pound: .45, tired: 1.9, dying: 4, glare: 3.2 };
export const ACTS = ['hang', 'swing', 'draw', 'drop', 'low', 'haul', 'wind', 'wipe', 'load', 'throw', 'reel', 'take', 'rip', 'fall', 'open', 'climb', 'crash', 'rise', 'gallop', 'rear', 'pound', 'tired', 'dying', 'glare'];
export const BLOWS = { slam: 58, near: 1.9, far: 4.2, wipe: 38, salt: 34, saltFar: 1.7, ray: 17, every: .25, ram: 62, pound: 55 };
const RAY = { speed: 3.7, fast: 4.5, wide: .42, blink: 1.1, shy: 6.5, cut: .7, reach: 7 }, MIND = 6, STEP = .34, HAND = 1.75;   // metres a second its spot of light goes; seconds a few hits on the lamp turn it away, and until that works again; seconds on a post until its seal has melted; metres from a vat whose fall takes its hold; seconds after which it looks for somebody else; how long a gallop's half is, how far ahead the fists are put
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), smooth = t => t * t * (3 - 2 * t), v3 = (x = 0, y = 0, z = 0) => ({ x, y, z }), mix = (a, b, k) => v3(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k));

export class Keeper extends Machine {
  id = KEEPER; from = { id: KEEPER }; boss = true; shape = { r: BODY.r, from: -BODY.tall, to: BODY.tall, mid: 0 }; height = 0;
  act = 'hang'; t = 0; phase = 1; armour = PLATES * SIXTHS; heat = 0; hot = 0; tick = 0; rage = 0; mind = 0; prey = null; plan = []; count = 0; blind = 0; opened = 0; lost = 0; done = new Set(); salts = []; broken = []; since = 0; clearAt = 0; sag = 0; sagging = 0; stride = 0; lean = 0;
  constructor(place, phase = 1) {
    super(); this.place = place; this.phase = phase; const { xs, vs, y } = place, i = xs.length >> 1, a = this.hold(i - 1, vs.length - 2), b = this.hold(i, vs.length - 2); this.hands = [{ ...a }, { ...b }]; this.free = 0; this.holds = [[i - 1, vs.length - 2], [i, vs.length - 2]]; this.reach = BODY.arm; this.yaw = Math.PI; this.p = v3((a.x + b.x) / 2, y - this.hang(1.1), a.z); this.look = v3(place.x, 0, -place.v); this.spot = { ...this.look }; this.hp = HP.carry; if (phase === 3) this.floor(true);
  }
  hold(i, j) { const { xs, vs, y } = this.place; return v3(xs[i], y, -vs[j]); }
  /* how far below its hands the middle of the body hangs, the hands being this far to the side of it */
  hang(side) { const s = Math.max(0, side - BODY.shoulder); return Math.sqrt(Math.max(.2, this.reach ** 2 - s * s)) + BODY.up; }
  get middle() { return this.p; }
  get carrying() { return this.phase === 2 && !['fall', 'open', 'climb', 'take', 'rip', 'reel', 'crash', 'dying'].includes(this.act); }
  get lamp() { const s = Math.sin(this.yaw), c = -Math.cos(this.yaw); return v3(this.p.x + s * .95, this.p.y - .25, this.p.z + c * .95); }
  get isLow() { return ['drop', 'low', 'reel', 'open', 'fall', 'crash'].includes(this.act) || this.phase === 3; }
  enter(act) { this.act = act; this.t = 0; this.did = false; }
  dudFor() { return this.phase === 1 && this.armour > 0 || this.phase === 2 && this.act !== 'open' && !this.carrying; }
  /* bullets. First phase: only what lies bare between lost plates, and never to the end; second: its lamp, and all of it while it lies open; third: plainly */
  struck({ n, by, blast }) {
    if (this.dead > 0 || this.act === 'dying') return; if (this.phase === 1) return; if (this.phase === 2) { if (this.act === 'open') { const cap = HP.carry * SHARE - this.took; const k = Math.min(cap, n * (blast ? .7 : 1)); this.took += k; this.hp -= k; if (this.took >= HP.carry * SHARE - .5) this.shut = true; } else if (this.carrying && by && this.since > this.clearAt && this.sees(by)) { this.dazzle = (this.dazzle || 0) + n; if (this.dazzle > 60) { this.dazzle = 0; this.blind = RAY.blink; this.clearAt = this.since + RAY.shy; } } return; }
    this.hp -= n * (blast ? .7 : this.act === 'tired' ? 1.25 : 1); if (this.hp <= 0) { this.hp = 1; this.enter('dying'); this.final = true; }
  }
  sees(q) { return clear(this.lamp, v3(q.p.x, q.p.y + q.tall * .7, q.p.z)); }

  /* w: { preys, rand(), burning(p, r, low, high): is the line on it, noise(name, at, loud, reach), quake(at, force), hit(prey, n, dir), take(): the mirror is gone from its foot, phase(n), cut(i): a vat comes down, vats: which still hang, beaten(this) } */
  step(h, k, w) {
    if (this.dead > 0) { this.dead -= h; if (this.beaten) { this.beaten = false; w.beaten(this); } return; } this.t += h; this.since += h; this.mind -= h; this.blind = Math.max(0, this.blind - h); this.hot = Math.max(0, this.hot - h * .5); this.sagging += (-this.sag * 90 - this.sagging * 9) * h; this.sag += this.sagging * h;
    const up = w.preys.filter(q => q.down <= 0); if (!up.includes(this.prey) || this.mind <= 0) { this.mind = MIND * (.8 + .4 * w.rand()); const other = up.filter(q => q !== this.prey); this.prey = other.length && w.rand() < .65 ? other[Math.floor(w.rand() * other.length)] : up[0] || null; } if (this.prey) this.look = { ...this.prey.p };
    this[`do_${this.act}`](h, w); if (this.phase === 1) this.burn(h, w); if (this.phase === 2) this.shine(h, w); this.fly(h, w); this.fit();
  }
  fit() { this.shape.r = this.phase === 3 ? 1.15 : BODY.r; }
  turn(h, to, rate) { const off = wrap(Math.atan2(to.x - this.p.x, this.p.z - to.z) - this.yaw); this.yaw = wrap(this.yaw + clamp(off, -rate * h, rate * h)); return off; }

  /* ---- hanging ---- */
  settle(h) { const [a, b] = this.hands, m = v3((a.x + b.x) / 2, 0, (a.z + b.z) / 2), want = this.place.y - this.hang(flat(a, b) / 2) + this.sag; this.p.x = ease(this.p.x, m.x, 7, h); this.p.z = ease(this.p.z, m.z, 7, h); this.p.y = ease(this.p.y, want, this.reaching ? 45 : 9, h); this.lean = ease(this.lean, 0, 5, h); }
  do_hang(h, w) { this.reach = ease(this.reach, BODY.arm, 5, h); this.settle(h); this.turn(h, this.look, 1.8); if (this.t > TIME.hang * (this.phase === 2 ? .35 : this.rage ? .5 : 1)) this.choose(w); }
  /* where its middle would hang with both hands on neighbouring holds; which pair is nearest to a point */
  pair(q) { const { xs, vs } = this.place; let best = null, far = Infinity; for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j < vs.length; j++) { const d = Math.hypot((xs[i] + xs[i + 1]) / 2 - q.x, vs[j] + q.z); if (d < far) { far = d; best = [i, j]; } } return best; }
  /* the next hold for the free hand: past the other one, towards the goal, never more than two squares off */
  next(goal) {
    const { xs, vs } = this.place, [i, j] = this.holds[1 - this.free], mine = this.holds[this.free]; let best = null, score = Infinity;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = i + a, y = j + b; if (!a && !b || Math.hypot(a, b) > 2.1 || x < 0 || y < 0 || x >= xs.length || y >= vs.length || x === mine[0] && y === mine[1] || this.gone?.(x, y)) continue; const m = v3((xs[x] + xs[i]) / 2, 0, -(vs[y] + vs[j]) / 2), s = flat(m, goal) + (Math.abs(a) + Math.abs(b) === 1 ? .35 : 0) + (Math.hypot(a, b) > 1.9 ? 0 : .1); if (s < score) { score = s; best = [x, y]; } } return best;
  }
  choose(w) {
    if (!this.prey) { this.go(w, v3(this.place.x, 0, -this.place.v)); return; } const d = flat(this.p, this.prey.p); this.count++;
    if (this.phase === 1) { if (d < 2.1) { this.enter('draw'); w.noise('servo', this.p, 1.6, 34); return; } if (this.count > 3 && d > 6 && d < 16 && w.rand() < .55 && this.sees(this.prey)) { this.count = 0; this.enter('load'); w.noise('hydraulic', this.p, 1.2, 30); return; } if (this.count > 2 && d < 5 && w.rand() < .4) { this.count = 0; this.enter('wind'); w.noise('sweep', this.p, 1.3, 30); return; } this.go(w, this.prey.p); return; }
    /* with the light it keeps away and goes round whoever it is after */
    if (this.count % 3 === 0 && d < 12) { this.enter('glare'); return; } const a = Math.atan2(this.p.x - this.prey.p.x, this.prey.p.z - this.p.z) + (this.side ??= w.rand() < .5 ? -1 : 1) * .7, goal = v3(clamp(this.prey.p.x + Math.sin(a) * 7.5, this.place.x0 + 3, this.place.x1 - 3), 0, clamp(this.prey.p.z - Math.cos(a) * 7.5, -this.place.v1 + 3, -this.place.v0 - 3)); if (w.rand() < .12) this.side = -this.side; this.go(w, goal);
  }
  /* it hangs still and burns */
  do_glare(h) { this.reach = ease(this.reach, BODY.arm + .5, 4, h); this.settle(h); this.turn(h, this.spot, 2.2); if (this.t > TIME.glare) this.enter('hang'); }
  go(w, goal) { const to = this.next(goal); if (!to) { this.enter('hang'); return; } const pivot = this.hands[1 - this.free]; this.leg = { from: { ...this.hands[this.free] }, to: this.hold(...to), cell: to, start: { ...this.p }, pivot, time: this.phase === 2 || this.rage ? TIME.hunt : lerp(TIME.hunt, TIME.swing, clamp(1 - flat(this.p, goal) / 9, 0, 1)) }; this.enter('swing'); w.noise('servo', this.p, .7, 22); }
  /* one hold to the next: the body on an arc about the hand that keeps its hold, quick at the bottom, its lower end behind and then ahead */
  do_swing(h, w) {
    const { leg, place } = this, k = Math.min(1, this.t / leg.time), s = lerp(k, .5 - .5 * Math.cos(Math.PI * k), .62), end = mix(leg.pivot, leg.to, .5), m = mix(leg.start, end, s); this.reach = ease(this.reach, BODY.arm, 5, h);
    const off = flat(m, leg.pivot), deep = Math.sqrt(Math.max(.3, (this.reach + BODY.up) ** 2 - off * off)); this.p.x = m.x; this.p.z = m.z; this.p.y = ease(this.p.y, place.y - deep + this.sag, 16, h); this.lean = ease(this.lean, Math.sin(Math.PI * 2 * (k - .12)) * .34, 12, h);   // its lower end drags behind and then runs ahead
    const q = mix(leg.from, leg.to, smooth(clamp((k - .06) / .88, 0, 1))), dip = Math.sin(Math.PI * clamp((k - .06) / .88, 0, 1)); this.hands[this.free] = v3(q.x, q.y - dip * 2.3, q.z); this.turn(h, k < .6 ? leg.to : this.look, 3.2);
    if (k >= 1) { this.hands[this.free] = { ...leg.to }; this.holds[this.free] = leg.cell; this.free = 1 - this.free; this.sagging = -1.7; w.noise('grab', leg.to, 1.3, 34); w.quake(this.p, .12); this.enter('hang'); const near = this.prey && flat(this.p, this.prey.p) < 2.1; if (this.phase === 1 && near || this.phase === 2) this.t = TIME.hang * .3; else this.t = TIME.hang * (this.prey ? .82 : .2); }
  }
  /* the slam: it stops, draws itself up, and comes down on both fists; then it hangs low until its arms have it up again */
  do_draw(h) { this.reach = ease(this.reach, BODY.short, 4.5, h); this.settle(h); if (this.t < TIME.draw * .7) this.turn(h, this.look, 2.4); if (this.t > TIME.draw) this.enter('drop'); }
  do_drop(h, w) { this.reaching = true; const k = Math.min(1, this.t / TIME.drop); this.reach = lerp(BODY.short, BODY.low, k * k); this.settle(h); if (k >= 1) { this.reaching = false; w.noise('slam', this.p, 1.9, 44); w.quake(this.p, .9); this.blow(w, BLOWS.near, BLOWS.far, BLOWS.slam); this.enter('low'); } }
  do_low(h) { this.reach = BODY.low; this.settle(h); this.turn(h, this.look, .7); if (this.t > TIME.low) this.enter('haul'); }
  do_haul(h) { this.reaching = true; this.reach = lerp(BODY.low, BODY.arm, smooth(Math.min(1, this.t / TIME.haul))); this.settle(h); if (this.t > TIME.haul) { this.reaching = false; this.enter('hang'); } }
  blow(w, near, far, n) { for (const q of w.preys) if (q.down <= 0 && q.p.y < 2) { const d = flat(q.p, this.p); if (d < far) { const l = d || 1; w.hit(q, Math.round(n * clamp((far - d) / (far - near), 0, 1)), v3((q.p.x - this.p.x) / l, 0, (q.p.z - this.p.z) / l)); } } }
  /* the brush: let down on one long arm and drawn across the floor before it */
  do_wind(h) { this.reach = ease(this.reach, BODY.arm + 1.4, 4, h); this.settle(h); this.turn(h, this.look, 1.5); if (this.t > TIME.wind) { this.arc = this.yaw; this.hitBy = new Set(); this.enter('wipe'); } }
  do_wipe(h, w) { this.settle(h); const k = Math.min(1, this.t / TIME.wipe), a = this.arc + lerp(-1.1, 1.1, k), x = this.p.x + Math.sin(a) * 3, z = this.p.z - Math.cos(a) * 3; this.wiping = k; for (const q of w.preys) if (q.down <= 0 && !this.hitBy.has(q) && q.p.y < 1 && q.tall > .95) { const dx = q.p.x - this.p.x, dz = q.p.z - this.p.z, d = Math.hypot(dx, dz); if (d < 4.4 && Math.abs(wrap(Math.atan2(dx, -dz) - a)) < .35 && d > .5 && Math.hypot(q.p.x - x, q.p.z - z) < 2.2) { this.hitBy.add(q); w.hit(q, BLOWS.wipe, v3(Math.cos(a), 0, Math.sin(a))); } } if (k >= 1) this.enter('hang'); }   // one slides under it
  /* three lumps of glowing salt; where they come down is marked before */
  do_load(h) { this.settle(h); this.turn(h, this.look, 2.6); if (this.t > TIME.load) this.enter('throw'); }
  do_throw(h, w) { this.settle(h); if (!this.did) { this.did = true; const q = this.prey; if (q) for (let i = 0; i < 3; i++) { const s = i - 1, lead = .55 + i * .15, to = v3(q.p.x + (q.v?.x || 0) * lead * (i ? 1 : 0) + s * 1.2 * (w.rand() - .2), 0, q.p.z + (q.v?.z || 0) * lead * (i ? 1 : 0) + s * 1.1 * (w.rand() - .2)); this.salts.push({ from: this.lamp, to, t: 0, time: .95 + i * .22 }); } w.noise('servo', this.p, 1.5, 34); } if (this.t > TIME.throw) this.enter('hang'); }
  fly(h, w) { for (const s of this.salts) { s.t += h; if (s.t >= s.time) { s.over = true; w.noise('break', s.to, .9, 26); w.quake(s.to, .2); for (const q of w.preys) if (q.down <= 0 && q.p.y < 2) { const d = flat(q.p, s.to); if (d < BLOWS.saltFar) { const l = d || 1; w.hit(q, BLOWS.salt, v3((q.p.x - s.to.x) / l, 0, (q.p.z - s.to.z) / l)); } } } } if (this.salts.some(s => s.over)) this.salts = this.salts.filter(s => !s.over); }

  /* ---- 1: the line on its plates ---- */
  burn(h, w) {
    if (this.act === 'take' || !w.burning(this.p, BODY.r * .85, this.p.y - BODY.tall, this.p.y + BODY.tall)) return; this.hot = Math.min(1, this.hot + h * 1.6); this.heat += h; if (this.heat < NEED) return; this.heat -= NEED; this.armour--; w.noise('hiss', this.p, 1, 28);
    if (this.armour % SIXTHS === 0) { w.noise('break', this.p, 1.6, 40); w.quake(this.p, .5); this.rage = PLATES - this.armour / SIXTHS; this.broken.push(this.rage); if (this.armour <= 0) { this.armour = 0; this.enter('take'); w.noise('howl', this.p, 2, 60); } else this.enter('reel'); }
  }
  do_reel(h) { this.settle(h); this.yaw = wrap(this.yaw + Math.sin(this.t * 17) * 1.4 * h); if (this.t > TIME.reel) this.enter('haul'); }

  /* ---- 2: it carries the light ---- */
  do_take(h, w) {   // to the middle, hand over hand if it must, and down to the mirror
    const m = v3(this.place.x, 0, -this.place.v); if (flat(this.p, m) > 1.3 && this.t < TIME.take) { this.reach = ease(this.reach, BODY.arm, 4, h); const d = flat(this.p, m), s = Math.min(1, 5 * h / d); for (const q of this.hands) { q.x = lerp(q.x, m.x + (q === this.hands[0] ? -1.1 : 1.1), s); q.z = lerp(q.z, m.z, s); q.y = this.place.y; } this.p.x = lerp(this.p.x, m.x, s); this.p.z = lerp(this.p.z, m.z, s); this.settle(h); return; }
    const [i, j] = this.pair(m); this.holds = [[i, j], [i + 1, j]]; this.hands = this.holds.map(q => this.hold(...q)); this.enter('rip');
  }
  do_rip(h, w) { const k = this.t / TIME.rip; this.reaching = true; this.reach = lerp(BODY.arm, BODY.low - .5, smooth(clamp(k / .35, 0, 1)) * (1 - smooth(clamp((k - .7) / .3, 0, 1)))); this.settle(h); if (k > .5 && !this.did) { this.did = true; w.noise('break', this.p, 2, 60); w.quake(this.p, 1); w.take(); } if (k >= 1) { this.reaching = false; this.phase = 2; this.hp = HP.carry; this.spot = v3(this.p.x, 0, this.p.z); this.lost = 0; w.phase(2); this.enter('hang'); } }
  /* its spot of light goes after somebody at the pace of a quick walk; what it meets on the way it burns, the posts of the vats too */
  shine(h, w) {
    if (!this.carrying) { this.chain = null; return; } const q = this.prey, to = this.blind ? v3(this.p.x + Math.sin(this.since * 5) * 6, 0, this.p.z + Math.cos(this.since * 4) * 6) : q ? v3(q.p.x, 0, q.p.z) : this.spot, d = flat(to, this.spot), v = (this.blind ? 9 : this.opened ? RAY.fast : RAY.speed) * h; if (d > .01) { const s = Math.min(1, v / d); this.spot.x += (to.x - this.spot.x) * s; this.spot.z += (to.z - this.spot.z) * s; }
    const ray = this.ray; if ((this.tick += h) >= BLOWS.every) { this.tick = 0; for (const p of w.preys) if (p.down <= 0 && onRay(ray, p.p, p.tall)) w.hit(p, BLOWS.ray, v3(), true); }
    let i = -1; w.vats.forEach((hangs, n) => { if (hangs && i < 0 && crosses(ray, this.place.vats[n])) i = n; }); if (i < 0 || this.chain?.i !== i) { this.chain = i < 0 ? null : { i, t: 0 }; return; } if ((this.chain.t += h) < RAY.cut) return; const vat = this.place.vats[i]; this.chain = null; w.cut(i); w.quake(v3(vat.x, 0, -vat.v), .8); if (Math.hypot(this.p.x - vat.x, this.p.z + vat.v) < RAY.reach) { this.took = 0; this.shut = false; this.fallFrom = this.p.y; this.enter('fall'); }
  }
  get ray() { return rayOf(this.lamp, this.spot); }
  do_fall(h, w) { const k = Math.min(1, this.t / TIME.fall), g = 1 - k * k; this.p.y = lerp(1.05, this.fallFrom ?? this.p.y, g); this.lean = ease(this.lean, 1.2, 6, h); this.hands.forEach((q, i) => { const s = i ? 1 : -1, y = this.yaw; q.x = ease(q.x, this.p.x + Math.cos(y) * s * 1.9, 9, h); q.z = ease(q.z, this.p.z + Math.sin(y) * s * 1.9, 9, h); q.y = Math.max(.25, lerp(.25, q.y, g)); }); if (k >= 1) { w.noise('crash', this.p, 2, 60); w.quake(this.p, 1.1); this.blow(w, 1, 2.4, 40); this.opened++; this.enter('open'); } }
  do_open(h, w) { this.p.y = ease(this.p.y, 1.05, 10, h); if (this.t > TIME.open || this.shut) { this.shut = false; if (this.opened >= RAYS && this.hp <= HP.carry * (1 - SHARE) + 1 || this.opened >= RAYS + 2) { this.enter('crash'); w.noise('howl', this.p, 2, 60); w.phase(3); return; } const [i, j] = this.pair(this.p); this.holds = [[i, j], [i + 1, j]]; this.up0 = this.hands.map(q => ({ ...q })); this.enter('climb'); w.noise('servo', this.p, 1.6, 40); } }
  do_climb(h) { const k = Math.min(1, this.t / TIME.climb); this.lean = ease(this.lean, 0, 4, h); this.hands.forEach((q, i) => { Object.assign(q, mix(this.up0[i], this.hold(...this.holds[i]), smooth(clamp(k * 2.4 - i * .3, 0, 1)))); }); const top = v3((this.hands[0].x + this.hands[1].x) / 2, this.place.y - BODY.arm - BODY.up, (this.hands[0].z + this.hands[1].z) / 2), s = smooth(clamp(k * 1.8 - .8, 0, 1)); this.p.y = lerp(1.05, top.y, s); this.p.x = ease(this.p.x, top.x, 3 * s, h); this.p.z = ease(this.p.z, top.z, 3 * s, h); if (k >= 1) { this.reach = BODY.arm; this.spot = v3(this.p.x, 0, this.p.z); this.enter('hang'); } }

  /* ---- 3: on the floor ---- */
  floor(now = false) { this.phase = 3; this.hp = HP.plain; if (now) { this.p.y = 1.75; this.hands = [-1, 1].map(s => v3(this.p.x + s * 1.5, 0, this.p.z - .8)); } this.enter('rise'); }
  do_crash(h) { this.p.y = ease(this.p.y, 1.05, 8, h); if (this.t > TIME.crash) this.floor(); }
  do_rise(h) { this.plant(h, .4); this.p.y = ease(this.p.y, 1.75, 4, h); if (this.t > TIME.rise) this.enter(this.prey && flat(this.p, this.prey.p) < 4 ? 'rear' : 'gallop'); }
  /* where the fists belong when it stands: ahead and to both sides */
  fist(s, far = .9) { const a = Math.sin(this.yaw), c = -Math.cos(this.yaw); return v3(this.p.x + a * far - c * s * 1.35, 0, this.p.z + c * far + a * s * 1.35); }
  plant(h, quick) { this.hands.forEach((q, i) => { const to = this.fist(i ? 1 : -1); q.x = ease(q.x, to.x, 6 / quick * .4, h); q.z = ease(q.z, to.z, 6 / quick * .4, h); q.y = ease(q.y, .0, 9, h); }); }
  /* a gallop: both fists go down ahead (heard and felt), the body is drawn past them, they come after. It turns only while they are in the air */
  do_gallop(h, w) {
    if (!this.did) { this.did = true; this.stride = 0; this.ran = new Set(); this.speed = 0; } const goal = this.prey?.p || v3(this.place.x, 0, -this.place.v), air = this.stride < STEP, off = air ? this.turn(h, goal, 2.5) : wrap(Math.atan2(goal.x - this.p.x, this.p.z - goal.z) - this.yaw), want = Math.abs(off) > 1.3 ? 1.6 : 8.2; this.speed = ease(this.speed, want, 2.4, h);
    const a = Math.sin(this.yaw), c = -Math.cos(this.yaw), pull = air ? .72 : 1.28, x = this.p.x + a * this.speed * pull * h, z = this.p.z + c * this.speed * pull * h; this.stride += h; const far = cast(this.p.x, 1, this.p.z, a, 0, c, 3); if (far < 1.7) { if (this.speed > 5) { w.noise('crash', this.p, 1.8, 50); w.quake(this.p, 1); this.enter('tired'); return; } this.yaw = wrap(this.yaw + (off >= 0 ? 2 : -2) * h); this.speed = 1; } else { this.p.x = clamp(x, this.place.x0 + 1.3, this.place.x1 - 1.3); this.p.z = clamp(z, -this.place.v1 + 1.3, -this.place.v0 - 1.3); }
    if (air) { const k = this.stride / STEP; if (!this.lift) this.lift = this.hands.map(q => ({ ...q })); this.hands.forEach((q, i) => { const to = this.fist(i ? 1 : -1, HAND); Object.assign(q, mix(this.lift[i], to, smooth(k))); q.y = Math.sin(Math.PI * k) * .75; }); this.p.y = 1.75 + Math.sin(Math.PI * k) * .16; this.lean = ease(this.lean, -.2, 9, h); } else { if (this.lift) { this.lift = null; w.noise('stomp', this.p, 1.3, 40); w.quake(this.p, .35); } this.hands.forEach(q => { q.y = 0; }); this.p.y = 1.75 - Math.sin(Math.PI * (this.stride - STEP) / STEP) * .2; this.lean = ease(this.lean, .24, 9, h); if (this.stride > STEP * 2) this.stride = 0; }
    if (this.speed > 4) for (const q of w.preys) if (q.down <= 0 && !this.ran.has(q) && q.p.y < 2 && flat(q.p, this.p) < 1.75 && (q.p.x - this.p.x) * a + (q.p.z - this.p.z) * c > -.3) { this.ran.add(q); w.hit(q, BLOWS.ram, v3(a, 0, c)); } if (this.prey && flat(this.p, this.prey.p) < 3 && this.speed < 5 || this.t > TIME.gallop * 1.6) this.enter(this.t > TIME.gallop * 1.6 ? 'tired' : 'rear');
  }
  do_rear(h, w) { this.lift = null; if (!this.did) { this.did = true; w.noise('hydraulic', this.p, 1.5, 34); } this.turn(h, this.look, this.t < TIME.rear * .6 ? 2.2 : 0); this.lean = ease(this.lean, -.55, 6, h); this.p.y = ease(this.p.y, 2.15, 6, h); this.hands.forEach((q, i) => { const to = this.fist(i ? 1 : -1, .7); q.x = ease(q.x, to.x, 8, h); q.z = ease(q.z, to.z, 8, h); q.y = ease(q.y, 3.7, 6, h); }); if (this.t > TIME.rear) this.enter('pound'); }
  do_pound(h, w) { const k = Math.min(1, this.t / .2); this.hands.forEach((q, i) => { const to = this.fist(i ? 1 : -1, 1.8); q.x = ease(q.x, to.x, 14, h); q.z = ease(q.z, to.z, 14, h); q.y = lerp(3.7, 0, k * k); }); this.p.y = ease(this.p.y, 1.5, 12, h); this.lean = ease(this.lean, .4, 14, h); if (k >= 1 && !this.did) { this.did = true; const a = Math.sin(this.yaw), c = -Math.cos(this.yaw), me = this.p; this.p = v3(me.x + a * 1.8, me.y, me.z + c * 1.8); this.blow(w, 1.6, 3.6, BLOWS.pound); w.noise('slam', this.p, 1.7, 44); w.quake(this.p, .8); this.p = me; } if (this.t > TIME.pound) { this.pounds = (this.pounds || 0) + 1; if (this.pounds % 3 === 0) this.enter('tired'); else this.enter(this.prey && flat(this.p, this.prey.p) < 4 ? 'rear' : 'gallop'); } }
  do_tired(h, w) { this.lift = null; if (!this.did) { this.did = true; w.noise('hiss', this.p, 1.3, 34); } this.plant(h, .6); this.p.y = ease(this.p.y, 1.35, 5, h); this.lean = ease(this.lean, .3, 4, h); if (this.t > TIME.tired) this.enter('gallop'); }
  do_dying(h, w) { const k = this.t / TIME.dying; if (this.final) { this.final = false; w.noise('dying', this.p, 2, 60); } this.p.y = lerp(1.6, .95, smooth(clamp(k * 1.6, 0, 1))); this.lean = ease(this.lean, .9, 1.5, h); this.yaw = wrap(this.yaw + Math.sin(this.t * 9) * (1 - Math.min(1, k)) * h); if (k >= 1) { this.dead = .01; this.down = 1; this.beaten = true; } }

  /* ---- to the other machine: everything the picture needs, and what hurts there ---- */
  pack() { const r = v => Math.round(v * 1000) / 1000, [a, b] = this.hands, s = this.salts.slice(0, 6); return [r(this.p.x), r(this.p.y), r(this.p.z), r(this.yaw), r(this.lean), ACTS.indexOf(this.act), r(this.t), this.phase, this.armour, r(this.hot), Math.ceil(this.hp), r(a.x), r(a.y), r(a.z), r(b.x), r(b.y), r(b.z), r(this.spot.x), r(this.spot.z), +(this.blind > 0), r(this.reach), s.length, ...s.flatMap(q => [r(q.from.x), r(q.from.y), r(q.from.z), r(q.to.x), r(q.to.z), r(q.t), r(q.time)])]; }
  show(a, b, k) {
    const ok = q => Array.isArray(q) && q.length >= 22 && q.length === 22 + q[21] * 7 && !!ACTS[q[5]] && [1, 2, 3].includes(q[7]); if (!ok(b)) return false; if (!ok(a) || Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 5) a = b; const f = i => lerp(a[i], b[i], k);
    this.p = v3(f(0), f(1), f(2)); this.yaw = wrap(a[3] + wrap(b[3] - a[3]) * k); this.lean = f(4); this.act = ACTS[b[5]]; this.t = b[5] === a[5] ? f(6) : b[6]; this.phase = b[7]; this.armour = b[8]; this.hot = f(9); this.hp = b[10]; this.hands = [v3(f(11), f(12), f(13)), v3(f(14), f(15), f(16))]; this.spot = v3(f(17), 0, f(18)); this.blind = b[19]; this.reach = f(20); this.salts = Array.from({ length: b[21] }, (_, i) => { const [x, y, z, tx, tz, t, time] = b.slice(22 + i * 7, 29 + i * 7); return { from: v3(x, y, z), to: v3(tx, 0, tz), t, time: Math.max(.1, time) }; }); this.fit(); return true;
  }
}
/* the light it throws: from its lamp towards its spot on the floor, until something solid */
export function rayOf(from, spot) { const x = spot.x - from.x, y = spot.y + .1 - from.y, z = spot.z - from.z, l = Math.hypot(x, y, z) || 1, dir = v3(x / l, y / l, z / l); return { from, dir, far: cast(from.x, from.y, from.z, dir.x, dir.y, dir.z, l + 2) }; }
/* does it go through this body? */
export function onRay({ from, dir, far }, p, tall) { for (const y of [.25, .6, .9]) { const q = v3(p.x - from.x, p.y + tall * y - from.y, p.z - from.z), s = q.x * dir.x + q.y * dir.y + q.z * dir.z; if (s > 0 && s < far + .3 && Math.hypot(q.x - dir.x * s, q.y - dir.y * s, q.z - dir.z * s) < RAY.wide + .2) return true; } return false; }
/* does it go through the post on the floor that holds the rope of this vat? */
function crosses({ from, dir, far }, vat) { const l = Math.hypot(dir.x, dir.z); if (l < .05) return false; const s = ((vat.x - from.x) * dir.x + (-vat.v - from.z) * dir.z) / (l * l), y = from.y + dir.y * s; return s > 0 && s < far + .6 && y < 2 && Math.hypot(from.x + dir.x * s - vat.x, from.z + dir.z * s + vat.v) < .6; }
