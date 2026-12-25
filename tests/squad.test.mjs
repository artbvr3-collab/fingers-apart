/* node --test tests/squad.test.mjs   what the enemies of a site do together (js/core/squad.js) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { Foe } from '../js/core/foe.js';
import { Crew, within, MOST } from '../js/core/squad.js';
import { site, zoneAt } from '../js/core/site.js';
import { SITES } from '../js/core/sites.js';
import { Floors } from '../js/core/nav.js';
import { clear, setLevel } from '../js/core/world.js';
import { rng, wrap } from '../js/core/util.js';
import { Bot } from './bot.mjs';
import { figure } from '../js/figure.js';
import { MARCH } from '../js/moves.js';
import { BONE } from '../js/bones.js';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, DEG = Math.PI / 180;
/* a run with nobody in it, all gates open, the player somewhere: who stands where comes from the test */
function stage(place, at, seed = 1, level = 7) {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level, place }); for (const g of m.level.gates) if (g.id !== 'exit') g.open = true; m.t = 1; m.progress = () => {}; e.foes = []; move(e, at); for (let i = 0; i < 40; i++) go(e);
  return { e, m, zone: id => m.level.zones.find(z => z.id === id) };
}
const move = (e, [x, v, y = 0]) => { e.player.p = { x, y, z: -v }; e.player.v = { x: 0, y: 0, z: 0 }; }, go = e => { e.player.hp = 100; e.player.shield = 70; e.frame(1 / 60, idle); e.events.length = 0; };
const put = (s, zone, kind, spot, seed = 5) => { const f = new Foe(kind, spot, rng(seed), { ...s.e.player.p }, 0); f.zone = zone; f.from = {}; f.spots = zone.spots; s.e.foes.push(f); return f; };
const bearing = (p, f) => Math.atan2(f.p.x - p.x, p.z - f.p.z);

test('who is what: teams only where there are two, rats, and the same seed gives the same people', () => {
  const seen = { team: 0, rat: 0, lone: 0 }, cast = seed => { const m = new Site(new Engine(defaultSettings()), { rand: rng(seed), level: 5, place: 'factory' }); return m.level.zones.map(z => { if (z.team) { seen.team++; assert.ok(z.cast.length > 1); assert.ok(!z.cast.some(c => c.kind === 'rat')); } else for (const c of z.cast) seen[c.kind === 'rat' ? 'rat' : 'lone']++; assert.ok(z.cast.filter(c => c.kind === 'rat').length < 2); assert.ok(z.cast.length <= MOST); return z.cast.map(c => c.kind + c.spot.x); }).join(); };
  for (let i = 0; i < 20; i++) assert.equal(cast(i), cast(i)); assert.ok(Math.min(...Object.values(seen)) > 15, JSON.stringify(seen));
});

for (const { id } of SITES) test(`${id}: never a crowd: at most one enemy of the building has business outside the own area, in whole runs`, () => {
  let helps = 0, rounds = 0, far = 0, all = 0; for (const seed of id === 'factory' ? [21, 22] : [21, 22, 23, 24, 25, 26]) {   // one run alone says little: in the Institute the ways between the floors of an area, on the Quay those round the balcony lead through others, 0 to 12 % of a run, once 30; over 18 runs it is 1 to 2.3 %, over six up to 5
    const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level: 6, place: id }), bot = new Bot({ skill: .8 });
    for (let i = 0; !m.over && !m.final && i < 60 * 600; i++) {
      e.frame(1 / 60, bot.input(e, 1 / 60)); e.events.length = 0; const own = e.foes.filter(f => !f.down && !f.hunt && f !== m.crew.out?.f && !m.crew.roams(f)); all++;
      for (const f of own) { assert.equal(f.spot.zone, f.zone.id, `${f.kind} of ${f.zone.id}, ${f.task?.why}`); if (f.task?.at) assert.ok(within(f.zone, f.task.at, 4), `${f.task.why} of ${f.zone.id}`); } if (own.some(f => !within(f.zone, f.p, 6))) far++;
    }
    helps += m.crew.count.help; rounds += m.crew.count.flank;
  } assert.ok(far / all < .06, `${far} of ${all}: ways through other areas are short and rare`); assert.ok(helps > 0 && rounds > 4, `${helps} came to help, ${rounds} went round`);
});

