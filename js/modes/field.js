/* The big levels (a plan with `pack`): a site (site.js) with a backpack, ammunition that runs out, crates to open and enemies that leave
   something. What is in the pack and what fits is told by core/pack.js; here is how the hands get at it.
     hold Reload at a crate or at something put down: open it, take it. A short press reloads as ever
     Backpack: the inventory (bag.js). The fight goes on, but the pad belongs to it alone until it is shut
     Special rounds: a reload with a special load, the kind used last; the other one through the pack */
import { Site } from './site.js';
import { Bag } from './bag.js';
import { Pack, STUFF, ARMS, shelf, crate, treasure, apart, spoils } from '../core/pack.js';
import { FRAG, SMOKE } from '../core/heal.js';
import { slotsOf } from '../core/combat.js';
import { FEEL, SWAP } from '../core/player.js';
import { cast, support } from '../core/world.js';
import { rng } from '../core/util.js';

const REACH = 1.75, PICK = 1.4, FACE = .35;   // metres to the middle of a crate, to a thing on the floor; how far she has to look at it: the cosine
export const TAP = .2, OPEN = .9, TAKE = .3;   // seconds: a shorter press is a reload; to open a crate, to take something, from there on
const STILL = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, LID = .35, FULL = 2.5, HEARD = 6;   // a pad nobody touches; seconds a lid takes; between two notes that nothing fits any more; metres a crate is heard

export class Field extends Site {
  /* an empty pack, before the level gets its things */
  unpack() { const P = this.eng.player; this.pack = new Pack(P, this.heal, this.eng.emit); this.bag = this.grab = this.target = null; this.deaf = undefined; this.chosen = `${P.slots}`; this.note = 0; this.dice = rng(1 + Math.floor(this.rand() * 1e6)); }
  fill() {
    const P = this.eng.player, { level } = this; this.unpack(); super.fill();
    for (const l of level.loot) if (l.item !== FRAG && l.item !== SMOKE) Object.assign(l, shelf(this.dice, P.slots)); for (const c of level.chests) c.holds = crate(this.dice, P.slots);
    const free = [...level.chests]; for (const things of treasure(this.dice, P.slots)) if (free.length) free.splice(Math.floor(this.dice() * free.length), 1)[0].holds.push(...things);
  }
  /* the things of the level as they are now, and the pack */
  save() { super.save(); const { level } = this; this.saved = { ...this.saved, pack: this.pack.save(), things: level.loot.map(l => ({ ...l })), chests: level.chests.map(c => ({ open: c.open, holds: c.holds.map(q => ({ ...q })) })) }; }
  again() {
    const { level, saved } = this; this.bag = this.grab = null; level.loot = saved.things.map(l => ({ ...l })); saved.chests.forEach((c, i) => Object.assign(level.chests[i], { open: c.open, holds: c.holds.map(q => ({ ...q })) })); super.again(); this.pack.restore(saved.pack);
  }
  /* other guns were chosen in the pause menu. Those found on the way are not touched by any other setting */
  carry() { const now = `${slotsOf(this.eng.s)}`; if (now === this.chosen) return; this.chosen = now; super.carry(); const { pack } = this, { slots } = this.eng.player; for (const g of slots) pack.put(ARMS + g, 0); pack.outfit(slots); }
  metered(a) { return super.metered(a) && a !== 'pack' && a !== 'rounds' && !(this.grab && a === 'reload'); }
  get occupied() { return super.occupied || !!this.bag || !!this.grab; }

