/* Turns the state of the engine into things to draw. Reads the game, never changes it. */
import { boutThings } from './bout-look.js';
import { yardThings, misty } from './yard-look.js';
import { ridgeThings, ridgeMisty } from './ridge-look.js';
import { Renderer, STRIDE, LAMPS, DAY } from './gl.js';
import { C, hex, pool, capsule, cube, lathe, BUOY, BEACH, YELLOW, markCanvas } from './shapes.js';
import { house, doorColour } from './house.js';
import { SIZE } from './core/rooms.js';
import { LIGHT, RANGE, bake, flicker, grid } from './core/lamps.js';
import { planting, loosePicture, dressOf } from './plant.js';
import * as works from './core/site-light.js';
import { site } from './core/site.js';
import { siteOf, LEVELS } from './core/sites.js';
import { surveying } from './core/site-trace.js';
import { Works } from './gl-site.js';
import { Bake } from './bake.js';
import { figure } from './figure.js';
import { Fall } from './fall.js';
import { Thrown } from './thrown.js';
import { Baton } from './baton.js';
import { Snap } from './snap.js';
import { Flares } from './flares.js';
import { Powder, POWDER } from './powder.js';
import { RECOIL, strength } from './core/recoil.js';
import { GUNS } from './core/combat.js';
import { FOES, LOOKS } from './models.js';
import { MARCH } from './moves.js';
import { SKINS } from './skins.js';
import { floor, cast, clear, support } from './core/world.js';
import { WAVE, BLAST } from './modes/duel.js';
import { clamp, ease, lerp, smooth } from './core/util.js';
import { HOOK } from './core/heal.js';
import { LIGHT as LIGHT_ROUNDS, HEAVY, SHELLS, PIERCE, SHOCK, ARMS, VEST } from './core/pack.js';
import { thing } from './things.js';
import { verticalFov } from './core/settings.js';

const WARN = { burst: hex('#ff4a22'), low: hex('#ffb400'), high: hex('#0d3fd0'), bomb: hex('#e0208a') }, RING = 72, MANY = 130, SLICE = 2, IRON = hex('#2b2f33'), SHUT = hex('#a86a24');   // SLICE: milliseconds of a frame for the bounced light
const BEAM = [6.6, 7.0, 7.4], AIM = 9, LATE = 26;   // the flashlight: its light; metres at which it meets the look; how quickly it follows
const EDGE = [.30, .58, .74, -.10];   // the enemies in a site, with their highlight on: the light on their edges and the share of their own colour that is always there, never brighter or darker. The players have none: only real light shows them
/* the figures as the mirrors on the floor see them: a colour for every part of figure() */
const FOE_PARTS = { suit: FOES.suit, plate: FOES.red, pack: FOES.dark, head: FOES.red, eyes: FOES.dark, gun: IRON, legs: FOES.suit, boots: FOES.dark }, OWN_PARTS = Object.fromEntries(SKINS.map(s => [s.id, { ...s.tint, gun: IRON }])), GLASS = [...FOES.visor, 1];
const STREAK = 5;   // metres of light behind a bullet in the open
const FADE = .3, SPOT = 1.6, DIM = .012, FIRST = 30, REST = 9, PLAY = 2, NEARLY = 160, COME = 1.6;   // a site: seconds in which a lamp takes the place of another; metres after which the choice is made anew; the least share of a lamp that counts; milliseconds of the first frame for the bounced light; of a frame for the traced light, in a menu and in play; what is left of it is done at once if it is less than that; seconds in which it comes in during play
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const LIES = { most: 6, long: 20, fade: 1.2, near: 8, throws: [5, 1.4] };   // bodies on the floor: so many at once, the oldest goes first; seconds one lies there and takes to vanish; metres from a frag that throws whoever it kills, metres a second right beside it and at the edge
const NEAR = [.4, .75];   // metres from the camera at which the figure is gone and fully there, indoors
const HITS = [C.red, C.white, C.sun], HEADS = [C.sun, C.white], SHARDS = [C.aqua, C.white], DUST = [C.white, C.tile, C.aqua], BRASS = [C.sun];

