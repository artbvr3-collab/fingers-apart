/* The backpack of the big levels (a plan with `pack`, see site.js): so many slots, in each a stack of one kind of thing. Nobody puts things in
   order: the pack only knows how many of everything there are, and the stacks follow from that. Things to use are counted in the
   pocket (heal.js, `stock`), so the wheel, a tap of the heal button and the grenades work with the pack as they do without; ammunition is counted here.
   Two special kinds of ammunition fit every gun: one load is put in with a reload, and the next shots of that gun are special, whatever magazine they come from.
   A gun takes its rounds from here through `left` and `take` (player.js, `pouch`), and says before every shot with `spend` what kind it is. */
import { ITEMS, HOOK, HEALS } from './heal.js';
import { STITCHER, ANVIL, TORO, FERRO } from './combat.js';

export const SLOTS = 12, LIGHT = 7, HEAVY = 8, SHELLS = 9, PIERCE = 10, SHOCK = 11;
/* everything there is, by the numbers that things to find carry; stack: how many go into one slot, 0: it needs none */
export const STUFF = [
  ...ITEMS.map((q, i) => ({ name: q.name, short: q.short || q.name, stack: [2, 3, 5, 5, 2, 2, 0][i], text: q.hp ? `+${q.hp} health in ${q.time} s` : q.charge ? `+${q.charge} shield` : ['80 damage', 'Hides you', 'Pulls you 20 m'][i - 4] })),
  { name: 'Light rounds', short: 'Light', stack: 90, text: 'For the Stitcher' }, { name: 'Heavy rounds', short: 'Heavy', stack: 24, text: 'For the Anvil and the Ferro' }, { name: 'Shells', short: 'Shells', stack: 20, text: 'For Il Toro' },
  { name: 'Piercing load', short: 'Piercing', stack: 2, sort: 1, text: 'Goes past shields. Any gun' }, { name: 'Shock load', short: 'Shock', stack: 2, sort: 2, text: 'Drains shields twice as fast. Any gun' },
];
export const FEEDS = { [STITCHER]: LIGHT, [ANVIL]: HEAVY, [TORO]: SHELLS, [FERRO]: HEAVY }, LASTS = { [STITCHER]: 30, [ANVIL]: 6, [TORO]: 5, [FERRO]: 4 };   // what a gun eats, how many of its shots a special load lasts
const START = { [LIGHT]: 90, [HEAVY]: 18, [SHELLS]: 15 };

export class Pack {
  /* heal: the pocket, its `stock` is part of the pack from now on */
  constructor(P, heal, emit) { Object.assign(this, { P, heal, emit, own: STUFF.map(() => 0), hot: {}, last: PIERCE }); heal.pack = this; P.pouch = this; this.outfit(P.slots); }
  /* rounds for guns that have none in the pack: at the start, and when another gun was chosen */
  outfit(guns) { for (const g of guns) if (!this.count(FEEDS[g])) this.add(FEEDS[g], START[FEEDS[g]]); }
  count(k) { return k <= HOOK ? this.heal.stock[k] : this.own[k]; }
  put(k, n) { if (k <= HOOK) this.heal.stock[k] = n; else this.own[k] = n; }
  need(k, n = this.count(k)) { return STUFF[k].stack ? Math.ceil(n / STUFF[k].stack) : 0; }
  get used() { return STUFF.reduce((s, _, k) => s + this.need(k), 0); }
  /* how many more of a kind go in */
  room(k) { const { stack } = STUFF[k]; return stack ? Math.max(0, (SLOTS - this.used + this.need(k)) * stack - this.count(k)) : 0; }
  /* puts in what fits and tells how much that was */
  add(k, n = 1) { const got = Math.min(n, this.room(k)); if (got <= 0) return 0; const had = this.count(k); this.put(k, had + got); if (!had) this.heal.came(k); return got; }
  /* the slots as they are shown: [{ k, n }] */
  get stacks() { return STUFF.flatMap(({ stack }, k) => { const n = this.count(k); return stack ? Array.from({ length: this.need(k) }, (_, i) => ({ k, n: Math.min(stack, n - i * stack) })) : []; }); }

  left(gun) { return this.count(FEEDS[gun]); }
  take(gun, n) { this.own[FEEDS[gun]] = Math.max(0, this.own[FEEDS[gun]] - n); }
  /* the special load a press would put in now: the kind used last, or the other one */
  get next() { return [this.last, PIERCE, SHOCK].find(k => this.own[k] > 0) ?? null; }
  heat(gun, k) { if (!this.own[k]) return; this.own[k]--; this.last = k; this.hot[gun] = { sort: STUFF[k].sort, k, n: LASTS[gun] }; }
  spend(gun) { const h = this.hot[gun]; if (!h) return 0; if (--h.n <= 0) delete this.hot[gun]; return h.sort; }

  save() { return { own: [...this.own], hot: structuredClone(this.hot), last: this.last }; }
  restore({ own, hot, last }) { this.own = [...own]; this.hot = structuredClone(hot); this.last = last; }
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
/* whoever falls leaves some, two of three times */
export const spoils = (rand, guns) => rand() < .67 ? rounds(rand, guns, .67) : null;