  /* what the player presses, before the legs and the hands get it (engine.js) */
  before(input) {
    const P = this.eng.player; let { pressed } = input; const { held } = input; if (this.t < 0 || P.down > 0 || this.over) { this.grab = null; return input; }
    if (this.bag) return STILL; if (pressed.includes('pack')) { this.open(); return STILL; }
    if (pressed.includes('fire') || pressed.includes('melee') || pressed.includes('swap')) this.grab = null;
    if (pressed.includes('reload') && this.target && !P.nade && !P.hook) { this.grab = { to: this.target, t: 0 }; pressed = pressed.filter(a => a !== 'reload'); }
    if (this.grab && !held.reload) { if (this.grab.t < TAP) P.buf.reload = SWAP; this.grab = null; }
    return { ...input, pressed };
  }
  step(h, pressed) {
    super.step(h, pressed); const { level } = this, P = this.eng.player; this.note = Math.max(0, this.note - h); for (const c of level.chests) if (c.open && c.k < 1) c.k = Math.min(1, c.k + h / LID);
    if (this.t < 0 || this.over || P.down > 0) { this.target = this.grab = this.bag = null; return; }
    if (pressed.includes('rounds')) this.load(); this.target = P.state === 'run' && P.grounded && !P.healing ? this.find() : null; const { grab } = this; if (!grab) return; if (grab.to !== this.target) { this.grab = null; return; }
    if ((grab.t += h) >= TAP + this.takes(grab.to)) { this.grab = null; this.take(grab.to); }
  }
  takes(to) { return to.holds ? to.open ? TAKE : OPEN : TAKE; }
  /* how much of the holding is done, 0…1; null: nothing is held, or not long enough to be more than a reload */
  get part() { const { grab } = this; return grab && grab.t > TAP ? Math.min(1, (grab.t - TAP) / this.takes(grab.to)) : null; }
  /* the crate or the thing put down that she stands at and looks at */
  find() {
    const { p, yaw } = this.eng.player, s = Math.sin(yaw), c = -Math.cos(yaw), { level } = this; let best = null, score = Infinity;
    const look = (q, far) => { const x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z); if (d > far || Math.abs(q.y - p.y) > .9 || d > .4 && (x * s + z * c) / d < FACE) return; if (d < score) { score = d; best = q; } };
    for (const q of level.chests) if (!q.open || q.holds.length) look(q, REACH); for (const q of level.loot) if (q.left && !q.taken) look(q, PICK); return best;
  }
  /* everything that fits goes into the pack, the rest stays where it is */
  take(to) {
    const got = []; if (!to.holds) { const n = this.put(to, got); for (const q of got) this.eng.emit('pickup', q); if (!(to.n -= n)) to.taken = true; else this.full(); return; }
    const first = !to.open; to.open = true; if (first) this.near(HEARD); for (const q of to.holds) { const n = this.put(q, got); q.n -= n; } to.holds = to.holds.filter(q => q.n > 0); this.eng.emit('chest', { first, got, left: to.holds.length });
  }
  /* into the pack, and how much of it that was. A gun or a shield there is already is taken apart */
  put({ item, n }, got) {
    const { pack } = this, { gun, vest } = STUFF[item]; if ((gun !== undefined || vest !== undefined) && pack.has(item)) { const q = apart(item), m = pack.add(q.item, q.n); if (m) got.push({ item: q.item, n: m }); return m ? n : 0; }
    const m = pack.add(item, n); if (m) got.push({ item, n: m }); return m;
  }
  full() { if (this.note > 0) return; this.note = FULL; this.eng.emit('packFull'); }
  /* what lies on the floor is picked up by walking over it, but not what she has put down herself */
  collect() {
    const { p } = this.eng.player; for (const l of this.loot) if (!l.taken && !l.left && Math.hypot(l.x - p.x, l.z - p.z) < .8 && Math.abs((l.y || 0) - p.y) < 1) { const had = l.n ?? 1, n = this.pack.add(l.item, had); if (!n) { this.full(); continue; } if (n === had) l.taken = true; else l.n = had - n; this.eng.emit('pickup', { item: l.item, n }); }
  }
  /* a special load goes in: `k`, or the one that is next */
  load(k = this.pack.next) {
    const { eng, pack } = this, P = eng.player, hot = pack.hot[P.weapon]; if (P.reload || P.swap || P.healing || P.melee || P.drawing || P.nade || P.hook || P.bare || P.move) return; if (hot) { eng.emit('loadNo', { why: 'in', item: hot.k }); return; } if (k === null || !pack.count(k)) { eng.emit('loadNo', { why: 'none' }); return; }
    P.startReload(eng.emit, k);
  }
  fell(e, head) { super.fell(e, head); const s = spoils(this.dice, this.eng.player.slots); if (s) this.level.loot.push({ x: e.p.x, y: support(e.p.x, e.p.z, e.p.y + .3, 0), z: e.p.z, ...s, taken: false }); }

  /* ---- the inventory (bag.js) ---- */
  /* As long as it is open the game hears nothing from the pad, neither buttons nor sticks. A button that is still down when it is shut has to be let go first */
  claim(input) {
    if (this.bag) { this.deaf = null; return STILL; } if (this.deaf === undefined) return input; if (!this.deaf) { this.deaf = new Set([...input.pressed, ...Object.keys(input.held).filter(a => input.held[a])]); return STILL; }
    for (const a of this.deaf) if (!input.held[a]) this.deaf.delete(a); if (!this.deaf.size) { this.deaf = undefined; return input; } const held = { ...input.held }; for (const a of this.deaf) held[a] = false; return { ...input, held };
  }
  open() { this.bag = new Bag(this); this.grab = null; this.heal.relax(); this.deaf = null; const { buf } = this.eng.player; for (const a in buf) buf[a] = 0; this.eng.emit('bag', { open: true }); }
  shut() { if (this.bag) { this.bag = null; this.eng.emit('bag', { open: false }); } }
  browse(what) { this.bag?.press(what); }
  /* the gun that is carried comes into the hand */
  hand(gun) { const P = this.eng.player; if (P.weapon === gun || P.busy || P.melee) return; this.nades.away(); this.hook.away(); if (P.bare) { P.weapon = gun; P.bare = false; P.drawing = FEEL.unstow; P.reload = 0; P.load = null; this.eng.emit('unstow'); } else if (!P.swap) P.buf.swap = SWAP; }
  /* a gun out of the pack into the hand; the one from the hand goes into the pack */
  wield(gun) {
    const P = this.eng.player; if (P.busy || P.melee || P.swap) return; this.heal.cancel(); this.nades.away(); this.hook.away(); if (!this.pack.carry(gun, P.weapon)) return;
    P.weapon = gun; P.reload = P.cool = P.heat = P.kick = 0; P.load = null; P.bare = false; P.drawing = FEEL.unstow; this.eng.emit('unstow');
  }
  /* a stack is put down before her feet; there it lies until somebody takes it */
  drop({ k, n }) {
    const { p, yaw } = this.eng.player, s = Math.sin(yaw), c = -Math.cos(yaw), far = Math.max(0, Math.min(.8, cast(p.x, p.y + .5, p.z, s, 0, c, 1.2) - .3)), x = p.x + s * far, z = p.z + c * far; this.pack.put(k, this.pack.count(k) - n);
    this.level.loot.push({ x, y: support(x, z, p.y + .3, 0), z, item: k, n, left: true, taken: false }); this.eng.emit('dropped', { item: k, n });
  }
  result() { const { chests } = this.level; return { ...super.result(), chests: chests.filter(c => c.open).length, ofChests: chests.length }; }
}
/* what holding Reload would do. A thing of the level itself (modes/yard.js) says so by itself */
export const label = to => to.say ? to.say() || to.no : to.holds ? to.open ? 'Take the rest' : 'Open the crate' : `Take ${STUFF[to.item].gun !== undefined ? `the ${STUFF[to.item].name}` : STUFF[to.item].name.toLowerCase()}${to.n > 1 ? ` × ${to.n}` : ''}`;
