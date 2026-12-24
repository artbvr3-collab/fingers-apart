/* What the enemies of a site do together. An enemy alone (foe.js) sees, shoots, hides and walks; the crew gives it a task when there
   is something better to do than what its kind does. Nobody here knows where the player is: only what somebody has seen or heard, and how long ago.
     Areas: everybody belongs to one and stays in it, or in its doorways. Only ONE enemy of the whole building may be away at a time
       (`out`): either one who comes to help the neighbours, once per area, or one who goes round through another door.
     Never more than three in an area (MOST). Whoever hears shooting there tells the others: a team at once, loners later, and rarely with somebody who goes round.
     Teams: some areas with two or more. They tell each other what they see. One keeps the player busy (`pin`), one goes round to where he
       sees the player from the side, by a way the player does not see (`flank`), a third watches the way out (`guard`), a fourth may come closer.
     Loners: do what their kind does, each for himself, until the shooting has gone on for a moment.
     Rats: sit still in a hiding place, and come out when the player is near or looks away; then they move to another one. Shot at, they fight or run to another one.
     Roaming (roam.js): a plan may let the team of one area walk through the rooms next to it, all of which are its ground then (`spots`, `on`).
     Lost: one goes to look where the player was last seen and into the hiding places near by; after that everybody goes home.
   All of it lives from the tables of the plan (hiding places, holes, links), so a new map needs nothing of its own. */
import { clamp, wrap } from './util.js';
import { clear } from './world.js';
import { CELL } from './nav.js';
import { zoneAt } from './site.js';
import { Roam } from './roam.js';

export const TEAM = .7, RAT = { alone: .4, among: .25 };            // how often two or more are a team; how often somebody is a rat: alone in an area, among loners
export const MOST = 3;                                              // enemies in an area
export const EDGE = 3;                                             // metres past its area an enemy may go
const TICK = .25, KEEP = 6, MOVED = 5, STALE = 8, CALM = 14;       // seconds between two thoughts of an area; a plan holds that long at least, unless the player is that many metres away from where it was made for; seconds without news until they search, until those who cannot search calm down
const SIDE = 55 * Math.PI / 180, LESS = 36 * Math.PI / 180, NEAR = 3.5, FAR = 17;             // from the side: at least this angle between two who shoot, or this one where the place has nothing better; metres from a post to the player
const ROUND = 32, HELP = 40, REST = 15, STAY = 30;                 // metres of the longest way round, of the longest way to help; seconds until the next one may leave its area, and the longest time away
const LOOSE = { call: 1.6, flank: .35 }, COME = .65, LATE = [.5, 3];   // loners: how much longer until all know, how often one goes round, both as shares of a team's; how often the next one comes at the player rather than watches the way out; the first moment after the shots, in times of `react`
const OPEN = 8, SLACK = 40, SEARCH = 3;                            // how much longer a way feels in view of the player; spare cost around a way; hiding places to look into
const STRIKE = { near: 7, back: 15, turned: 75 * Math.PI / 180, time: 2.4, rest: 3.5 };   // a rat comes out: metres, metres behind the back of the player, how far the player looks away; seconds out, seconds between
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), away = (a, b) => Math.hypot(a.x - b.x, (a.y || 0) - (b.y || 0), a.z - b.z), copy = p => ({ x: p.x, y: p.y || 0, z: p.z });
const eye = (p, h = 1.5) => ({ x: p.x, y: (p.y || 0) + h, z: p.z }), sees = (p, at) => clear(eye(p), eye(at, 1.15), .05), from = (at, p) => Math.atan2(p.x - at.x, at.z - p.z);
/* past the edge of an area by no more than `room` metres, on its own floor */
export const within = (z, p, room = EDGE) => { const [a, b, c, d, e, f] = z.rect, v = -p.z; return Math.hypot(p.x - clamp(p.x, a, c), v - clamp(v, b, d)) <= room && p.y > e - .6 && p.y < f; };

