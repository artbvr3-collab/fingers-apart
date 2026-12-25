/* A level for two without a page, for the tests: alone() is one engine; two({ late, lost }) are two, joined by a line that is late and loses pictures.
   Both take { place, Level }: the id of the plan and the class; without them it is the Freight Yard */
import { Engine } from '../js/core/engine.js'; import { defaultSettings } from '../js/core/settings.js'; import { Yard } from '../js/modes/yard.js'; import { Mate, pack } from '../js/core/mate.js'; import { setLevel } from '../js/core/world.js'; import { rng } from '../js/core/util.js';
export const still = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, hold = { ...still, held: { reload: true } }, DT = 1 / 60;
export function alone({ Level = Yard, ...o } = {}) { const e = new Engine(defaultSettings()); new Level(e, { place: 'freight', seed: 5, side: -1, ...o }); const run = (s, input = still) => { for (let t = 0; t < s; t += DT) { e.frame(DT, input); input = { ...input, pressed: [] }; e.events.length = 0; } }; run(3.2); return { e, m: e.mode, run }; }
/* late: seconds a word or a picture is on its way; lost: the share of pictures that never come */
export function two({ late = .08, lost = .2, seed = 5, place = 'freight', Level = Yard } = {}) {
  const dice = rng(3), wire = [], a = { e: new Engine(defaultSettings()), mate: new Mate(), got: [] }, b = { e: new Engine(defaultSettings()), mate: new Mate(), got: [] }; let now = 0; const post = (to, k, q) => wire.push({ at: now + late * (.7 + .6 * dice()), to, k, q: JSON.stringify(q) });
  for (const [me, you, side] of [[a, b, -1], [b, a, 1]]) { setLevel(null); me.say = q => post(you, 'word', q); new Level(me.e, { place, seed, side, mate: me.mate, say: me.say, show: q => { if (dice() > lost) post(you, 'state', q); }, status: () => '' }); me.m = me.e.mode; }
  const step = (ia = still, ib = still) => {
    now += DT; for (const w of wire.filter(w => w.at <= now && w.k === 'state')) { const q = JSON.parse(w.q); if (Array.isArray(q)) w.to.mate.take(q, now); else { setLevel(w.to.e.level); w.to.m.seen(q); } } for (const w of wire.filter(w => w.at <= now && w.k === 'word')) { setLevel(w.to.e.level); w.to.m.heard(JSON.parse(w.q)); }
    for (let i = wire.length; i--;) if (wire[i].at <= now) wire.splice(i, 1); for (const [me, you, input] of [[a, b, ia], [b, a, ib]]) { post(you, 'state', pack(me.e.player, now, { life: me.m.life })); setLevel(me.e.level); me.mate.step(DT, now); me.e.frame(DT, input); me.got.push(...me.e.events.splice(0)); }
  };
  const run = (s, ia, ib) => { for (let t = 0; t < s; t += DT) step(ia, ib); }; run(3.4); return { a, b, run };
}
export const put = (q, x, v, y = 0) => { const e = q.e || q; setLevel(e.level); e.player.p = { x, y, z: -v }; e.player.v = { x: 0, y: 0, z: 0 }; e.snap(); }, foe = (q, id) => (q.e || q).foes.find(f => f.id === id), immortal = q => { q.e.player.hp = 100; q.e.player.shield = 70; };