/* areas of both maps, and a place in them where the player stands */
const FIGHTS = { factory: [['hall', [3.6, 16.2]], ['packing', [15.6, 19]], ['foundry', [6, 37]]], institute: [['clean', [-15.4, 10.6]], ['chamber', [3, 39]], ['deck', [2, 39.4, 6.8]]], quay: [['concourse', [1.4, 22]], ['cafe', [18.4, 29.6]], ['offices', [-15.4, 24.4, 3.4]]], cistern: [['forest', [-6.6, 23.4]], ['valves', [14.6, 40]], ['gauges', [-3.2, 8.6, 3.4]]] };
for (const { id } of SITES) test(`${id}: a team of three gets around the player: two see him from different sides`, () => {
  let good = 0, all = 0; for (const [area, at] of FIGHTS[id]) for (let seed = 1; seed < 5; seed++) {
    const s = stage(id, at, seed, 9), z = s.zone(area), { p } = s.e.player; assert.equal(zoneAt(s.m.level.zones, p), area); z.team = true; const r = rng(seed * 7), start = z.spots.filter(q => q.y === z.y && Math.hypot(q.x - p.x, q.z - p.z) > 6), side = start.sort((a, b) => a.x - b.x || a.z - b.z).slice(0, 5); for (const kind of ['camper', 'runner', 'pusher']) put(s, z, kind, side.splice(Math.floor(r() * side.length), 1)[0], seed);
    s.e.foes[0].hear(p); let wide = 0; for (let i = 0; i < 60 * 20; i++) { go(s.e); const eyes = s.e.foes.filter(f => f.see).map(f => bearing(p, f)); if (eyes.some(a => eyes.some(b => Math.abs(wrap(a - b)) > 50 * DEG))) wide++; } all++; if (wide > 60) good++;
  } assert.ok(good / all >= .75, `${good} of ${all}`);
});

test('nobody knows more than somebody saw or heard: the player is gone, a pusher looks around there and goes home', () => {
  const s = stage('factory', [0, 14]), z = s.zone('hall'); z.team = false; const f = put(s, z, 'pusher', z.spots.find(q => q.x === 9.9)); f.hear(s.e.player.p); const was = { ...s.e.player.p }; move(s.e, [-20.9, 3.9]); let near = Infinity;
  for (let i = 0; i < 60 * 45; i++) { go(s.e); near = Math.min(near, Math.hypot(f.p.x - was.x, f.p.z - was.z)); assert.ok(within(z, f.p), 'stays in its area'); if (f.at) assert.ok(Math.hypot(f.at.x - was.x, f.at.z - was.z) < .1); }
  assert.ok(near < 1.5, `went there: ${near}`); assert.equal(f.alert, false); assert.ok(Math.hypot(f.p.x - f.home.x, f.p.z - f.home.z) < 1, 'home again'); assert.equal(s.m.crew.count.search, 1);
});

test('one neighbour comes to help, only once for an area, not from an area that would be empty then, and goes home when the player is gone', () => {
  const s = stage('factory', [3.6, 16.2], 3, 10), hall = s.zone('hall'), pack = s.zone('packing'), dock = s.zone('dock'); s.m.foe = { ...s.m.foe, help: 1, flank: 0 }; hall.team = pack.team = false;
  const first = put(s, hall, 'camper', hall.spots.find(q => q.x === -10)), a = put(s, pack, 'runner', pack.spots.find(q => q.x === 15.7)), b = put(s, pack, 'pusher', pack.spots.find(q => q.x === 13.7)), alone = put(s, dock, 'pusher', dock.spots[1]); let came = 0;
  for (let i = 0; i < 60 * 25; i++) { if (i % 60 === 0) first.hear(s.e.player.p); go(s.e); const o = s.m.crew.out?.f; if (o) { assert.ok(o === a || o === b); if (within(hall, o.p, 0)) came++; } } assert.equal(s.m.crew.count.help, 1); assert.ok(came > 60, `${came}`); assert.ok(within(dock, alone.p));
  move(s.e, [-20.9, 3.9]); for (let i = 0; i < 60 * 60; i++) go(s.e); assert.equal(s.m.crew.out, null); assert.ok(within(pack, a.p) && within(pack, b.p), 'home again'); assert.equal(s.m.crew.count.help, 1);
});