/* Who is what: changes the cast of the areas, before anybody stands there. Own dice, so the rest of a run stays what its seed makes of it. */
export function mix(zones, rand) {
  for (const z of zones) { if (z.cast.length > MOST) z.cast.length = MOST; z.team = z.cast.length > 1 && rand() < TEAM; z.helped = false; if (z.team) continue; for (const c of z.cast) if (rand() < (z.cast.length > 1 ? RAT.among : RAT.alone)) { c.kind = 'rat'; break; } }
}

export class Crew {
  constructor(level, nav, rand) {
    Object.assign(this, { level, nav, rand, bands: new Map(), out: null, rest: 0, turn: 0, wait: 0, count: { help: 0, flank: 0, guard: 0, search: 0, strike: 0 } }); const next = this.next = new Map(level.zones.map(z => [z.id, new Set()]));
    this.ways = level.holes.filter(h => h.from && h.to); for (const [a, b] of [...this.ways.map(h => [h.from, h.to]), ...level.plan.links]) { next.get(a).add(b); next.get(b).add(a); }
    this.roam = level.plan.roam ? new Roam(this, level.plan.roam) : null;
  }
  /* the ground of somebody: his area, for the roaming team all its rooms as long as there is room for one more */
  roams(f) { return !!this.roam?.has(f); }
  spots(f) { return this.roams(f) ? this.roam.spots : f.zone.spots; }
  on(f, p, room = EDGE) { if (!this.roams(f)) return within(f.zone, p, room); const z = this.roam.where(p); return !!z && !this.roam.full(z.id, f, MOST); }
  zone(id) { return this.level.zones.find(z => z.id === id); }
  /* after a knockdown everybody is new */
  reset() { this.bands.clear(); this.out = null; this.rest = 0; this.roam?.reset(); }
  /* foes: all of them; k: the numbers of the level */
  step(h, P, foes, k) {
    this.rest = Math.max(0, this.rest - h); this.foes = foes; for (const f of foes) { f.home ??= f.spot; if (f.task) f.task.t += h; } for (const b of this.bands.values()) { b.age += h; b.calm += h; b.pause = Math.max(0, b.pause - h); }
    if ((this.wait -= h) > 0) return; const live = foes.filter(f => f.dead <= 0 && !f.down), by = new Map(); for (const f of live) { if (!by.has(f.zone)) by.set(f.zone, []); by.get(f.zone).push(f); }
    for (const z of [...this.bands.keys()]) if (!by.has(z)) this.bands.delete(z); const all = [...by.keys()]; this.wait = TICK / (all.length + 1); if (!all.length) { this.out = null; return; }
    if (this.out && !live.includes(this.out.f)) this.back(); this.turn = (this.turn + 1) % (all.length + 1); if (this.turn === all.length) { this.away(P, k); return; }   // one area at a time
    const z = all[this.turn]; if (!this.bands.has(z)) this.bands.set(z, { zone: z, age: 0, calm: 0, pause: 0, heard: 0, plan: null, search: null }); this.think(this.bands.get(z), by.get(z), P, k);
  }
  think(b, all, P, k) {
    const { zone: z } = b, up = P.down <= 0; b.all = all; for (const f of all) if (f.kind === 'rat') this.rat(f, P, up);
    const men = all.filter(f => f.kind !== 'rat' && f !== this.out?.f), src = men.reduce((a, f) => f.news < (a?.news ?? Infinity) ? f : a, null), news = src?.news ?? Infinity; b.men = men; b.news = news; b.at = src?.at; if (men.length && this.roams(men[0]) && this.roam.step(b, men, src, k, MOST)) return; if (!src?.at) { b.heard = 0; return; }
    if (news > STALE) { b.plan = null; b.heard = 0; this.look(b, men, k); return; } if (b.search) { b.search = null; for (const f of men) if (f.task?.why === 'search') f.task = null; }
    b.heard += TICK; const team = men.length > 1, call = k.call * (z.team || src.hunt ? 1 : LOOSE.call); if (team && b.heard > call) for (const f of men) if (f !== src && !f.see) { f.at = copy(src.at); f.news = Math.max(news, .05); f.alert = true; }   // told by the others
    if (!team || b.heard < call) { for (const f of men) if (f.at) this.alone(f, b); return; }
    const p = b.plan, gone = p && (p.men.some(f => !men.includes(f) && f !== this.out?.f) || p.men.some(f => f.task?.failed)); if (!p || gone || b.age > KEEP && (flat(p.at, src.at) > MOVED || Math.abs(p.at.y - src.at.y) > 1 || b.age > KEEP * 2.5 && !p.men.some(f => f.task?.why === 'flank' && !f.task.done))) this.plan(b, men, src, k);
    this.settle(men, src); const pin = b.plan?.pin; if (pin && !pin.see && pin.lost < 4 && b.pause <= 0 && b.plan.men.some(f => f.task?.why === 'flank' && f.task.do === 'go') && pin.speed < 1 && sees(pin.p, pin.at)) { pin.cover = true; b.pause = 2.2; }   // shoots at the corner while the other one walks
  }
  /* a loner: may not follow the player out of its area, but watch the way */
  alone(f, b) {
    if (f.kind !== 'pusher' || f.hunt) { if (f.task && !f.task.keep) f.task = null; return; } if (this.on(f, f.at)) { f.task = null; return; }
    if (f.task?.why === 'door' && flat(f.task.for, f.at) < MOVED) return; const s = this.post(f, f.at, this.spots(f)) || f.home; this.hold(f, s, 'door');
  }
  plan(b, men, src, k) {
    const at = copy(src.at), z = b.zone, left = [...men], take = (score, ok = () => true) => { const l = left.filter(ok).sort((p, q) => score(p) - score(q))[0]; if (l) left.splice(left.indexOf(l), 1); return l; }, fresh = !b.plan, tight = z.team || src.hunt; b.age = 0; for (const f of men) if (!f.task?.keep) f.task = null;
    const pin = take(f => (f.see ? 0 : 6) + (f.kind === 'camper' ? 0 : 2) + flat(f.p, at) * .1), spots = this.spots(pin), near = this.on(pin, at), plan = b.plan = { at, pin, men: [...men] }, own = this.post(pin, at, spots, { most: 14 }); if (own) this.hold(pin, own, 'pin'); else if (!near && !pin.hunt) this.hold(pin, pin.home, 'pin');
    const busy = this.out && !men.includes(this.out.f); if (left.length && this.rand() < k.flank * (tight ? 1 : LOOSE.flank)) {
      const f = take(q => (q.kind === 'runner' ? 0 : q.kind === 'pusher' ? 2 : 4) + flat(q.p, at) * .1), other = this.zone(zoneAt(this.level.zones, at)), base = from(at, own ? own.out : pin.p), far = f.hunt || !busy && this.rest <= 0 && other && this.next.get(z.id).has(other.id), pool = far && other && other !== z && !this.roams(f) ? [...z.spots, ...other.spots] : spots;
      const o = { side: base, most: ROUND, walk: true }, s = this.post(f, at, pool, o) || this.post(f, at, pool, { ...o, least: LESS }); if (s && this.go(f, s, at, 'flank')) { this.count.flank++; if (s.zone !== z.id && !f.hunt && !this.roams(f)) this.leave(f, 'flank', at); } else left.push(f);
    }
    const press = () => { const f = near || src.hunt ? take(q => q.kind === 'pusher' ? 0 : q.kind === 'runner' ? 1 : 3, q => q.kind !== 'camper' || q.hunt) : null; if (f) f.task = { do: 'press', why: 'press', t: 0, room: this.roams(f) ? this.roam.where(at)?.id : undefined }; return f; }, came = this.rand() < COME && press();   // one comes closer, never two through the same door
    if (left.length) { const g = take(q => q.kind === 'camper' ? 0 : 1, q => !q.hunt), d = g && this.exit(z, at, [pin, ...men.filter(f => f.task?.why === 'flank').map(f => f.task.spot)]), s = d && this.post(g, d, z.spots, { close: 2 }); if (s) { this.hold(g, s, 'guard'); g.task.watch = d; this.count.guard++; } else if (g) left.push(g); }
    if (!came) press();
    for (const f of left) { const s = this.post(f, at, spots) || f.home; this.hold(f, s, 'post'); }
    if (fresh) for (const f of men) if (f !== src && f.task && !f.see) f.task.late = k.react * (LATE[0] + this.rand() * (LATE[1] - LATE[0]));   // not all in the same moment
  }
  /* whoever has arrived goes on from there; whoever does not get through gives up */
  settle(men, src) {
    for (const f of men) {
      const t = f.task; if (t?.why === 'press' && !f.hunt && !this.on(f, f.at || src.at)) { this.hold(f, this.post(f, f.at || src.at, this.spots(f)) || f.home, 'door'); continue; } if (t?.room) t.room = this.roam.where(f.at || src.at)?.id; if (!t || t.do !== 'go') continue; f.mute = t.why === 'flank' && away(f.p, src.at) > NEAR && !f.exposed; if (t.done && t.spot) { this.hold(f, t.spot, t.why); f.task.done = true; f.up = true; f.timer = 2; f.mute = false; } else if (t.t > 16) { t.failed = true; f.mute = false; f.task = { do: 'press', why: 'press', t: 0 }; if (!f.hunt && f !== this.out?.f) f.task = null; }
    }
  }
  /* Nobody knows where the player is. One goes and looks: where he was last seen, then into the hiding places around it, as far as the area goes. */
  look(b, men, k) {
    const z = b.zone; for (const f of men) f.mute = false;
    if (!b.search) {
      const f = men.filter(q => q.kind !== 'camper').sort((p, q) => (p.kind === 'pusher' ? 0 : 1) - (q.kind === 'pusher' ? 0 : 1) || flat(p.p, b.at) - flat(q.p, b.at))[0]; b.calm = 0; b.search = { f, list: [] }; for (const q of men) q.task = null;
      if (f) { this.count.search++; const near = this.spots(f).map(s => s.out).filter(s => Math.abs(s.y - b.at.y) < 1.5).sort((p, q) => flat(p, b.at) - flat(q, b.at)), first = this.on(f, b.at, 1) ? [copy(b.at)] : []; b.search.list = [...first, ...near.filter(s => flat(s, b.at) < 12).slice(0, k.search ?? SEARCH)]; }
    }
    const { f, list } = b.search, t = f?.task; if (f && men.includes(f) && (list.length || t)) { if (!t || t.done && t.t > t.since + 1.2 || t.t > 14) { const at = list.shift(); f.task = at ? { do: 'go', why: 'search', at, t: 0, slow: true } : null; } else if (t.done) t.since ??= t.t; if (f.task) return; }
    if (b.news < CALM && !f) return; for (const q of men) this.home(q); b.search = null;
  }
  home(f) { f.alert = false; f.news = Infinity; f.at = null; f.hid = 0; f.delay = undefined; f.task = null; f.answer = null; f.mute = f.cover = false; if (this.roams(f)) this.roam.home(f); else f.spots = f.zone.spots; f.spot = f.home; }
  /* a rat */
  rat(f, P, up) {
    f.mute = true; if (!up) { f.strike = false; return; } const d = away(f.p, P.p), t = f.rat ||= { wait: 0, times: 0, since: 0 }; if (f.see && d < 4) f.mute = false; t.wait -= TICK; t.since += TICK;
    if (f.exposed) { f.mute = false; t.since = 0; t.times = 2; if (f.answer?.do === 'cover') f.strike = false; return; }   // found: it shoots back, or runs; afterwards it does not stay there
    if (f.strike) { f.mute = false; if (t.since > STRIKE.time && !f.burst) { f.strike = false; f.mute = true; t.wait = STRIKE.rest; t.times++; t.since = 0; } return; }
    if (t.wait > 0 || f.reload) return; const s = f.spot;
    if (t.times > 1 && !sees(f.p, P.p)) { const o = f.zone.spots.filter(q => q !== s && this.free(q, f) && Math.abs(q.y - s.y) < 1 && !sees(q, P.p) && flat(q, P.p) > 4).sort((p, q) => flat(p, f.p) - flat(q, f.p)); t.times = 0; if (o.length) { f.spot = o[Math.min(o.length - 1, Math.floor(this.rand() * 3))]; t.wait = 2; return; } }   // not twice from the same corner for long
    if (flat(f.p, s) > .6 || !sees(s.out, P.p)) return; const back = Math.abs(wrap(from(P.p, s.out) - P.yaw)) > STRIKE.turned; if (d < STRIKE.near || back && d < STRIKE.back) { f.strike = true; f.alert = true; f.at = copy(P.p); f.news = 0; t.since = 0; this.count.strike++; }
  }

