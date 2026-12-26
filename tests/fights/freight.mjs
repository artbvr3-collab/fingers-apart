/* the fights of the Freight Yard, for tests/bench.mjs. The owner found the warehouse and the loader too easy: the check has to say so */
import { Yard } from '../../js/modes/yard.js'; import { BOSS } from '../../js/core/boss.js';
export const LEVEL = { place: 'freight', Level: Yard };
export const FIGHTS = [
  { name: 'warehouse', ids: [1, 2, 3] },
  { name: 'loader', ids: [20], step: 2 },
  /* the walking crane, which the owner liked, in its last phase, the plain fight: what a boss may be */
  { name: 'boss-3', ids: [BOSS], step: 7, aim: .5, start: [[0, 30], [3, 30]], limit: 400, prepare: a => { a.e.foes = a.e.foes.filter(f => !f.boss); a.m.change({ do: 'boss', v: 3 }); }, won: a => a.m.log.goal !== 'up' },
];