test('a rat sits still and does not shoot from afar, comes out when the player is near, and changes its place after that', () => {
  const s = stage('factory', [0, 13.4]), z = s.zone('hall'); z.team = false; s.e.face(0); const spot = z.spots.find(q => q.x === 6.8 && q.out.x === 5), f = put(s, z, 'rat', spot); let shots = 0; s.m.shoot = () => { shots++; };
  for (let i = 0; i < 60 * 8; i++) { go(s.e); s.e.face(Math.atan2(f.p.x - s.e.player.p.x, s.e.player.p.z - f.p.z)); } assert.equal(shots, 0); assert.ok(Math.hypot(f.p.x - spot.x, f.p.z - spot.z) < .4, 'in its place');
  move(s.e, [2.6, 28.4]); for (let i = 0; i < 60 * 12; i++) go(s.e); assert.ok(s.m.crew.count.strike > 0); assert.ok(shots > 0); move(s.e, [-20.9, 3.9]); for (let i = 0; i < 60 * 8; i++) go(s.e); if (s.m.crew.count.strike > 1) assert.notEqual(f.spot, spot);
});

for (const plan of SITES) test(`${plan.id}: the way round is less in view of the player than the shortest one, and nearly always there is one`, () => {
  const l = site(plan), n = new Floors(l), c = new Crew(l, n, rng(1)), r = rng(4); setLevel(l); c.foes = []; let ways = 0, some = 0, all = 0, hidden = 0, open = 0;
  const seen = (f, from, at) => { let p = from, k = 0, v = 0; for (let i = 0; i < 200; i++) { const q = n.ahead(f, p.x, p.z, p.y); if (!q) break; k++; if (clear({ ...at, y: at.y + 1.5 }, { x: q.x, y: q.y + 1.1, z: q.z })) v++; p = q; } return v; };
  for (const z of l.zones) for (let i = 0; i < 14; i++) {
    const any = () => z.spots[Math.floor(r() * z.spots.length)], at = i % 2 ? z.at : any().out, a = any(), b = any(), pin = c.post({ p: a, spot: a, at }, at, z.spots); if (!pin) continue; all++; const f = { p: b, spot: b, at, zone: z }, s = c.post(f, at, z.spots, { side: Math.atan2(pin.out.x - at.x, at.z - pin.out.z), least: 36 * DEG, most: 32, walk: true }); if (!s) continue; some++;
    if (Math.hypot(s.out.x - b.x, s.out.z - b.z) < 3) continue; assert.ok(c.go(f, s, at, 'flank')); ways++; hidden += seen(f.task.way, b, at); open += seen(n.field(s.out.x, s.out.z, s.out.y), b, at);
  } setLevel(null); assert.ok(some / all > .6, `${some} of ${all}`); assert.ok(ways > 20 && hidden < open * .88, `steps in view: ${hidden}, straight ${open}`);
});