  /* --- the one who may be away --- */
  leave(f, why, at) { this.out = { f, why, b: f.zone, t: 0, at: copy(at), since: 0 }; f.spots = [...f.zone.spots, ...(this.zone(zoneAt(this.level.zones, at))?.spots || [])]; }
  back() { this.out = null; this.rest = REST; }
  /* four times a second at most: how it goes for the one who is away, or whether somebody should come to help */
  away(P, k) {
    const o = this.out, step = TICK; if (o) {
      const { f } = o, b = o.b && this.bands.get(o.b); o.t += step; if (o.home) { if (f.see) f.task = null; if (!f.see && !f.task) this.go(f, f.home, null, 'home'); if (within(f.zone, f.p, 0) && !f.see || o.t > STAY * 2) { this.home(f); this.back(); } return; }
      if (b?.at && b.news < f.news && !f.see) { f.at = copy(b.at); f.news = b.news; f.alert = true; } this.settle([f], { at: f.at || o.at });
      const zone = this.zone(zoneAt(this.level.zones, f.at || o.at)), gone = !f.see && (f.news > STALE || o.t > STAY) || zone && zone !== f.zone && !this.next.get(f.zone.id).has(zone.id); if (gone) { o.home = true; f.task = null; f.mute = false; this.go(f, f.home, null, 'home'); return; }
      if (o.why === 'help' && f.at && flat(f.at, o.at) > MOVED && o.t - o.since > 4) { o.since = o.t; o.at = copy(f.at); this.join(f, zone || f.zone, b); } return;
    }
    if (this.rest > 0) return; for (const b of this.bands.values()) {
      const z = b.zone; if (z.helped || b.all.length >= MOST || this.roam?.full(z.id, null, MOST) || !b.at || b.news > 2 || b.heard < k.late || b.men[0]?.hunt) continue; const zone = this.zone(zoneAt(this.level.zones, b.at)) || z, may = [...this.bands.values()].filter(q => q !== b && q.zone !== this.roam?.zone && q.all?.length > 1 && (this.next.get(z.id).has(q.zone.id) || this.next.get(zone.id).has(q.zone.id))).flatMap(q => q.all.filter(f => f.dead <= 0 && !f.down && f.kind !== 'rat' && f.kind !== 'camper' && !f.see && q.news > 3)); if (!may.length) continue;
      const field = this.nav.field(b.at.x, b.at.z, b.at.y), pool = may.map(f => { const c = this.nav.cell(f.p.x, f.p.z, f.p.y); return [c < 0 || field[c] < 0 ? Infinity : field[c] * CELL, f]; }).filter(q => q[0] < HELP).sort((p, q) => p[0] - q[0]);
      if (!pool.length) continue; z.helped = true; if (this.rand() > k.help) continue; const f = pool[0][1]; f.alert = true; f.at = copy(b.at); f.news = b.news; this.leave(f, 'help', b.at); this.out.b = z; f.spots = [...f.spots, ...z.spots]; this.join(f, zone, b); this.count.help++; return;
    }
  }
  /* a helper looks for a place beside the others, from where he sees the player from another side */
  join(f, zone, b) { const at = f.at, pin = b?.plan?.pin || b?.men?.[0], pool = [...new Set([...zone.spots, ...(b?.zone.spots || [])])], s = pin && this.post(f, at, pool, { side: from(at, pin.p), most: HELP + 8, walk: true }) || this.post(f, at, pool, { most: HELP + 8, walk: true }); if (!s || !this.go(f, s, at, 'help')) f.task = { do: 'press', why: 'help', t: 0, keep: true }; }