/* what a level for two draws of its own, by the id of its plan: things(items, scene, eng, flashes), and misty(haze, eng) if something hangs in the air there */
const LEVEL_LOOKS = { freight: { things: yardThings, misty }, ridge: { things: ridgeThings, misty: ridgeMisty } }, lookOf = ({ mode, level }) => mode?.through ? LEVEL_LOOKS[level.plan.id] : null, hazeOf = (eng, haze) => { const look = lookOf(eng); return look?.misty ? look.misty(haze, eng) : haze; };
export class Scene {
  constructor(canvas) { this.canvas = canvas; this.r = new Renderer(canvas, markCanvas()); this.pool = this.r.mesh(pool()); this.cap = this.r.mesh(capsule()); this.flares = new Flares(this.cap); this.baton = new Baton(this.r, this.cap); this.theirs = new Baton(this.r, this.cap); this.snap = new Snap(this.r, this.cap); this.theirSnap = new Snap(this.r, this.cap); this.r.capsules(this.cap, this.r.mesh(capsule(8, 2))); this.buoy = this.r.mesh(lathe(BUOY)); this.ball = this.r.mesh(lathe(BEACH, 20)); this.yellow = this.r.mesh(lathe(YELLOW, 20)); this.post = this.r.mesh(cube(C.aqua)); this.cap2 = this.r.mesh(cube(C.white)); this.shutter = this.r.mesh(cubeOf(11)); this.thrown = new Thrown(this.r, this.cap); this.powder = new Powder(this.r); this.rings = []; this.sites = {}; this.kin = null; this.looks = new WeakMap(); this.met = 0; this.reset(); }
  /* the picture of a level is made once and kept until the next one; its bounced light is computed a little in every frame, the room of the player first */
  building(level, at) {
    if (this.shown !== level) { this.shown = level; const { data, parts, ink, inkParts } = house(level); this.house ??= this.r.mesh([]); this.ink ??= this.r.mesh([]); this.r.update(this.house, data); this.r.update(this.ink, ink); Object.assign(this, { parts, inkParts, grid: grid(level), lit: 0, baking: null, clock: 0 }); this.r.setGrid(this.grid.n, this.grid.sheets); }
    const { rooms } = level, t = performance.now(); while (this.lit < rooms.length && (this.lit <= at + 1 || performance.now() - t < SLICE)) { this.baking ??= bake(level, this.grid, this.lit); if (this.baking.next().done) { this.r.patchGrid(this.grid.n, this.grid.sheets, ...rooms[this.lit].probes); this.baking = null; this.lit++; } }
  }
  /* The sites: walls and lamps of each are always the same, so its mesh, its shadows and its bounced light are made once for as
     long as the page is open, and only when somebody wants to go there. The loose cover of a run is made anew */
  site(level) {
    const w = this.works = this.raise(level.place); if (this.shown !== level) { this.shown = level; const { data, parts } = loosePicture(level); this.loose ??= this.r.mesh([]); this.r.update(this.loose, data); Object.assign(this, { looseParts: parts, strips: w.strips, clock: 0, slots: Array(LAMPS).fill(null), ranks: new Map(), gatesWere: '', hand: null }); this.grid = w.g; this.r.setGrid(this.grid.n, this.grid.sheets); }
    this.settle(w.first); w.first = false;
  }
  /* flakes that fall in through a hole in the roof, each always down the same way to the first floor under it */
  snow(items, level, t) {
    const area = level.plan.snowfall; if (!area) return; const [x0, v0, x1, v1] = area, share = k => { const v = Math.sin(k * 127.1) * 43758.5; return v - Math.floor(v); };
    this.flakes ??= Array.from({ length: 130 }, (_, i) => { const x = x0 + share(i + 1) * (x1 - x0), z = -v0 - share(i + 200) * (v1 - v0); return { x, z, low: support(x - 1, z - .8, level.high, 0), at: share(i + 400) * 30, v: .9 + share(i + 600) * .7, r: .008 + share(i + 800) * .009 }; });
    for (const f of this.flakes) { const h = level.high - f.low, y = h - (t * f.v + f.at) % h, k = 1 - y / h, x = f.x - k * 1 + Math.sin(t * .9 + f.at) * .22, z = f.z - k * .8 + Math.cos(t * .7 + f.at * 2) * .22; items.push({ mesh: this.cap, a: [x, f.low + y, z], b: [x + .006, f.low + y + .02, z], r: [f.r, f.r], tint: [.8, .9, 1], glow: [.42, .56, .8, .55], alpha: .8, noShadow: true }); }
  }
  /* the building of a place; without it: about `ms` of work on it, and nothing as long as it is not finished */
  raise(place, ms = Infinity) {
    const s = this.sites[place] ??= { work: this.build(place) }; if (s.done) return s.done; const t = performance.now(); do { const q = s.work.next(); if (q.done) return s.done = q.value; } while (performance.now() - t < ms); return null;
  }
  *build(place) {
    const level = site(siteOf(place)), { light: sky } = level.plan, { r } = this; yield; const found = yield* surveying(level), { data, parts, uv, ink, inkParts, glass, glassParts, strips } = yield* planting(level, found); yield; const mesh = r.mesh(data); r.extra(mesh, uv); yield;
    const light = this.kin = new Works(r, this.kin), house = { mesh, parts }, g = works.grid(level); yield* light.load(house, level, found, sky.sun, dressOf(place)); yield;
    return { level, survey: found, sky, light, house, ink: { mesh: r.mesh(ink), parts: inkParts, alpha: .99 }, glass: glass.length ? { mesh: r.mesh(glass), parts: glassParts, alpha: .98 } : null, strips, g, rough: works.bake(level, g), layer: g.n[2], trace: new Bake(light, sky), first: true };
  }
  /* is the light of a place as good as it gets? */
  traced(place) { const l = this.sites[place]?.done?.light; return !!l && l.ready === 1 && l.whole; }
  /* in a menu there is time: the people are made, the site is built and its light traced before anybody goes there. After that
     it costs nothing. True when there is something new to see. `ready`: a run starts; are all the people there? */
  ready() { const { people } = this.r; if (!people.done) people.make(); return people.done; }
  dress(skin) { return this.r.people.dress(skin); }
  /* is there something left to do for this place? */
  wants(place) { return this.r.people.news || !this.r.people.done || !!siteOf(place) && !this.traced(place); }
  prepare(place) { if (this.r.people.news) { this.r.people.news = false; return true; } if (!this.r.people.done) return this.r.people.make(REST); const w = this.raise(place, REST); if (w && !w.light.whole) w.light.sheets(); if (w && w.light.ready < 1) { w.trace.step(REST, true); if (w.trace.done) w.light.take(w.trace, 1); } }
  /* somebody is already in the site: a rough bounced light is computed first, some milliseconds of it in every frame, while the
     card traces the good one bit by bit; then that comes in softly */
  settle(first) {
    const { trace, light, g } = this.works, dt = clamp((performance.now() - (this.then || 0)) / 1000, 0, .05); this.then = performance.now(); if (!light.whole) light.sheets(); if (light.ready === 1) return; if (first && trace.left < NEARLY) trace.step(NEARLY * 2, true); else if (!trace.done) trace.step(PLAY);
    if (trace.done) { if (first) light.take(trace, 1); else light.take(trace, Math.min(1, light.ready + dt / COME), [g.x, g.y, g.z, 0, ...g.size, 0]); return; }
    const w = this.works; if (!w.rough) return; const t = performance.now(), last = w.layer, ms = first ? FIRST : SLICE; let c = last; while (performance.now() - t < ms) { const q = w.rough.next(); if (q.done) { w.rough = null; this.r.setGrid(g.n, g.sheets); return; } if (q.value.whole) c = q.value.c; } if (c < last) { this.r.patchGrid(g.n, g.sheets, c, last - 1); w.layer = c; }
  }
  /* LAMPS of its lamps throw the shadows of what moves, those that give most to what can be seen from here and have somebody near; they take turns softly */
  shine(level, cam, dt, eng, p) {
    const gates = level.gates.map(g => +(g.k > .3)).join(''); if (gates !== this.gatesWere) { this.gatesWere = gates; this.ranks.clear(); } const key = [cam.x, cam.y, cam.z].map(v => Math.round(v / SPOT)).join(), jump = !this.eye || Math.hypot(cam.x - this.eye.x, cam.y - this.eye.y, cam.z - this.eye.z) > 4 || this.clock < .1; this.eye = { x: cam.x, y: cam.y, z: cam.z };
    let list = this.ranks.get(key); if (!list) this.ranks.set(key, list = works.rank(level, this.eye, cast, clear)); const moves = [p, ...(eng.mate?.here ? [eng.mate.p] : []), ...eng.foes.map(f => f.p), ...this.bodies.map(b => b.fall.at), ...level.gates.filter(g => g.k < 1 && Math.hypot(g.x - cam.x, g.z - cam.z) < 24).map(g => ({ x: g.x, y: g.y, z: g.z })), ...this.looseParts.map(q => ({ x: (q.x0 + q.x1) / 2, y: q.y0, z: (q.z0 + q.z1) / 2 }))], want = list.filter(([l, k]) => k > DIM && moves.some(q => q.y < l.y && Math.hypot(q.x - l.x, q.y - l.y, q.z - l.z) < l.reach)).slice(0, LAMPS).map(([l]) => l), slots = this.slots; if (jump) slots.fill(null);
    slots.forEach((s, i) => { if (!s) return; s.k = clamp(s.k + (want.includes(s.l) ? dt : -dt) / FADE, 0, 1); if (!s.k) slots[i] = null; }); for (const l of want) if (!slots.some(s => s?.l === l)) { const i = slots.indexOf(null); if (i < 0) break; slots[i] = { l, id: level.lamps.indexOf(l), k: jump ? 1 : .01 }; }
    const { sky } = this.works, { flood = 1 } = level; return { works: this.works.light, sun: sky.sun, sunny: flood < 1 ? sky.sunny.map(v => v * flood) : sky.sunny, fog: sky.fog, now: level.lamps.map(l => l.dead ? 0 : calm.matches ? 1 : flicker(l, this.clock)), lamps: slots, airy: list.filter(([, k]) => k > DIM).map(([l]) => level.lamps.indexOf(l)), grid: this.grid, torch: null, focus: [p.x, p.y, p.z] };
  }
  /* what a wet floor shows besides the building: loose cover and shutters that are down, the nearest ones */
  solids(level, cam) { const all = [...level.solid.filter(b => b.loose).map(b => ({ b, tint: [.24, .17, .10] })), ...level.gates.filter(g => g.k < .95 && !g.moving).map(g => ({ b: { ...g.box, y0: g.box.y0 + (g.box.y1 - g.box.y0) * smooth(0, 1, g.k) }, tint: SHUT }))], far = ({ b }) => Math.hypot((b.x0 + b.x1) / 2 - cam.x, b.y0 - cam.y, (b.z0 + b.z1) / 2 - cam.z); return all.filter(q => far(q) < 20).sort((p, q) => far(p) - far(q)); }
  /* The flashlight on the shoulder strap (models.js; figure() tells where that is): it looks at what the camera looks at and is a little late, like something carried. It never
     stands in a wall. `hit`: the bright spot on the first thing in its way, `back`: what comes back from there */
  torch(P, p, cam, dt) {
    const s = Math.sin(P.yaw), c = Math.cos(P.yaw), [tall, out, wide] = this.pose.lamp || [1.5, .1, .15]; if (!this.hand) this.tall = tall; this.tall = ease(this.tall, tall, 12, dt); const y = p.y + this.tall, side = wide * P.side, want = [p.x + c * side + s * out, y, p.z + s * side - c * out], n = Math.hypot(want[0] - p.x, want[2] - p.z), free = Math.min(n, Math.max(.05, cast(p.x, y, p.z, (want[0] - p.x) / n, 0, (want[2] - p.z) / n, n + .15) - .15)) / n, at = [p.x + (want[0] - p.x) * free, y, p.z + (want[2] - p.z) * free];
    const goal = [cam.x + cam.f.x * AIM - at[0], cam.y + cam.f.y * AIM - at[1], cam.z + cam.f.z * AIM - at[2]], l = Math.hypot(...goal), h = this.hand ??= goal.map(v => v / l), k = 1 - Math.exp(-dt * LATE), bob = P.running ? .012 : .004, dir = h.map((v, i) => v + (goal[i] / l - v) * k), q = Math.hypot(...dir); this.hand = dir.map(v => v / q); const w = P.stride * 1.4, d = [this.hand[0] + c * Math.sin(w) * bob, this.hand[1] + Math.abs(Math.cos(w)) * bob * .8, this.hand[2] + s * Math.sin(w) * bob], m = Math.hypot(...d), f = d.map(v => v / m);
    const far = cast(at[0], at[1], at[2], ...f, 16), e = 1 / (1 + far * far * .08) * .30; return { at, dir: f, colour: BEAM, hit: at.map((v, i) => v + f[i] * Math.max(.1, far - .35)), back: BEAM.map(v => v * e) };
  }
  /* the lamps that matter from here, the nearest first; the next room is still behind a shut door */
  lamps(items, level, tail, at, p) {
    const L = LIGHT[level.place], near = []; for (const r of level.rooms.slice(tail, at + 1)) for (const l of r.lamps) near.push({ l, far: Math.hypot(l.x - p.x, l.z - p.z) }); near.sort((a, b) => a.far - b.far); const lamps = [];
    near.forEach(({ l }, n) => { const k = calm.matches ? 1 : flicker(l, this.clock), c = l.colour.map(v => v * k); if (n < LAMPS) lamps.push({ at: [l.x, l.y - .06, l.z], half: l.half, colour: c.map(v => v * l.power), reach: RANGE }); this.lampBody(items, l, c, level.rooms[l.room].high); });
    return { sun: L.sun, sunny: L.sunny, fog: L.fog, lamps, grid: this.grid };
  }
  lampBody(items, l, c, high) {
    const { x, y, z } = l, put = (sx, sy, sz, dy, tint, glow, dx = 0, dz = 0) => items.push({ mesh: this.cap2, m: new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x + dx, y + dy, z + dz, 1]), size: [sx, sy, sz], tint, glow, noShadow: true }), hot = k => [...c.map(v => v * k), 1];
    if (l.kind === 'tube') { put(.22, .07, 1.6, .1, C.steel); for (const s of [-.06, .06]) items.push({ mesh: this.cap, a: [x + s, y + .02, z - .74], b: [x + s, y + .02, z + .74], r: [.022, .022], glow: hot(7), noShadow: true }); }
    else if (l.kind === 'panel') { put(1.3, .06, .5, .09, C.white); put(1.2, .02, .4, .05, C.white, hot(4.5)); }
    else if (l.kind === 'cage') { put(.34, .1, .34, .1, IRON); items.push({ mesh: this.cap, a: [x, y + .05, z], b: [x, y - .02, z], r: [.1, .1], glow: hot(7), noShadow: true }); }
    else { const bell = l.kind === 'bell', r = bell ? .3 : .13; items.push({ mesh: this.cap, a: [x, y + .3, z], b: [x, high, z], r: [.014, .014], tint: IRON, noShadow: true }); if (bell) { items.push({ mesh: this.cap, a: [x, y + .13, z], b: [x, y + .34, z], r: [r, .07], tint: IRON, noShadow: true }, { mesh: this.cap, a: [x, y + .02, z], b: [x, y + .021, z], r: [.15, .15], glow: hot(7), noShadow: true }); } else items.push({ mesh: this.cap, a: [x, y + .04, z], b: [x, y + .05, z], r: [r, r], glow: hot(4.5), noShadow: true }, { mesh: this.cap, a: [x, y + .19, z], b: [x, y + .28, z], r: [.06, .03], tint: IRON, noShadow: true }); }
  }
  reset() { this.baton.reset(); this.theirs.reset(); this.snap.reset(); this.theirSnap.reset(); this.thrown.reset(); this.flares.reset(); this.powder.reset(); this.pose = {}; this.poses = new WeakMap(); this.bodies = []; this.fell = this.mateFell = null; this.news = { kills: [], booms: [], from: null }; this.sparks = []; this.tracers = []; this.blasts = []; this.flash = 0; this.fx = { zoom: 0, roll: 0, shake: 0, t: 0, ring: 0, since: 9 }; }
  event(e) {
    /* the camera is pushed along the look and tilted around it, never turned: the reticle stays where the aim is */
    if (e.name === 'shot' && this.pose.easy > .02) { this.pose.easy = this.pose.easyLead = 0; figure(this.pose.of, this.pose.at, 0, this.pose); }   // fired out of a hanging hand: the gun is up at once
    const { fx } = this, big = e.weapon ? 1 : .42, m = this.pose.muzzle; this.thrown.event(e, this.pose); this.flares.event(e); this.baton.event(e);
    if (e.name === 'kill') this.news.kills.push(e); if (e.name === 'blast') this.news.booms.push(e.at); if (e.name === 'hurt') Object.assign(this.news, { from: e.from, head: e.head });
    if (e.name === 'shot') {
      this.tracers.push({ a: m, to: e.from || e.to, t: 0, big }); this.flash = 1; this.fire = null; this.star = Math.random() * 6.28; const way = Math.random() < .5 ? -1 : 1; if (e.weapon) { const k = strength(e.every); fx.zoom += RECOIL.push * k; fx.ring = way * RECOIL.roll * k; fx.since = 0; fx.shake += RECOIL.shake * k; } else { fx.zoom += .014; fx.roll += way * .0046; }
      for (const q of e.more || []) { this.tracers.push({ a: m, to: q.from || q, t: 0, big: .42 }); if (!q.from) this.burst(q, 2, q.hit ? 3.5 : 1.8, q.hit ? HITS : DUST, .55); }
      if (!e.from) this.burst(e.to, e.hit ? e.weapon ? e.more ? 6 : 12 : e.indoors ? 3 : 6 : 3, e.hit ? 4.5 : 2, e.hit ? e.head ? HEADS : HITS : DUST); this.big = !!e.weapon && e.every > RECOIL.small;
      if (m && this.big) { const [x, y, z] = this.pose.dir, l = Math.hypot(x, z) || 1; this.powder.shot(m, this.pose.dir, e.to); this.burst({ x: m[0], y: m[1], z: m[2] }, 1, 0, BRASS, .42); Object.assign(this.sparks.at(-1), { vx: -z / l * 3.5 + x * .8, vy: -.3, vz: x / l * 3.5 + z * .8 }); }   // the case leaves to the right
      else if (m) this.burst({ x: m[0], y: m[1], z: m[2] }, 1, 1.8, BRASS, .35);
    }
    if (e.name === 'arrive') this.burst(e.to, e.pellet ? 2 : e.hit ? e.weapon ? 12 : 6 : 3, e.hit ? 4.5 : 2, e.hit ? e.head ? HEADS : HITS : DUST, e.pellet ? .55 : 1);
    if (e.name === 'mateShot') { const m = this.poses.get(e.by)?.muzzle; if (m) { this.tracers.push({ a: [...m], to: e.to, t: 0, big: e.weapon ? 1 : .42 }); this.burst(e.to, 3, 2, DUST); for (const to of around(m, e.to, e.weapon)) { this.tracers.push({ a: [...m], to, t: 0, big: .42 }); this.burst(to, 1, 1.8, DUST); } } }
    if (e.name === 'kill') { const at = { x: e.at.x, y: e.at.y + 1, z: e.at.z }; this.burst(at, e.small ? 16 : 46, e.small ? 5 : 8.5, HITS); this.blasts.push({ ...at, r: e.small ? .6 : 1.7, t: 0, time: .16, c: [2.2, 1.7, .8] }); fx.zoom += e.small ? .012 : .035; if (!e.small) fx.shake += .35; }
    if (e.name === 'crack' && e.at) { const at = { x: e.at.x, y: e.at.y + 1.1, z: e.at.z }; this.burst(at, 26, 6, SHARDS); this.blasts.push({ ...at, r: 1.1, t: 0, time: .2, c: [.5, 2.1, 2.4] }); }
    if (e.name === 'swing') { fx.zoom += .008; fx.roll += (e.n % 2 ? 1 : -1) * .008; }
    if (e.name === 'zap') { fx.zoom += .03; fx.shake += .4; fx.roll += (Math.random() < .5 ? -1 : 1) * .012; }
    if (e.name === 'toss') fx.zoom += .012;
    if (e.name === 'hook') { fx.zoom += .014; fx.roll += .005; } if (e.name === 'hookOn') this.burst(e.at, 9, 2.6, BRASS, .5); if (e.name === 'hookPull') fx.zoom -= .03;
    if (e.name === 'quake') { fx.shake += 1.3 * e.force; fx.roll += (Math.random() < .5 ? -1 : 1) * .02 * e.force; }
    if (e.name === 'blast') { const k = clamp(1.25 - e.far / 20, .12, 1); fx.shake += 1.15 * k; fx.zoom -= .06 * k; fx.roll += (Math.random() < .5 ? -1 : 1) * .03 * k; }
    if (e.name === 'boom') { this.burst({ ...e.at, y: e.at.y + .3 }, 22, 6.5, DUST); this.blasts.push({ ...e.at, r: BLAST, t: 0, time: .22, c: [2.4, .9, 1.2] }); fx.shake += clamp(1.3 - e.far / 9, 0, 1); }
    if (e.name === 'hurt') { const k = e.head === undefined ? 1 : clamp(e.n / 14, .25, 1.4);   // a burst in the rooms is many small hits
      fx.shake += (.5 + e.n * .02) * k; fx.roll += (Math.random() < .5 ? -1 : 1) * .035 * k; fx.zoom -= .03 * k; }
    if (e.name === 'down') fx.shake += .8;
  }
  burst(p, n, v, colours, size = 1) { const low = this.shown?.zones && p ? p.y - cast(p.x, p.y, p.z, 0, -1, 0, 12) : null; for (let i = 0; i < n && this.sparks.length < MANY; i++) { const a = Math.random() * 6.28, u = Math.random() * 1.6 - .5; this.sparks.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v * (.4 + Math.random()), vy: u * v, vz: Math.sin(a) * v * (.4 + Math.random()), t: 0, c: colours[i % colours.length], size, low }); } }

  draw(eng, dt, { hideTarget = false, torch = true, lights = [] } = {}) {
    this.lamp = torch; if (!torch) this.hand = null;   // turned on again it looks ahead at once
    this.people = []; this.rough = []; this.fires = []; { const { manner, sling, hip, cape } = SKINS.find(s => s.id === this.r.people.worn); Object.assign(this.pose, { manner, sling, hip, caped: cape }); } const { p, e, cam, foes, flock } = eng.view(), P = eng.player, indoors = eng.level, items = [], cap = this.cap, E = eng.enemy, m = eng.mode, flashes = [...lights], tail = m?.tail ?? 0, at = m?.at ?? 0; let light = DAY; this.clock = (this.clock || 0) + dt;
    if (indoors?.zones) { this.site(indoors); const w = this.works; items.push(w.house, w.ink); if (w.glass) items.push(w.glass); this.snow(items, indoors, performance.now() / 1000); if (this.looseParts.length) items.push({ mesh: this.loose, parts: this.looseParts }); light = this.shine(indoors, cam, dt, eng, p); light.torch = P.down > 0 || !torch ? null : this.torch(P, p, cam, dt); w.light.house = w.house; light.mirrors = (eng.s.detail ?? 2) > 1 && !!w.light.trace && !!this.r.deep; light.solids = light.mirrors ? this.solids(indoors, cam) : []; } else if (indoors) { this.building(indoors, at); const z1 = indoors.rooms[tail].z1 + .4, z0 = indoors.rooms[Math.min(at + 1, indoors.rooms.length - 1)].z0 - .4, seen = q => q.z1 > z0 && q.z0 < z1; items.push({ mesh: this.house, parts: this.parts.filter(seen) }, { mesh: this.ink, parts: this.inkParts.filter(seen), alpha: .99 }); light = this.lamps(items, indoors, tail, at, p); } else items.push({ mesh: this.pool });
    if (indoors) { this.indoors(items, eng, p, cam, foes, dt, flashes); } else { const at = this.hero(P, p, dt); if (cam.far > .55) this.person('hero', P, at, this.pose); }
    if (flock) flock.forEach((q, i) => this.target(items, eng.flock[i], q, m, P)); else if (e && !foes && !(E.dead > 0) && !hideTarget) this.target(items, E, e, m, P);
    if (m?.cover) { const { b, k } = m.cover, w = b.x1 - b.x0, tall = b.y1 - b.y0, y = b.y0 - (1 - smooth(0, 1, k)) * tall, solid = (mesh, sx, sy, cy) => items.push({ mesh, m: new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sx, 0, (b.x0 + b.x1) / 2, cy, (b.z0 + b.z1) / 2, 1]), size: [sx, sy, sx] }); solid(this.post, w, tall - .1, y + (tall - .1) / 2); solid(this.cap2, w + .06, .1, y + tall - .05); }
    if (this.flash > 0 && this.pose.muzzle && cam.far > .55) { const at = [p.x, p.y, p.z], fire = this.fire ??= { from: this.pose.muzzle.map((v, i) => v - at[i]), dir: this.pose.dir }, d = fire.dir, o = fire.from.map((v, i) => v + at[i]), S = POWDER.small, k = this.big ? 1 : smooth(0, S.fades, this.flash), big = this.big ? RECOIL.flash : S.light;   // the fire goes along with the body, but stays where the bullet left: the gun flies out of it
      flashes.push({ at: o.map((v, i) => v + d[i] * .25), dir: d, reach: this.big ? 6 : S.reach, colour: [2.6 * k * big, 1.6 * k * big, .65 * k * big] }); this.fires.push({ from: o, dir: d, k, size: (this.flash > .8 ? .9 : this.flash > .4 ? 1.06 : .97) * (this.big ? 1 : lerp(S.size, S.aimed, P.ads)), seed: this.star + Math.ceil(this.flash * 3) }); if (!this.big) this.blaze(items, { muzzle: o, dir: d }, lerp(1.4, .8, P.ads) * k); this.flash = Math.max(0, this.flash - dt / (this.big ? POWDER.fire : .05)); }
    if (indoors) this.thrown.draw(items, flashes, eng, this.pose, cam, dt, this.own); if (m?.hook) this.snap.draw(items, P.hook, P.down > 0 ? null : this.pose.tool, dt, [cam.x, cam.y, cam.z], this.own, P.hook && !P.hook.line ? m.hook.aim() : null, m.hook.ready);
    this.baton.draw(items, flashes, this.pose.rod, (eng.foes || []).flatMap((f, i) => f.daze > 0 && !(f.dead > 0) ? [{ p: foes[i], tall: f.height + .2, daze: f.daze }] : []), dt, indoors ? this.own : cam.far > .55 ? 1 : 0, calm.matches, [cam.x, cam.y, cam.z]);
    this.flares.draw(items, flashes, dt, !!indoors?.zones);
    for (const s of m?.shots || []) { const k = Math.min(s.t, .03); items.push({ mesh: cap, a: [s.x - s.vx * k, s.y - s.vy * k, s.z - s.vz * k], b: [s.x, s.y, s.z], r: indoors ? [.018, .045] : [.05, .13], glow: [1.5, .16, .03, 1], noShadow: true }); }
    for (const b of eng.bullets) { const s = b.s + eng.player.arms[b.load.n].speed * eng.left, at = v => { const q = eng.track(b, v); return [q.x, q.y, q.z]; }, big = b.load.n && !eng.player.arms[b.load.n].pellets ? 1 : .42; items.push({ mesh: cap, a: at(Math.max(b.from, s - STREAK)), b: at(s), r: [.012 + .012 * big, .02 + .02 * big], glow: [2.6, 2.1, 1, 1], noShadow: true }); }
    this.tracers = this.tracers.filter(t => { t.t += dt; const k = t.t / .06; if (k > 1) return false; const a = t.a || [p.x, p.y + 1.2, p.z], b = [t.to.x, t.to.y, t.to.z], at = q => a.map((v, i) => v + (b[i] - v) * q); items.push({ mesh: cap, a: at(clamp(k - .3, 0, 1)), b: at(clamp(k + .25, 0, 1)), r: [.012 + .012 * t.big, .02 + .02 * t.big], glow: [2.6, 2.1, 1, 1], noShadow: true }); return true; });
    this.sparks = this.sparks.filter(s => { s.t += dt; s.vy -= 16 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const f = (s.low ?? floor(s.x, s.z)) + .05; if (s.y < f) { s.y = f; s.vy *= -.4; s.vx *= .6; s.vz *= .6; } const k = (1 - s.t / .8) * s.size; if (k <= 0) return false; items.push({ mesh: cap, a: [s.x, s.y, s.z], b: [s.x - s.vx * .02, s.y - s.vy * .02, s.z - s.vz * .02], r: [.05 * k, .04 * k], tint: s.c, noShadow: true }); return true; });
    let used = 0; const hoop = (x, z, r, from, to, inset, glow, alpha) => { const mesh = this.rings[used++] ??= this.r.mesh([], true); this.r.update(mesh, ring(x, z, r, from, to, inset)); items.push({ mesh, glow, alpha, noShadow: true }); };
    for (const w of m?.waves || []) hoop(w.x, w.z, w.r, WAVE[w.kind].from + .03, WAVE[w.kind].to, .25, [...WARN[w.kind], .85], .82 * smooth(26, 20, w.r));
    /* a circle to run to: a rim on the floor and a faint wall of light that is seen from afar */
    for (const q of m?.circles || []) { hoop(q.x, q.z, q.r, .03, .16, .26, [2.4, .5, .02, .95], .95); hoop(q.x, q.z, q.r, .1, 2.6, 0, [2.4, .62, .04, 1], .3 + .07 * Math.sin(this.clock * 4)); }
    /* a shell: the outer hoop is the edge of the blast, the inner one reaches it at the moment of impact */
    for (const b of m?.zones || []) { const k = clamp(b.t / b.time, 0, 1), y = floor(b.x, b.z) + 15 * (1 - k), hot = [...WARN.bomb.map(v => v * 1.7), .95]; hoop(b.x, b.z, BLAST, .04, .2, .3, hot, .9); hoop(b.x, b.z, Math.max(.3, BLAST * k), .04, .06, Math.min(.28, BLAST * k), hot, .75); items.push({ mesh: cap, a: [b.x, y + .9, b.z], b: [b.x, y + .2, b.z], r: [.04, .2], glow: [1.9, .25, .9, 1], noShadow: true }); }
    this.blasts = this.blasts.filter(b => { b.t += dt; const k = b.t / b.time; if (k > 1) return false; const at = [b.x, b.y, b.z], r = b.r * Math.sqrt(k); items.push({ mesh: cap, a: at, b: at, r: [r, r], glow: [...b.c, 1], alpha: .75 * (1 - k), noShadow: true }); return true; });
    const { fx } = this, power = eng.s.shake * (calm.matches ? .25 : 1); fx.t += dt; fx.since += dt; fx.zoom = clamp(ease(fx.zoom, 0, 13, dt), -.08, .08); fx.roll = clamp(ease(fx.roll, 0, 12, dt), -.06, .06); fx.shake = Math.min(1.2, ease(fx.shake, 0, 6, dt));
    const q = fx.shake * fx.shake * .06 * power, sx = Math.sin(fx.t * 71) * q, sy = Math.sin(fx.t * 97 + 1) * q, flat = Math.hypot(cam.f.x, cam.f.z) || 1, rx = -cam.f.z / flat, rz = cam.f.x / flat, tilt = (fx.roll + Math.sin(fx.t * 53) * q * .5 + fx.ring * Math.exp(-fx.since / .13) * Math.sin(fx.since * 91)) * power;
    const wide = 1 - fx.zoom * power, fovY = 2 * Math.atan(Math.tan(verticalFov(eng.s.fov, P.ads) / 2) * wide);
    this.r.frame({ eye: [cam.x + rx * sx, cam.y + sy, cam.z + rz * sx], f: [cam.f.x, cam.f.y, cam.f.z], up: [rx * tilt, 1, rz * tilt], fovY, focus: [p.x + cam.f.x * 8, p.y, p.z + cam.f.z * 8], items, people: this.people, rough: this.rough, light, flashes, haze: hazeOf(eng, this.thrown.haze(m?.nades, p)), powder: this.powder.step(dt, this.fires, calm.matches ? .35 : 1), detail: eng.s.detail ?? 2, bright: eng.s.bright ?? 1, time: this.clock });
    this.news.kills.length = this.news.booms.length = 0;
  }
  /* somebody falls: which way, how hard, and whether at once. from: where the shot came from */
  falling(P, at, pose, from, head) {
    const boom = this.news.booms.map(b => ({ b, far: Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z) })).filter(q => q.far < LIES.near).sort((a, b) => a.far - b.far)[0], o = boom ? boom.b : from, x = o ? at.x - o.x : 0, z = o ? at.z - o.z : 0, l = Math.hypot(x, z) || 1;
    return new Fall(P, at, pose, { dir: [x / l, z / l], head, blast: boom ? lerp(...LIES.throws, boom.far / LIES.near) : 0 });
  }
  /* the pose of the player, on their feet or falling; gives where the figure is. Up again, all who lay there are gone: the area begins anew */
  hero(P, p, dt) {
    if (P.down > 0) { this.fell ??= this.falling(P, p, this.pose, this.news.from, this.news.head); this.fell.step(dt); return this.fell.at; }
    if (this.fell) { this.fell = null; this.pose.gait = null; this.bodies = []; } figure(P, p, dt, this.pose); return p;
  }
  /* whoever was shot down lies there for a while */
  lying(dt, night, marks) {
    this.bodies = this.bodies.filter(b => (b.t += dt) < LIES.long + LIES.fade); const stay = this.bodies.filter(b => b.t < LIES.long); if (stay.length > LIES.most) stay[0].t = LIES.long;
    for (const { look, fall, t } of this.bodies) { fall.step(dt); const alpha = smooth(LIES.long + LIES.fade, LIES.long, t); this.person(look, fall, fall.at, fall.pose, { alpha, visor: marks ? 0 : -1 }, night && alpha === 1 && FOE_PARTS); }
  }
  indoors(items, eng, p, cam, foes, dt, flashes) {
    const P = eng.player, night = !!eng.level.zones, marks = eng.s.marks ?? true, edge = marks ? EDGE : null, close = Math.hypot(cam.x - p.x, cam.z - p.z, Math.max(0, cam.y - p.y - 1.75)), k = P.down > 0 ? 1 : smooth(...NEAR, close), torch = night && P.down <= 0 && this.lamp; this.own = k; const lies = this.hero(P, p, dt);
    this.person('hero', P, lies, this.pose, { own: true, alpha: k > .98 ? 1 : k > .02 ? k : 0, visor: -1, lamps: torch ? [Math.max(0, -this.pose.side), Math.max(0, this.pose.side)] : [0, 0] }, night && OWN_PARTS[this.r.people.worn]);
    if (eng.mate?.here) this.mate(items, flashes, eng, dt, night, edge);
    eng.foes.forEach((f, n) => {
      if (f.mate || f.machine) return;   // drawn above, or by the look of the level
      const who = f.from || f, q = foes[n], body = this.bodies.find(b => b.who === f); if (f.dead > 0 && body) return; if (body) { body.who = null; body.t = Math.max(body.t, LIES.long); }   // a bot of the shooting range gets up again
      let pose = this.poses.get(f); if (!pose) this.poses.set(f, pose = { manner: MARCH }); if (!this.looks.has(who)) this.looks.set(who, LOOKS[this.met++ % LOOKS.length]);
      if (f.dead > 0) { const shot = this.news.kills.find(k => Math.hypot(k.at.x - f.p.x, k.at.y - f.p.y, k.at.z - f.p.z) < .5); this.bodies.push({ who: f, look: this.looks.get(who), fall: this.falling(f, q, pose, p, shot?.head), t: 0 }); this.poses.delete(f); return; } figure(f, q, dt, pose);
      this.person(this.looks.get(who), f, q, pose, { glow: night ? edge : null, visor: !marks ? -1 : night ? 1 : .5 }, night && FOE_PARTS, edge);   // -1: nothing on them shines by itself
      if (f.kick > .5) { flashes.push({ at: pose.muzzle, dir: pose.dir, reach: 7, colour: [5 * f.kick, 2.8 * f.kick, 1.1 * f.kick] }); this.blaze(items, pose, .8 * f.kick); this.spark(pose, smooth(.5, .7, f.kick), n + (f.ammo || 0) * 1.7); }
    }); this.lying(dt, night, marks);
    const T = performance.now() / 1000, c = Math.cos(T * 1.4), s = Math.sin(T * 1.4), block = (l, sx, sy, sz, y, tint, dy = 0) => items.push({ mesh: this.cap2, m: new Float32Array([c * sx, 0, s * sx, 0, 0, sy, 0, 0, -s * sz, 0, c * sz, 0, l.x, y + dy, l.z, 1]), size: [sx, sy, sz], tint });
    const level = eng.level, loot = level.loot || level.rooms.flatMap(r => r.loot); for (const l of loot) if (!l.taken) { const h = l.y || 0, y = h + .42 + Math.sin(T * 2 + l.x) * .05; items.push({ mesh: this.cap, a: [l.x, h + .03, l.z], b: [l.x, h + .031, l.z], r: [.34, .34], glow: [1.6, 1.25, .3, .5], alpha: .35, noShadow: true });   // the same things as on the wheel
      if (l.item >= ARMS || l.item === HOOK) { const k = l.item < VEST && l.item > HOOK ? 1.25 : 2; items.push({ mesh: (this.big ??= {})[l.item] ??= this.r.mesh(thing(l.item)), m: new Float32Array([c * k, 0, s * k, 0, 0, k, 0, 0, -s * k, 0, c * k, 0, l.x, y, l.z, 1]) }); continue; }
      if (l.item > HOOK) { this.rounds(block, l, y); continue; }
      if (l.item > 3) { this.thrown.put(items, l.item, [l.x, y, l.z], [c * .3, 1, s * .3], 2.5); continue; }
      if (l.item === 0) { block(l, .46, .32, .2, y, C.red); block(l, .2, .06, .22, y, C.white); block(l, .06, .2, .22, y, C.white); } else if (l.item === 1) { items.push({ mesh: this.cap, a: [l.x - c * .14, y - .1, l.z - s * .14], b: [l.x + c * .14, y + .1, l.z + s * .14], r: [.07, .07], tint: C.sun }, { mesh: this.cap, a: [l.x + c * .14, y + .1, l.z + s * .14], b: [l.x + c * .24, y + .17, l.z + s * .24], r: [.02, .012], tint: C.steel }); } else if (l.item === 3) { block(l, .26, .34, .22, y, C.aqua); block(l, .28, .06, .24, y, C.white, .06); block(l, .12, .06, .12, y, C.steel, .2); } else { items.push({ mesh: this.cap, a: [l.x - c * .1, y, l.z - s * .1], b: [l.x + c * .1, y, l.z + s * .1], r: [.14, .14], tint: C.white }); block(l, .05, .3, .3, y, C.red); } }
    if (level.zones) { this.gates(items, level); lookOf(eng)?.things(items, this, eng, flashes); if (eng.mode.bout) boutThings(items, this, eng, flashes, calm.matches); return; }
    for (const d of eng.level.gates) if (d.k < 1) { const { x0, x1, z0, z1, y1 } = d.box, w = x1 - x0, shift = Math.sign(d.x) * w * smooth(0, 1, d.k), slab = (sx, sy, sz, y, tint) => items.push({ mesh: this.cap2, m: new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, (x0 + x1) / 2 + shift, y, (z0 + z1) / 2, 1]), size: [sx, sy, sz], tint }); slab(w, y1, z1 - z0, y1 / 2, doorColour(eng.level.place)); slab(w, .12, z1 - z0 + .02, SIZE.low + .25, C.white); }
    /* a strip over every door: red is shut, green is open */
    for (const d of eng.level.gates) if (d.box.y1 === SIZE.doorHigh) items.push({ mesh: this.cap2, m: new Float32Array([.7, 0, 0, 0, 0, .07, 0, 0, 0, 0, .56, 0, d.x, SIZE.doorHigh + .16, d.z, 1]), size: [.7, .07, .56], glow: d.open ? [.1, 2.6, .7, 1] : [3, .07, .03, 1], noShadow: true });
  }
  /* the other player: a figure like the own one, with everything in the hands and the light on the shoulder. Against each other (`rival`) they are lit like an enemy */
  mate(items, flashes, eng, dt, night, edge = null) {
    const { mate: M, mode: { rival } } = eng, { people } = this.r; people.befriend(M.skin); let pose = this.poses.get(M); if (!pose) this.poses.set(M, pose = {}); const skin = SKINS.find(s => s.id === people.theirs), lit = night && M.torch && !M.down, { p } = M; pose.manner = skin.manner; pose.sling = skin.sling; pose.hip = skin.hip; pose.caped = skin.cape; let at = p; if (M.down) { this.mateFell ??= this.falling(M, p, pose, eng.player.p, this.news.kills[0]?.head); this.mateFell.step(dt); at = this.mateFell.at; } else { if (this.mateFell) { this.mateFell = null; pose.gait = null; } figure(M, p, dt, pose); }
    const rim = rival && !M.down && night ? edge : null; this.person('mate', M, at, pose, { glow: rim, visor: rim ? 1 : -1, lamps: lit ? [Math.max(0, -pose.side), Math.max(0, pose.side)] : [0, 0] }, night && OWN_PARTS[skin.id], rim); this.thrown.held(items, M.nade, pose); if (this.eye) this.theirSnap.draw(items, M.hook, M.down ? null : pose.tool, dt, [this.eye.x, this.eye.y, this.eye.z]); this.theirs.draw(items, flashes, pose.rod, [], dt, 1, calm.matches, this.eye && [this.eye.x, this.eye.y, this.eye.z]);
    if (M.flash > 0 && pose.muzzle) { const k = M.flash; flashes.push({ at: pose.muzzle, dir: pose.dir, reach: 7, colour: [5 * k, 2.8 * k, 1.1 * k] }); this.blaze(items, pose, (M.weapon ? 1.5 : .8) * k); this.spark(pose, smooth(0, .5, k), (M.shots || 0) * 1.7, M.weapon ? 1.6 : 1); }
    if (lit) flashes.push(this.beam(M, pose));
  }
  /* the flashlight of the other one: there is one real beam, the own; theirs is a wide, weaker light from the same place on the shoulder */
  beam(M, pose) {
    const c = Math.cos(M.pitch), d = [Math.sin(M.yaw) * c, Math.sin(M.pitch), -Math.cos(M.yaw) * c], [tall, out, wide] = pose.lamp || [1.5, .1, .15], sx = Math.cos(M.yaw) * wide * M.side, sz = Math.sin(M.yaw) * wide * M.side; return { at: [M.p.x + sx + d[0] * (out + .12), M.p.y + tall, M.p.z + sz + d[2] * (out + .12)], dir: d, reach: 11, colour: BEAM.map(v => v * .3) };
  }
  /* one person for the renderer; parts: the colours of the capsules that stand for them in the mirrors on the floor */
  person(look, P, at, pose, more = {}, parts = null, edge = null) {
    this.people.push({ look, gun: P.weapon || 0, spare: pose.spare, bones: pose.bones, at: [at.x, at.y + .95, at.z], ...more });
    if (parts) for (const q of pose.rough) this.rough.push({ ...q, who: look === 'hero' ? -1 : this.people.length, tint: parts[q.kind], glow: q.kind === 'eyes' && edge === EDGE ? GLASS : edge || undefined });
  }
  /* the ball of fire at the gun of somebody else; powder.js draws it */
  spark({ muzzle, dir }, k, seed, big = 1) { this.fires.push({ from: muzzle, dir, k, size: POWDER.small.foe * big, seed }); }
  /* fire at the muzzle: a short tongue and three thin spikes around it */
  blaze(items, { muzzle: o, dir: d }, k) {
    const u = Math.hypot(d[0], d[2]) || 1, x = [-d[2] / u, 0, d[0] / u], y = [-d[0] * d[1] / u, u, -d[2] * d[1] / u], put = (b, r0, r1, glow) => items.push({ mesh: this.cap, a: o.map((v, i) => v + d[i] * r0 * .6), b, r: [r0, r1], glow, noShadow: true }); put(o.map((v, i) => v + d[i] * .30 * k), .030 * k, .004, [3, 2.3, 1, 1]);
    for (let i = 0; i < 3; i++) { const a = (this.star || 0) + i * 2.1, c = Math.cos(a), s = Math.sin(a); put(o.map((v, j) => v + (x[j] * c + y[j] * s + d[j] * .7) * .15 * k), .013 * k, .002, [3, 1.8, .6, 1]); }
  }
  /* ammunition on the floor: a box in the colour of its kind, the special loads shine a little */
  rounds(block, l, y) { const [body, band] = ROUNDS[l.item]; block(l, .3, .2, .18, y, body); block(l, .31, .05, .19, y, band, .04); if (l.item === SHELLS) block(l, .08, .1, .08, y, C.sun, .14); }
  /* a site: shutters that roll up, and a strip over every opening: red, the area behind is not clear yet, green, it is */
  gates(items, level) {
    const put = (mesh, x, y, z, sx, sy, sz, more) => items.push({ mesh, m: new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]), size: [sx, sy, sz], ...more });
    for (const g of level.gates) if (g.k < 1 && !g.moving) { const { x0, x1, z0, z1, y0, y1 } = g.box, low = y0 + (y1 - y0) * smooth(0, 1, g.k), x = (x0 + x1) / 2, z = (z0 + z1) / 2; put(this.shutter, x, (low + y1) / 2, z, x1 - x0, y1 - low, z1 - z0, { tint: SHUT }); put(this.cap2, x, low + .08, z, x1 - x0 + .02, .16, z1 - z0 + .04, { tint: C.sun }); }
    for (const c of level.chests) if (Math.hypot(c.x - this.eye.x, c.z - this.eye.z) < 45) lid(items, put, this.cap2, c);
    if (!LEVELS.includes(level.plan)) for (const s of this.strips) { if (Math.hypot(s.x - this.eye.x, s.z - this.eye.z) > 26) continue; const free = s.to === 'exit' ? level.gates.find(g => g.id === 'exit').open : level.zones.find(q => q.id === s.to).clear; put(this.cap2, s.x, s.y, s.z, s.axis === 'v' ? .9 : .06, .07, s.axis === 'v' ? .06 : .9, { glow: free ? [.1, 2.6, .7, 1] : [3, .07, .03, 1], noShadow: true }); }
  }
  target(items, E, e, m, P) {
    if (E.life) { const r = E.shape.r * smooth(0, .12, E.pop) * (E.age > E.life - .5 ? .8 + .2 * Math.cos((E.life - E.age) * 40) : 1), c = Math.cos(E.pop * 3) * r, s = Math.sin(E.pop * 3) * r; items.push({ mesh: E.gun === 0 ? this.yellow : this.ball, m: new Float32Array([c, s, 0, 0, -s * .8, c * .8, r * .6, 0, s * .6, -c * .6, r * .8, 0, e.x, e.y, e.z, 1]), size: [r, r, r], glow: E.flash > 0 ? [2, 2, 1.8, E.flash * .6] : undefined }); return; }
    const grow = smooth(0, .35, E.pop), charge = E.charge || 0, kind = m?.attack?.kind, sq = 1 - (kind === 'low' ? .22 : kind === 'high' ? -.16 : 0) * charge, w = grow / Math.sqrt(sq), h = grow * sq, bob = E.grounded ? Math.abs(Math.sin(E.pop * 7)) * .05 : 0;
    /* leans into its movement: the lean is the warning before a turn */
    const ax = clamp(E.tilt.x, -.42, .42) + E.shove.x * 1.1, az = clamp(E.tilt.z, -.42, .42) + E.shove.z * 1.1; e = { x: e.x + E.shove.x * .45, y: e.y, z: e.z + E.shove.z * .45 }; const n = Math.hypot(ax, 1, az), up = [ax / n, 1 / n, az / n], x = [up[1], -up[0], 0], l = Math.hypot(...x), X = x.map(k => k / l), Z = [X[1] * up[2] - X[2] * up[1], X[2] * up[0] - X[0] * up[2], X[0] * up[1] - X[1] * up[0]], y = e.y + .1 + bob;
    const flash = E.flash > 0 ? [2.2, 2.1, 1.7, E.flash * .42] : charge > 0 ? [...WARN[kind || 'burst'].map(k => k * 1.6), charge * .55] : undefined;
    items.push({ mesh: this.buoy, m: new Float32Array([...X.map(k => k * w), 0, ...up.map(k => k * h), 0, ...Z.map(k => k * w), 0, e.x, y, e.z, 1]), size: [w, h, w], glow: flash });
    const top = [e.x + up[0] * 1.76 * h, y + up[1] * 1.76 * h, e.z + up[2] * 1.76 * h], fx = P.p.x - e.x, fz = P.p.z - e.z, d = Math.hypot(fx, fz) || 1; items.push({ mesh: this.cap, a: top, b: top, r: [.2 * grow, .2 * grow], tint: C.white }, { mesh: this.cap, a: [top[0] + fx / d * .1, top[1], top[2] + fz / d * .1], b: [top[0] + fx / d * .12, top[1], top[2] + fz / d * .12], r: [.12 * grow, .11 * grow], tint: C.navy, glow: charge > 0 ? [...WARN[kind || 'burst'].map(k => k * 2.4), .4 + .6 * charge] : [0, 0, 0, 0] });
  }
}
/* where the other pellets of the friend went: only the first one is told over the line, the rest is a picture */
function around([x, y, z], to, weapon) {
  const { pellets = 1, aimed } = GUNS[weapon], far = Math.hypot(to.x - x, to.y - y, to.z - z) * Math.tan(aimed), off = () => (Math.random() * 2 - 1) * far; return Array.from({ length: pellets - 1 }, () => ({ x: to.x + off(), y: to.y + off(), z: to.z + off() }));
}
const CHEST = hex('#3b6b63'), ROUNDS = { [LIGHT_ROUNDS]: [hex('#5b6b46'), C.sun], [HEAVY]: [hex('#6b4a2c'), C.white], [SHELLS]: [C.red, C.white], [PIERCE]: [hex('#2b2f33'), hex('#e8edf0')], [SHOCK]: [hex('#2b2f33'), C.aqua] };   // ammunition on the floor: the box and its band
/* the lid of a crate: it turns round its back edge; the lamp on the front is lit as long as there is something in it */
const WAY = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
function lid(items, put, mesh, c) {
  const [fx, fz] = WAY[c.way], { box: b } = c, long = fx ? b.z1 - b.z0 : b.x1 - b.x0, deep = fx ? b.x1 - b.x0 : b.z1 - b.z0, w = long + .04, d = deep + .04, t = .12, a = smooth(0, 1, c.k) * 1.9, s = Math.sin(a), k = Math.cos(a), F = [fx * k, s, fz * k], U = [-fx * s, k, -fz * s], W = [fz, 0, -fx], h = [c.x - fx * d / 2, b.y1 - t, c.z - fz * d / 2], m = h.map((v, i) => v + F[i] * d / 2 + U[i] * t / 2);
  items.push({ mesh, m: new Float32Array([...W.map(v => v * w), 0, ...U.map(v => v * t), 0, ...F.map(v => v * d), 0, ...m, 1]), size: [w, t, d], tint: CHEST });
  const on = !c.open || c.holds.length > 0; put(mesh, c.x + fx * (deep / 2 + .01), b.y1 - .22, c.z + fz * (deep / 2 + .01), fx ? .03 : .16, .06, fx ? .16 : .03, on ? { glow: [2.6, 1.7, .25, 1], noShadow: true } : { tint: [.05, .05, .05] });
}
const cubeOf = m => { const o = cube(); for (let i = 9; i < o.length; i += 10) o[i] = m; return o; };
/* an expanding hoop that follows the slope of the floor */
function ring(cx, cz, radius, from, to, inset) {
  const o = new Float32Array(RING * 6 * STRIDE); let k = 0; const v = (a, y, r) => { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, u = [x, floor(clamp(x, -12.5, 12.5), z) + y, z, Math.cos(a), .3, Math.sin(a), 1, 1, 1, 0]; o.set(u, k); k += STRIDE; };
  for (let i = 0; i < RING; i++) { const a = i / RING * 2 * Math.PI, b = (i + 1) / RING * 2 * Math.PI, y0 = from, y1 = to, r1 = radius - inset; for (const [q, y, r] of [[a, y0, radius], [b, y0, radius], [b, y1, r1], [a, y0, radius], [b, y1, r1], [a, y1, r1]]) v(q, y, r); }
  return o;
}