/* the player hits somebody ten times a second for a while, whenever there is something to hit, without doing damage; what the one who is hit does */
const HALL = [0, 13.4], open = (p, q, up) => clear({ x: p.x, y: p.y + 1.5, z: p.z }, { x: q.x, y: (q.y || 0) + up, z: q.z });
function under(kind, seed, { time = 2, area = 'hall', at = HALL, team = false } = {}) {
  const s = stage('factory', at, seed), z = s.zone(area), { p } = s.e.player, r = rng(seed * 11); z.team = team; const place = q => kind === 'rat' ? q : q.out, spots = z.spots.filter(q => { const o = place(q), d = Math.hypot(o.x - p.x, o.z - p.z); return Math.abs(q.y - p.y) < .5 && d > 4.5 && d < 17 && open(p, o, kind === 'rat' ? 1 : 1.4); }); assert.ok(spots.length > 1, `${kind}: ${spots.length} places`);
  const f = put(s, z, kind, spots[Math.floor(r() * spots.length)], seed), from = { ...place(f.spot) }; f.p = { ...f.p, x: from.x, z: from.z }; const o = { s, f, z, shots: 0, far: 0, still: 0, answers: new Set(), was: f.spot }, shoot = s.m.shoot.bind(s.m); s.m.shoot = (q, y) => { if (q === f) o.shots++; shoot(q, y); };
  for (let i = 0; i < 60 * time; i++) { if (i % 6 === 0 && open(p, f.p, f.shape.mid)) { f.hit(); f.hear(p, false, true); } go(s.e); o.far = Math.max(o.far, Math.hypot(f.p.x - from.x, f.p.z - from.z)); if (f.answer) o.answers.add(f.answer.do); if (i > 45 && f.see && f.speed < .3 && !f.burst) o.still++; } return o;
}
for (const kind of ['camper', 'runner', 'pusher', 'rat']) test(`a ${kind} that is shot at moves or shoots back, and not always in the same way`, () => {
  const all = new Set(); let still = 0; for (let seed = 1; seed <= 16; seed++) { const o = under(kind, seed); assert.ok(o.far > .5 || o.shots > 0, `seed ${seed}: ${o.far.toFixed(2)} m, ${o.shots} shots`); still += o.still / 75; for (const a of o.answers) all.add(a); }
  assert.ok(all.size >= 3, [...all].join()); assert.ok(still / 16 < .3, `in view, standing, not shooting: ${(still / 16).toFixed(2)}`);
});

test('a rat that has been found shoots back or runs to another place', () => {
  let shot = 0, ran = 0; for (let seed = 1; seed <= 16; seed++) { const o = under('rat', seed, { time: 4 }); if (o.shots) shot++; if (o.f.spot !== o.was) ran++; assert.ok(o.shots || o.f.spot !== o.was, `seed ${seed}`); } assert.ok(shot > 3 && ran > 3, `${shot} shot, ${ran} ran`);
});

test('nobody changes an empty magazine in view of the player when there is somewhere to go', () => {
  let open = 0, still = 0, all = 0; for (const kind of ['camper', 'runner', 'pusher']) for (let seed = 1; seed <= 6; seed++) { const { s, f } = under(kind, seed, { time: .5 }); f.answer = null; f.burst = 0; f.ammo = 0; go(s.e); for (let i = 0; i < 60 * 2.8; i++) { go(s.e); if (i > 60) { all++; if (f.see) open++; if (f.see && f.speed < .3) still++; } } }
  const share = `in view ${(open / all).toFixed(2)}, standing there ${(still / all).toFixed(2)}`; console.log(share); assert.ok(open / all < .5 && still / all < .1, share);
});

test('shots at one wake the room: loners too, not in the same moment, and one of them comes', () => {
  let came = 0; for (let seed = 1; seed <= 10; seed++) {
    const s = stage('factory', HALL, seed), z = s.zone('hall'), { p } = s.e.player; z.team = false; const far = z.spots.filter(q => Math.abs(q.y - p.y) < .5 && Math.hypot(q.x - p.x, q.z - p.z) > 8), r = rng(seed * 3), foes = ['camper', 'runner', 'pusher'].map(k => put(s, z, k, far.splice(Math.floor(r() * far.length), 1)[0], seed)), first = foes[0], start = foes.map(f => Math.hypot(f.p.x - p.x, f.p.z - p.z)), late = new Set();
    let near = Infinity; for (let i = 0; i < 60 * 8; i++) { if (i < 180 && i % 6 === 0) { first.hit(); first.hear(p, false, true); } go(s.e); for (const f of foes.slice(1)) { if (f.task?.late > 0) late.add(f.task.late.toFixed(2)); near = Math.min(near, Math.hypot(f.p.x - p.x, f.p.z - p.z) - start[foes.indexOf(f)]); } }
    assert.ok(foes.every(f => f.alert && f.task), `seed ${seed}: ${foes.map(f => f.kind + f.alert + f.task?.why)}`); if (near < -3) came++;
  } assert.ok(came >= 7, `${came} of 10`);
});