  /* --- places and ways --- */
  free(s, f) { return !this.foes.some(o => o !== f && o.dead <= 0 && !o.down && (o.task?.spot || o.spot) === s) && !(this.roam && f && this.roam.full(s.zone, f, MOST)); }
  hold(f, s, why) { if (f.task?.do === 'hold' && f.spot === s) { f.task.why = why; f.task.for = copy(f.at || s); return; } f.spot = s; f.mute = false; f.task = { do: 'hold', why, spot: s, t: 0, for: copy(f.at || s) }; }
  /* a hiding place with a look at a point; side: only from another side than this; walk: count the real way, not the straight one */
  post(f, at, spots, { side = null, least = SIDE, most = 22, walk = false, close = NEAR } = {}) {
    let best = null, score = Infinity; const way = walk ? this.nav.field(f.p.x, f.p.z, f.p.y) : null;
    for (const s of spots) {
      const d = away(s.out, at); if (d < close || d > FAR || !this.free(s, f)) continue; const turn = side === null ? 0 : Math.abs(wrap(from(at, s.out) - side)); if (side !== null && turn < least) continue;
      let l; if (way) { const c = this.nav.cell(s.out.x, s.out.z, s.out.y); l = c < 0 || way[c] < 0 ? Infinity : way[c] * CELL; } else l = flat(s.out, f.p) + Math.abs(s.out.y - f.p.y) * 3; if (l > most) continue;
      l += Math.abs(d - 9) * .3 - Math.min(turn, 2.2) * 3 + (s === f.spot ? -2 : 0); if (l < score && sees(s.out, at)) { score = l; best = s; }
    } return best;
  }
  /* sends somebody to a hiding place, out of sight of a point as far as possible; false: there is no way */
  go(f, s, at, why) {
    const seen = new Map(), look = at && eye(at), { nav } = this, stay = why === 'flank' && s.zone === f.zone.id && !f.hunt && !this.roams(f), price = c => { const x = nav.X[c], y = nav.Y[c], z = nav.Z[c], d = Math.hypot(x - look.x, z - look.z), off = stay && !within(f.zone, { x, y, z }) ? 6 : 0; if (d > 20) return off; const key = Math.floor(x / .8) * 4096 + Math.floor(z / .8) * 16 + Math.round(y / 1.7) + 4; let v = seen.get(key); if (v === undefined) seen.set(key, v = clear(look, { x, y: y + 1.1, z }) ? OPEN + (d < 4 ? 8 : 0) : 0); return v + off; };
    const way = nav.wary(s.out, f.p, at ? price : () => 0, SLACK); if (!way) return false; f.task = { do: 'go', why, at: s.out, spot: s, way, t: 0, keep: why !== 'flank' }; f.spot = s; f.mute = false; return true;
  }
  /* the open way out of an area that is nearest to the player and that nobody watches */
  exit(z, at, men) {
    const open = this.ways.filter(h => h.from === z.id || h.to === z.id).filter(h => { const g = this.level.gates.find(q => q.id === h.id); return !g || g.k > .6; }).map(h => { const [axis, c] = h.wall.split(' '); return axis === 'v' ? { x: (h.a + h.b) / 2, y: h.y, z: -c } : { x: +c, y: h.y, z: -(h.a + h.b) / 2 }; });
    return open.filter(d => flat(d, at) > 2.5 && !men.some(m => flat(m.p || m.out || m, d) < 4)).sort((p, q) => away(p, at) - away(q, at))[0] || null;
  }
}
