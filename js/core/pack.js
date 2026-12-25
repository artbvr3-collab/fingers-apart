/* What somebody carries in the big levels (a plan with `pack`, see site.js), in four places:
     two guns        P.slots; another gun lies in the pack until it is carried instead of one of them
     one shield      `worn`; a heavier one holds more and slows her down, so none is better than the others
     six quick slots `quick`: the wheel (heal.js) and the buttons for healing and grenades reach these and nothing else
     the pack        so many slots, in each a stack of one kind of thing
   Nobody puts things in order: the pack only knows how many of everything there are. A quick slot belongs to a kind and holds the first stack of
   it; whatever is more than that takes slots of the pack and moves up by itself. Things to use are counted in the pocket (heal.js, `stock`), all the
   rest here. Two special kinds of ammunition fit every gun: one load is put in with a reload, and the next shots of that gun are special, whatever
   magazine they come from. A gun takes its rounds from here through `left` and `take` (player.js, `pouch`), and says before every shot with `spend` what kind it is. */
import { ITEMS, HOOK, HEALS, FRAG, SMOKE } from './heal.js';
import { GUNS, STITCHER, ANVIL, TORO, FERRO, SHIELD } from './combat.js';

export const SLOTS = 12, QUICK = 6, LIGHT = 7, HEAVY = 8, SHELLS = 9, PIERCE = 10, SHOCK = 11, ARMS = 12, VEST = ARMS + GUNS.length, MEDIUM = VEST + 1;   // ARMS: the first gun, VEST: the lightest shield
/* holds: the charge; haste: how fast she is on her feet with it */
export const VESTS = [{ name: 'Light shield', holds: 45, haste: 1.06 }, { name: 'Medium shield', holds: SHIELD, haste: 1 }, { name: 'Heavy shield', holds: 95, haste: .92 }];
const pace = k => k === 1 ? '' : `, ${Math.round(Math.abs(k - 1) * 100)}% ${k > 1 ? 'faster' : 'slower'} on your feet`, gunText = g => `${g.pellets ? `${g.pellets} × ` : ''}${g.damage} damage${g.head > 1 ? `, × ${g.head} to the head` : ''}. ${g.mag > 1 ? `${g.mag} rounds` : 'One round'}, ${g.reload.toFixed(1)} s to reload`;
/* everything there is, by the numbers that things to find carry; stack: how many go into one slot; keep: it cannot be put down */
export const STUFF = [
  ...ITEMS.map((q, i) => ({ name: q.name, short: q.charge ? 'Recharger' : q.short || q.name, stack: [2, 3, 5, 5, 2, 2, 1][i], keep: !!q.tool, text: q.hp ? `+${q.hp} health in ${q.time} s` : q.charge ? `+${q.charge} shield in ${q.time + q.over} s` : ['Up to 80 damage, less further away', 'Nobody sees you through it', 'Pulls you up to 20 m. Never used up, it recharges'][i - FRAG] })),
  { name: 'Light rounds', short: 'Light rounds', stack: 90, text: 'For the Stitcher' }, { name: 'Heavy rounds', short: 'Heavy rounds', stack: 24, text: 'For the Anvil and the Ferro' }, { name: 'Shells', short: 'Shells', stack: 20, text: 'For Il Toro' },
  { name: 'Piercing load', short: 'Piercing', stack: 2, sort: 1, text: 'Goes past shields' }, { name: 'Shock load', short: 'Shock', stack: 2, sort: 2, text: 'Drains shields twice as fast' },
  ...GUNS.map((g, gun) => ({ name: g.name, short: g.name, stack: 1, gun, text: gunText(g) })), ...VESTS.map((v, vest) => ({ name: v.name, short: v.name, stack: 1, vest, text: `Holds ${v.holds}${pace(v.haste)}` })),
];
export const FEEDS = { [STITCHER]: LIGHT, [ANVIL]: HEAVY, [TORO]: SHELLS, [FERRO]: HEAVY }, LASTS = { [STITCHER]: 30, [ANVIL]: 6, [TORO]: 5, [FERRO]: 4 };   // what a gun eats, how many of its shots a special load lasts
const START = { [LIGHT]: 90, [HEAVY]: 18, [SHELLS]: 15 }, FIRST = [0, FRAG, HOOK, 2, 3, SMOKE];   // clockwise, each of them near where the older maps have it on the wheel
const usable = k => k <= HOOK;