/* the team that roams (js/core/roam.js), on every map that has one */
const ASIDE = { quay: [[-13.2, 31.7, -3.4], [-16, 2]], cistern: [[-11.8, 7.6], [-11.8, 7.6]] };   // where the player is out of everybody's way: while the team walks, and after it fell back
const ROAM = SITES.filter(p => p.roam), alive = f => f.dead <= 0 && !f.down;
/* the areas of the enemies as they count, and as they stand */
const crowds = m => { const own = {}, there = {}; for (const f of m.eng.foes) if (alive(f) && f !== m.crew.out?.f) { const z = m.crew.roams(f) ? f.task?.room || (f.task?.spot || f.spot).zone : f.zone.id, p = m.at(f.p); own[z] = (own[z] || 0) + 1; there[p] = (there[p] || 0) + 1; } return [own, there].map(o => Math.max(0, ...Object.values(o))); };
const band = (s, plan, kinds = ['camper', 'runner', 'pusher']) => { const z = s.zone(plan.roam.from); return kinds.map((k, i) => put(s, z, k, z.spots.filter(q => q.y === z.y)[i * 2], 5 + i)); };

for (const plan of ROAM) test(`${plan.id}: the team walks from the hall through the rooms next to it and back, together, and leaves rooms alone that are full`, () => {
  for (const seed of [1, 2]) {
    const s = stage(plan.id, ASIDE[plan.id][0], seed, 5), { crew } = s.m, men = band(s, plan), full = s.zone(plan.roam.rooms[0]), seen = new Map(), start = { ...s.e.player.p }; full.spots.slice(0, 3).forEach(q => put(s, full, 'camper', q)); let apart = 0, n = 0, turns = 0, last = null;
    for (let i = 0; i < 60 * 240; i++) {
      go(s.e); s.e.player.p = { ...start }; if (i % 6) continue; n++; const at = men.map(f => s.m.at(f.p)), room = at.every(a => a === at[0]) ? at[0] : null; if (room) { seen.set(room, (seen.get(room) || 0) + 1); if (room !== last) { turns++; last = room; } }
      if (Math.max(...men.map(f => Math.hypot(f.p.x - men[0].p.x, f.p.z - men[0].p.z))) > 24) apart++; assert.ok(crowds(s.m)[0] <= MOST); assert.ok(men.every(f => f.task?.why !== 'walk' || s.m.at(f.spot) !== full.id), 'nobody goes there to stay; the way to another room may lead through it'); assert.ok(men.every(f => crew.roam.where(f.p) || !f.task || f.task.why === 'walk'), at.join());
    }
    assert.ok(seen.size >= 4 && seen.has(plan.roam.from), [...seen.keys()].join()); assert.ok((seen.get(full.id) || 0) < n * .01, `${seen.get(full.id)} of ${n} in the full room`); assert.ok(turns >= 6, `${turns} times all in another room`); assert.ok(apart / n < .15, `far from each other ${(apart / n).toFixed(2)}`); assert.ok(crew.roam.count.walk >= 6);
  }
});

