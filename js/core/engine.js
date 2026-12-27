/* One run of the game without any picture or sound: player, enemy, camera, reticle.
   frame(dt, input) may be called at any rate; inside, time goes in equal steps of 1/240 s.
   The mode gets step(h, pressed) after everybody has moved and never touches the drawing. `claim(input)`: a mode with something open on the
   screen keeps everything the pad says for itself, and the game gets what it returns. */
import { Player, OUT, cameraOf, follow, spreadOf } from './player.js';
import { cast, clear, setCover, setLevel } from './world.js';
import { veiled } from './smoke.js';
import { lookRate, deadzone } from './stick.js';
import { club } from './melee.js';
import { clamp, lerp, wrap, RAD } from './util.js';

export const STEP = 1 / 240;
/* The way of a bullet. Under a roof and on its first FREE metres it is there at once; under the open sky (`level.sky`) every metre beyond that takes
   time, by the `speed` of the gun, so far away one has to aim ahead of whoever runs. From there on it falls as well (the owner's
   wish): the reticle is true up to FREE metres, farther away one aims higher. DROP: metres a second squared, about the gravity of a jump and twice that of
   the earth, or in a yard of 60 m nobody would see it. LONG: where a bullet is lost; BACK: metres before a step of it from where that step is looked at */
export const FREE = 20, DROP = 20; const LONG = 120, BACK = .5;
const LOOK_UP = 62 * RAD, LOOK_DOWN = -58 * RAD;

export class Engine {
  constructor(settings) { setCover(null); setLevel(null); this.level = null; this.foes = null; this.flock = null; this.s = settings; this.player = new Player(); this.enemy = null; this.mode = null; this.left = 0; this.events = []; this.tolerance = .4; this.on = false; this.valid = false; this.bullets = []; this.snap(); }
  emit = (name, data) => { this.events.push({ name, ...data }); };
  snap() { const { p, eye, dip, ads, side, punch, wide } = this.player, e = this.enemy, reach = this.player.reach; this.prev = { p: { ...p }, eye, dip, ads, side, wide, punch: { ...punch }, reach: reach && { ...reach }, e: e && { ...e.p }, ref: e }; for (const f of this.foes || this.flock || []) f.was = { ...f.p }; }
  /* for a mode with a place of its own and several enemies (`foes`) instead of one */
  enter(level) { this.level = level; this.foes = []; this.bullets = []; setLevel(level); this.snap(); }
  /* `flock`: several balls in the pool, for a mode that wants more than one target there; `enemy` is then the one the reticle is on or nearest to */
  face(yaw) { this.facing = yaw; }