export class Pack {
  /* heal: the pocket, its `stock` is part of all this from now on */
  constructor(P, heal, emit) { Object.assign(this, { P, heal, emit, own: STUFF.map(() => 0), quick: [...FIRST], hot: {}, last: PIERCE }); this.wear(1); heal.pack = this; P.pouch = this; this.outfit(P.slots); }
  /* rounds for guns that have none in the pack: at the start, and when other guns were chosen in the settings */
  outfit(guns) { for (const g of guns) if (!this.count(FEEDS[g])) this.add(FEEDS[g], START[FEEDS[g]]); }
  count(k) { return usable(k) ? this.heal.stock[k] : this.own[k]; }
  put(k, n) { if (usable(k)) { this.heal.stock[k] = n; this.heal.settle(); } else this.own[k] = n; }
  /* slots of the pack that so many of a kind take */
  need(k, n = this.count(k)) { return Math.max(0, Math.ceil(n / STUFF[k].stack) - this.quick.includes(k)); }
  get used() { return STUFF.reduce((s, _, k) => s + this.need(k), 0); }
  get free() { return SLOTS - this.used; }
  /* how many more of a kind go in; something to use may take an empty quick slot */
  room(k) { return Math.max(0, (this.free + this.need(k) + (this.quick.includes(k) || usable(k) && this.quick.includes(null))) * STUFF[k].stack - this.count(k)); }
  /* puts in what fits and tells how much that was */
  add(k, n = 1) { const got = Math.min(n, this.room(k)); if (got <= 0) return 0; if (usable(k) && !this.quick.includes(k) && this.quick.includes(null)) this.quick[this.quick.indexOf(null)] = k; const had = this.count(k); this.put(k, had + got); if (!had) this.heal.came(k); return got; }
  /* the slots of the pack as they are shown: [{ k, n }], and what lies in a quick slot */
  get stacks() { return STUFF.flatMap(({ stack }, k) => { const n = this.count(k) - (this.quick.includes(k) ? stack : 0); return n > 0 ? Array.from({ length: this.need(k) }, (_, i) => ({ k, n: Math.min(stack, n - i * stack) })) : []; }); }
  inQuick(i) { const k = this.quick[i]; return k === null ? null : { k, n: Math.min(STUFF[k].stack, this.count(k)) }; }

  /* into the quick slot `i`, or an empty one. What was there goes into the pack; false: there is no empty one */
  reach(k, i = this.quick.indexOf(null)) { if (!usable(k) || i < 0 || this.quick.includes(k)) return false; this.quick[i] = k; this.heal.settle(); return true; }
  /* out of a quick slot into the pack; false: the pack is full */
  stow(i) { const k = this.quick[i]; if (k === null) return false; this.quick[i] = null; if (this.used > SLOTS) { this.quick[i] = k; return false; } this.heal.settle(); return true; }
  /* a gun out of the pack instead of one that is carried, which takes its place */
  carry(gun, instead) { const { P } = this; if (!this.own[ARMS + gun] || !P.slots.includes(instead) || P.slots.includes(gun)) return false; this.own[ARMS + gun] = 0; this.own[ARMS + instead] = 1; P.slots = P.slots.map(g => g === instead ? gun : g); return true; }
  /* a shield out of the pack instead of the one she wears. It never brings charge with it, or a spare one would be a recharger that takes no time */
  change(vest) { if (!this.own[VEST + vest]) return false; this.own[VEST + vest] = 0; this.own[VEST + this.worn] = 1; this.wear(vest); return true; }
  wear(vest) { const { P } = this, v = VESTS[vest]; this.worn = vest; P.plate = v.holds; P.haste = v.haste; P.shield = Math.min(P.shield, v.holds); }
  /* is there one like it already, carried, worn or in the pack? */
  has(k) { const { gun, vest } = STUFF[k]; return this.count(k) > 0 || gun !== undefined && this.P.slots.includes(gun) || vest !== undefined && this.worn === vest; }