for (const plan of ROAM) test(`${plan.id}: hit hard, the team falls back out of sight and comes again from another side, and knows no more than it saw or heard`, () => {
  let hid = 0, side = 0, all = 0, rooms = 0; for (let seed = 1; seed <= 8; seed++) {
    const s = stage(plan.id, FIGHTS[plan.id][0][1], seed, 6), { roam } = s.m.crew, men = band(s, plan), { p } = s.e.player; for (const f of men) f.hear(p); for (let i = 0; i < 60 * 5; i++) go(s.e); const f = men.find(q => q.see) || men[0], was = { ...p }; f.shield = 0; f.hear(p); for (let i = 0; i < 60 && !roam.back; i++) go(s.e); if (!roam.back) continue; all++;
    const base = roam.back.side; let out = false; for (let i = 0; i < 60 * 16 && roam.back && roam.back.state !== 'come'; i++) { go(s.e); if (roam.back?.state === 'wait' && !men.some(q => q.see)) out = true; } if (out) hid++; if (men.some(q => s.m.at(q.p) !== s.m.at(was))) rooms++;
    const from = { ...p }; move(s.e, ASIDE[plan.id][1]); let turned = 0; for (let i = 0; i < 60 * 14 && roam.back; i++) { go(s.e); for (const q of men) { if (q.at) assert.ok(Math.hypot(q.at.x - from.x, q.at.z - from.z) < 1, 'only where somebody saw the player last'); if (q.task?.why === 'again') turned = Math.max(turned, Math.abs(wrap(Math.atan2(q.task.spot.out.x - from.x, from.z - q.task.spot.out.z) - base))); } } if (turned > 35 * DEG) side++;
  } const o = `${all} fell back, ${hid} out of sight, ${rooms} into another room, ${side} came from another side`; console.log(o); assert.ok(all >= 7 && hid >= all * .7 && rooms >= all * .5 && side >= all * .7, o);
});

for (const plan of ROAM) test(`${plan.id}: never more than three together in whole runs, the roaming team too`, () => {
  let all = 0, packed = 0, back = 0; for (const [seed, level] of [[31, 3], [32, 6], [33, 9]]) {
    const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level, place: plan.id }), bot = new Bot({ skill: .8 }); let last = 0;
    for (let i = 0; !m.over && !m.final && i < 60 * 600; i++) { e.frame(1 / 60, bot.input(e, 1 / 60)); e.events.length = 0; const [own, there] = crowds(m); assert.ok(own <= MOST, `${own} in an area`); all++; if (there > MOST) packed++; const n = m.crew.roam.count.back; if (n > last) back++; last = n; }
  } /* people on their way through: 2 to 2.5% on average, but a single run has anything from 0 to 9% (2026-12-24, 32 runs), so three runs cannot promise less */
  assert.ok(packed / all < .06, `more than three passing through: ${packed} of ${all}`); assert.ok(back > 1, `${back}`);
});
/* the figure reads fields of whoever it draws: one of the same name in Foe, meant otherwise, once put the gun of everybody who was hit on their back, and they fired with hanging arms */
for (const { id } of SITES) test(`${id}: whoever fires has the gun up and looks along it, also after a hit`, () => {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(2), level: 5, place: id }), bot = new Bot({ skill: .8 }), poses = new Map(); let shots = 0, struck = 0;
  for (let i = 0; !m.over && i < 60 * 60; i++) {
    const ammo = new Map(e.foes.map(f => [f, f.ammo])); e.frame(1 / 60, bot.input(e, 1 / 60)); e.events.length = 0;
    for (const f of e.foes) {
      if (!poses.has(f)) poses.set(f, { manner: MARCH }); const pose = poses.get(f); figure(f, f.p, 1 / 60, pose); if (f.dead > 0 || !(f.ammo < ammo.get(f))) continue; shots++; if (f.exposed) struck++;
      const c = Math.cos(f.pitch), along = Math.sin(f.yaw) * c * pose.dir[0] + Math.sin(f.pitch) * pose.dir[1] - Math.cos(f.yaw) * c * pose.dir[2], M = pose.bones, drop = [0, 1].map(k => M[(BONE.arm[k] + 1) * 12 + 7] - M[(BONE.arm[k] + 4) * 12 + 7]);
      assert.ok(along > .98, `${(Math.acos(along) / DEG).toFixed()}° beside its aim after ${(i / 60).toFixed(1)} s, ${f.kind}`); assert.ok(Math.abs(M[BONE.gun * 12 + 7] - f.p.y - (f.low > .5 ? .9 : 1.35)) < .5 && drop.every(Number.isFinite), 'the gun is not at the shoulder');
    }
  }
  assert.ok(shots > 40 && struck > 5, `${shots} shots, ${struck} of them after a hit`);
});