  frame(dt, input) {
    setLevel(this.level); const P = this.player, dead = P.down > 0;
    input = this.mode?.claim?.(input) || input; this.input = input; const rate = dead || this.mode?.heal?.still ? { yaw: 0, pitch: 0 } : lookRate(input.rx, input.ry, this.s, P.ads);
    const y0 = P.yaw, p0 = P.pitch, y1 = y0 + rate.yaw * dt, p1 = clamp(p0 + rate.pitch * dt, LOOK_DOWN, LOOK_UP); let up = 0;
    const m = deadzone(input.lx, input.ly, this.s.deadLeft), move = { x: m.x, y: m.y, held: input.held, pressed: input.pressed };
    this.moving = m.m > .3; this.left += dt; this.shift = 0;
    const n = Math.floor(this.left / STEP + 1e-9); this.left = Math.max(0, this.left - n * STEP);
    if (!n && input.pressed.length) this.late = [...(this.late || []), ...input.pressed];   // a very fast screen: keep the press for the next step
    for (let i = 1; i <= n; i++) {
      this.snap(); P.yaw = lerp(y0, y1, i / n) + this.shift; P.pitch = clamp(lerp(p0, p1, i / n) + up, LOOK_DOWN, LOOK_UP);
      if (i === 1 && this.late) { move.pressed = [...this.late, ...move.pressed]; this.late = null; }
      this.step(STEP, move); move.pressed = []; up += P.lift; P.lift = 0;   // a kick that stays
    }
    P.yaw = wrap(y1 + this.shift); P.pitch = clamp(p1 + up, LOOK_DOWN, LOOK_UP); if (this.facing !== undefined) { P.yaw = P.body = this.facing; P.pitch = 0; this.facing = undefined; }
  }
  step(h, input) {
    const P = this.player, alive = P.down <= 0, side = P.side, shot = P.step(h, this.mode?.before?.(input) || input, this.emit); club(this);
    /* crossing to the other shoulder keeps the reticle on the point it was on, or the button would throw the aim off by itself */
    if (P.side !== side) { this.focus ||= Math.max(2, this.depth() - this.cam.far); this.shift -= (P.side - side) * (this.level ? this.level.camera.shoulder : OUT) * (P.reach?.side ?? 1) / this.focus; } else this.focus = 0;
    if (this.flock) for (const e of this.flock) e.step(h, this.mode.tune, this.player.p); else if (this.enemy && !this.foes) this.enemy.step(h, this.mode.tune, this.player.p);
    const room = this.level?.camera; if (room) follow(P, cast, room, h);
    this.cam = cameraOf(this.player, cast, room); this.foes ? this.lookAll() : this.flock ? this.lookFlock() : this.look(); if (this.on && !this.level) P.quiet = 0;   // on a target the gun stays up; not in a building, where that would tell of somebody unseen
    if (shot) { this.shoot(); P.recoil(); }
    if (this.bullets.length) this.flying(h);
    this.mode?.step(h, alive ? P.heard : []);   // a double press of crouch arrives as `roll`
  }
  depth() { const c = this.cam, e = this.enemy; if (this.valid && this.gap < 3) return Math.max(3, Math.hypot(e.p.x - c.x, e.p.z - c.z)); return clamp(cast(c.x, c.y, c.z, c.f.x, c.f.y, c.f.z, 14), 3, 14); }
  /* is the reticle on the target? `tolerance` metres of forgiveness around the body */
  look() {
    const e = this.enemy; this.valid = !!e && e.dead <= 0 && this.player.down <= 0; this.on = false; if (!this.valid) return;
    const c = this.cam, d = rayToPost(c, c.f, e.p.x, e.p.y + e.shape.from, e.p.y + e.shape.to, e.p.z), bx = e.p.x - c.x, by = e.p.y + e.shape.mid - c.y, bz = e.p.z - c.z, L = Math.hypot(bx, by, bz);
    if (cast(c.x, c.y, c.z, bx / L, by / L, bz / L, L, 0, false) < L - .6) { this.valid = false; return; }
    this.gap = d; this.on = d < e.shape.r + this.tolerance;
  }
  /* the same for a flock: the ball the reticle is on, else the one in sight nearest to it */
  lookFlock() {
    const c = this.cam, up = this.player.down <= 0; let best = null, score = Infinity; this.on = this.valid = false;
    for (const e of this.flock) {
      if (e.dead > 0) continue; const { p } = e, d = rayToPost(c, c.f, p.x, p.y, p.y, p.z), seen = clear(c, p), on = up && this.onRay(e, c.f), s = on ? Math.hypot(p.x - c.x, p.z - c.z) - 1000 : seen ? d : d + 1000;
      if (s < score) { score = s; best = e; this.gap = d; this.on = on; this.valid = up && (seen || on); }
    }
    this.enemy = best;
  }
  /* several enemies: the target is the one the bullet would hit now, else the one in sight nearest to the reticle */
  lookAll() {   // smoke hides them, from the reticle too: a yellow one would give them away
    const c = this.cam, { clouds } = this.level, up = this.player.down <= 0; let best = null, score = Infinity; this.on = false;
    for (const e of this.foes) {
      e.vis = false; if (e.dead > 0) continue; const { p, shape } = e, at = y => ({ x: p.x, y: p.y + y, z: p.z });
      const d = rayToPost(c, c.f, p.x, p.y + shape.from, p.y + shape.to, p.z), far = Math.hypot(p.x - c.x, p.z - c.z), run = (p.x - c.x) * c.f.x + (p.y + shape.mid - c.y) * c.f.y + (p.z - c.z) * c.f.z;
      e.vis = run > 0 && (clear(c, at(shape.to)) && !veiled(clouds, c, at(shape.to)) || clear(c, at(shape.mid)) && !veiled(clouds, c, at(shape.mid)));
      const on = up && (this.onRay(e, c.f) || this.headOn(e, c.f)) && !veiled(clouds, c, at(shape.mid));
      if (!on && !e.vis) continue; const s = on ? far - 1000 : d; if (s < score) { score = s; best = e; this.gap = d; this.on = on; }
    }
    this.enemy = best; this.valid = !!best && up;
  }
  /* would a bullet along `f` hit this one? With several enemies the way to it has to be free as well */
  onRay(e, f, c = this.cam) {
    const { p, shape } = e, near = shape.r + this.tolerance, d = rayToPost(c, f, p.x, p.y + shape.from, p.y + shape.to, p.z); if (!this.foes && !this.flock) return this.valid && d < near;
    const run = (p.x - c.x) * f.x + (p.y + shape.mid - c.y) * f.y + (p.z - c.z) * f.z; return !(e.dead > 0) && run > 0 && d < near && cast(c.x, c.y, c.z, f.x, f.y, f.z, run) > run - shape.r - .05;
  }
  /* the head, for those who have one (`skull`): no forgiveness here */
  headOn(e, f, c = this.cam) {
    const q = e.skull; if (!q || e.dead > 0) return false; const x = q.x - c.x, y = q.y - c.y, z = q.z - c.z, run = x * f.x + y * f.y + z * f.z;
    return run > 0 && Math.hypot(x - f.x * run, y - f.y * run, z - f.z * run) < q.r && cast(c.x, c.y, c.z, f.x, f.y, f.z, run) > run - q.r;
  }
  /* the bullet: along the look, or somewhere in the cone of a weapon that has one */
  shoot() {
    const c = this.cam, P = this.player, n = P.weapon, w = P.arms[n], wide = spreadOf(P), away = e => Math.hypot(e.p.x - c.x, e.p.z - c.z); let f = c.f, hit = this.on; if (w.pellets) return this.scatter(n, w, wide, away);
    if (wide || this.level?.clouds?.length) { if (wide) f = stray(f, wide, this.mode.rand);   // smoke stops looks, not bullets
      const best = this.first(f, away); hit = !!best; if (best) this.enemy = best; }
    if (this.launch(f, hit ? this.enemy : null, { n, sort: P.sort })) { const { far } = this.bullets.at(-1); this.emit('shot', { hit: false, head: false, shield: false, indoors: true, dud: false, weapon: n, every: w.every, last: !P.ammo[n], kill: false, to: this.point(f, far), from: this.point(f, this.bullets.at(-1).s) }); this.mode.missed?.(n); return; }
    const e = this.enemy, head = hit && this.headOn(e, f), far = hit ? away(e) : Math.min(60, cast(c.x, c.y, c.z, f.x, f.y, f.z, 60));
    this.emit('shot', { hit, head, shield: hit && e.shield > 0, indoors: !!this.level, dud: hit && e.gun !== undefined && e.gun !== n, plate: hit && e.gun < 0, weapon: n, every: w.every, last: !P.ammo[n], kill: false, to: head ? { x: e.skull.x - f.x * e.skull.r, y: e.skull.y, z: e.skull.z - f.z * e.skull.r } : hit ? this.spot(far, f) : { x: c.x + f.x * far, y: c.y + f.y * far, z: c.z + f.z * far } });
    if (hit) { e.hit(f, w.damage); this.mode.hitEnemy?.(w.damage, n, far, head); } else this.mode.missed?.(n);
  }
  /* whom a bullet along `f` meets */
  first(f, away, c = this.cam, among = this.foes || this.flock || [this.enemy]) { let best = null; for (const e of among) if (e && (this.onRay(e, f, c) || this.headOn(e, f, c)) && (!best || away(e) < away(best))) best = e; return best; }
  point(f, s, c = this.cam) { return { x: c.x + f.x * s, y: c.y + f.y * s, z: c.z + f.z * s }; }
  /* does this bullet have a way ahead that takes time? Then it is on it from here on; whoever it would meet before that is met at once.
     `load`: what all pellets of a shot share. Whom it meets is decided when it gets there, not now */
  launch(f, e, load) {
    const { sky } = this.level || {}; if (!sky) return false; const { x, y, z } = this.cam, c = { x, y, z }, end = e ? Math.hypot(e.p.x - x, e.p.y - y, e.p.z - z) - e.shape.r : cast(x, y, z, f.x, f.y, f.z, LONG);
    for (let s = FREE; s < end; s++) { const q = this.point(f, s); if (sky(q.x, q.y, q.z)) { this.bullets.push({ c, f, s, from: s, t: 0, far: e ? cast(x, y, z, f.x, f.y, f.z, LONG) : end, load }); return true; } } return false;
  }
  /* where a bullet is `s` metres on its way: it falls for as long as it has been flying */
  track({ c, f, s: now, t, load }, s) { const q = this.point(f, s, c), late = Math.max(0, t + (s - now) / this.player.arms[load.n].speed); q.y -= DROP / 2 * late * late; return q; }
  /* the bullets on their way. Under a roof the rest of it takes no time. Pellets that meet somebody together count as one hit */
  flying(h) {
    const { enemy } = this, met = new Map(); this.bullets = this.bullets.filter(b => {
      const { c, f, load } = b, w = this.player.arms[load.n], a = this.track(b, b.s), low = this.point(f, b.s, c).y - a.y, back = { x: a.x - f.x * BACK, y: a.y - f.y * BACK, z: a.z - f.z * BACK }; let to = b.s + w.speed * h, open; b.t += h;
      while (to < LONG && !(open = (q => this.level.sky(q.x, q.y - low, q.z))(this.point(f, to, c)))) to += .5; b.s = to; const q = open ? this.track(b, to) : { ...this.point(f, to, c) }; if (!open) q.y -= low;
      const along = e => (e.p.x - a.x) * f.x + (e.p.y + e.shape.mid - a.y) * f.y + (e.p.z - a.z) * f.z, long = Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z), dir = { x: (q.x - a.x) / long, y: (q.y - a.y) / long, z: (q.z - a.z) / long }, run = cast(a.x, a.y, a.z, dir.x, dir.y, dir.z, long);
      const near = this.foes.filter(e => { const s = along(e); return s > -.1 && s <= long; }), e = near.length ? this.first(dir, e => Math.hypot(e.p.x - a.x, e.p.z - a.z), back, near) : null;
      if (e) { let m = met.get(load); if (!m) met.set(load, m = new Map()); m.set(e, [...m.get(e) || [], { c: back, f: dir, far: Math.hypot(e.p.x - c.x, e.p.z - c.z), on: Math.hypot(e.p.x - back.x, e.p.z - back.z) }]); return false; }
      if (run < long - 1e-6) { this.emit('arrive', { hit: false, head: false, weapon: load.n, pellet: !!w.pellets, to: this.point(dir, run, a) }); return false; } return to < LONG;
    });
    for (const [load, all] of met) for (const [e, hits] of all) {
      const w = this.player.arms[load.n], [{ c, f, far }] = hits, head = !w.pellets && this.headOn(e, f, c); this.enemy = e;
      for (const q of hits) this.emit('arrive', { hit: true, head, weapon: load.n, pellet: !!w.pellets, to: head ? { x: e.skull.x - f.x * e.skull.r, y: e.skull.y, z: e.skull.z - f.z * e.skull.r } : this.spot(q.on, q.f, e, q.c) });
      e.hit(f, w.damage * hits.length); if (!load.met) { load.met = true; this.mode.arrived?.(); } this.mode.hitEnemy?.(w.damage, load.n, far, head, hits.length, true, load.sort);
    }
    this.enemy = enemy;
  }
  /* a load of shot: the pellets are spread evenly over the cone, turned by chance, so that luck decides little. One event for all of them (`more`:
     where the others went), one hit for everybody they met. The hand's breadth of forgiveness counts for a pellet as for a bullet */
  scatter(n, w, wide, away) {
    const c = this.cam, { rand } = this.mode, turn = rand(), met = new Map(), to = [], load = { n, sort: this.player.sort }; for (let i = 0; i < w.pellets; i++) {
      const q = [(turn + i * .618034) % 1, (i + rand()) / w.pellets], f = stray(c.f, wide, () => q.shift()), e = this.first(f, away), far = e ? away(e) : Math.min(60, cast(c.x, c.y, c.z, f.x, f.y, f.z, 60));
      if (this.launch(f, e, load)) { const b = this.bullets.at(-1); to.push({ e: null, from: this.point(f, b.s), at: this.point(f, b.far) }); continue; }
      to.push({ e, at: e ? this.spot(far, f, e) : { x: c.x + f.x * far, y: c.y + f.y * far, z: c.z + f.z * far } }); if (e) met.set(e, (met.get(e) || 0) + 1);
    }
    const list = [...met].sort((a, b) => b[1] - a[1]), e = list[0]?.[0], main = to.find(q => q.e === (e || null)); load.met = !!e; if (e) this.enemy = e;
    this.emit('shot', { hit: !!e, head: false, shield: !!e && e.shield > 0, indoors: !!this.level, dud: false, weapon: n, every: w.every, last: !this.player.ammo[n], kill: false, to: main.at, from: main.from, more: to.filter(q => q !== main).map(q => ({ ...q.at, hit: !!q.e, from: q.from })) });
    if (!e) { this.mode.missed?.(n); return; } list.forEach(([q, hits], i) => { this.enemy = q; q.hit(c.f, w.damage * hits); this.mode.hitEnemy?.(w.damage, n, away(q), false, hits, i > 0); }); this.enemy = e;
  }
  /* where on the target the bullet lands: the point of the body nearest to the ray, on the side of the camera */
  spot(far, f = this.cam.f, e = this.enemy, c = this.cam) {
    const { r, from, to } = e.shape, x = c.x + f.x * far, y = c.y + f.y * far, z = c.z + f.z * far, my = clamp(y, e.p.y + from, e.p.y + to);
    let dx = x - e.p.x, dy = y - my, dz = z - e.p.z; const d = Math.hypot(dx, dy, dz), k = Math.min(1, r * .8 / (d || 1)), deep = Math.sqrt(Math.max(0, r * r - (d * k) ** 2)); return { x: e.p.x + dx * k - f.x * deep, y: my + dy * k, z: e.p.z + dz * k - f.z * deep };
  }
  /* the state between two steps, for a picture without jitter */
  view() {
    setLevel(this.level); const a = clamp(this.left / STEP, 0, 1), P = this.player, q = this.prev, mix = (u, w) => ({ x: lerp(u.x, w.x, a), y: lerp(u.y, w.y, a), z: lerp(u.z, w.z, a) });
    const p = mix(q.p, P.p), e = this.enemy && (q.ref === this.enemy ? mix(q.e, this.enemy.p) : this.enemy.p);
    const cam = cameraOf({ p, yaw: P.yaw, pitch: P.pitch, ads: lerp(q.ads, P.ads, a), eye: lerp(q.eye, P.eye, a), dip: lerp(q.dip, P.dip, a), side: lerp(q.side, P.side, a), wide: lerp(q.wide || 0, P.wide || 0, a), punch: { x: lerp(q.punch.x, P.punch.x, a), y: lerp(q.punch.y, P.punch.y, a) }, reach: q.reach && { side: lerp(q.reach.side, P.reach.side, a), far: lerp(q.reach.far, P.reach.far, a), lift: lerp(q.reach.lift, P.reach.lift, a) } }, cast, this.level?.camera);
    return { p, e, cam, foes: this.foes?.map(f => mix(f.was || f.p, f.p)), flock: this.flock?.map(f => mix(f.was || f.p, f.p)) };
  }
}

/* Shortest distance between a ray and an upright segment. */
export function rayToPost(o, d, x, y0, y1, z) {
  let best = Infinity;
  const near = t => { t = Math.max(0, t); const py = o.y + d.y * t; best = Math.min(best, Math.hypot(o.x + d.x * t - x, py - clamp(py, y0, y1), o.z + d.z * t - z)); };
  const flat = d.x * d.x + d.z * d.z; if (flat > 1e-9) near(((x - o.x) * d.x + (z - o.z) * d.z) / flat);
  for (const y of [y0, y1]) near((x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z);
  return best;
}
/* A direction inside the cone around `f`, every part of its cross-section equally likely. */
export function stray(f, wide, rand) {
  const flat = Math.hypot(f.x, f.z) || 1, a = rand() * 2 * Math.PI, k = Math.tan(wide) * Math.sqrt(rand()), u = Math.cos(a) * k, v = Math.sin(a) * k, rx = -f.z / flat, rz = f.x / flat;
  const x = f.x + rx * u - f.x * f.y / flat * v, y = f.y + flat * v, z = f.z + rz * u - f.z * f.y / flat * v, l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l };
}