  left(gun) { return this.count(FEEDS[gun]); }
  take(gun, n) { this.own[FEEDS[gun]] = Math.max(0, this.own[FEEDS[gun]] - n); }
  /* the special load a press would put in now: the kind used last, or the other one */
  get next() { return [this.last, PIERCE, SHOCK].find(k => this.own[k] > 0) ?? null; }
  heat(gun, k) { if (!this.own[k]) return; this.own[k]--; this.last = k; this.hot[gun] = { sort: STUFF[k].sort, k, n: LASTS[gun] }; }
  spend(gun) { const h = this.hot[gun]; if (!h) return 0; if (--h.n <= 0) delete this.hot[gun]; return h.sort; }

  save() { return { own: [...this.own], quick: [...this.quick], worn: this.worn, guns: [...this.P.slots], hot: structuredClone(this.hot), last: this.last }; }
  restore({ own, quick, worn, guns, hot, last }) { const { P } = this; this.own = [...own]; this.quick = [...quick]; this.hot = structuredClone(hot); this.last = last; P.slots = [...guns]; if (!guns.includes(P.weapon)) P.weapon = guns[0]; this.wear(worn); P.shield = P.plate; this.heal.settle(); }
}

/* ---- what lies around: for one of the own guns, or something to use ---- */
const HANDFUL = { [LIGHT]: 30, [HEAVY]: 7, [SHELLS]: 6 };
const some = (rand, list) => { let r = rand() * list.reduce((s, q) => s + q[1], 0); for (const [v, w] of list) if ((r -= w) < 0) return v; return list[0][0]; };
/* rounds for a gun of the player; `size`: magazines */
export const rounds = (rand, guns, size = 1) => { const k = FEEDS[guns[Math.floor(rand() * guns.length)]]; return { item: k, n: Math.round(HANDFUL[k] * size) }; };
const useful = rand => some(rand, ITEMS.slice(0, HEALS).map((q, i) => [i, q.often]));
/* on a shelf: one thing */
export const shelf = (rand, guns) => rand() < .45 ? rounds(rand, guns) : { item: useful(rand), n: 1 };
/* in a crate: always rounds, always something to use, now and then a special load or a grenade */
export function crate(rand, guns) {
  const out = [rounds(rand, guns, 1.5), { item: useful(rand), n: 1 }], r = rand(); if (r < .4) out.push({ item: rand() < .5 ? PIERCE : SHOCK, n: 1 }); else if (r < .65) out.push({ item: rand() < .55 ? 4 : 5, n: 1 }); return out;
}
/* once in a level each: the guns she did not bring, with rounds for them, and the two other shields; they are laid into crates (field.js) */
export const treasure = (rand, guns) => { const out = [...GUNS.keys()].filter(g => !guns.includes(g)).map(g => [{ item: ARMS + g, n: 1 }, rounds(rand, [g], 2)]); out.push([{ item: VEST, n: 1 }], [{ item: VEST + 2, n: 1 }]); return out; };
/* what a second one of the same gun or shield is worth: it is taken apart */
export const apart = k => STUFF[k].gun !== undefined ? { item: FEEDS[STUFF[k].gun], n: HANDFUL[FEEDS[STUFF[k].gun]] } : { item: 3, n: 1 };
/* whoever falls leaves some, two of three times */
export const spoils = (rand, guns) => rand() < .67 ? rounds(rand, guns, .67) : null;
