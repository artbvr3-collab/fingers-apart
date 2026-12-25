/* The fights of Hallam Ridge, for tests/bench.mjs, without the one in the hall. The numbers of the crews are those of core/ridge-foes.js and core/ridge-machines.js (owner: nothing to read here before you have played it) */
import { Ridge } from '../../js/modes/ridge.js'; import { MIRRORS } from '../../js/core/ridge-log.js';
export const LEVEL = { place: 'ridge', Level: Ridge };
const AIM = .5;   // machines are big and near: with the aim of 1 that hits two shots in five in the yard they would hit three in four here
const B = -3.4, T = 6.8, turn = (a, o) => { for (const [id, to] of Object.entries(o)) a.m.change({ do: 'mirror', id, to: MIRRORS[id].names.indexOf(to) }); }, won = ids => a => ids.every(i => a.m.log.gone.includes(i));
const fight = (name, step, ids, start, more = {}) => ({ name, step, ids, start, aim: AIM, won: won(ids), ...more });
export const FIGHTS = [
  /* the first meeting with a kind, alone: it shows what it is, so it may be over sooner and hurt less */
  fight('1', 0, [41], [[-2.6, 3.4], [-1.4, 4.4]], { bounds: { long: [15, 120], first: .5, hard: .2, wins: [.7, 1] } }),
  fight('2', 1, [1, 2, 3, 47], [[-34.6, 22.4], [-31, 23]]),
  fight('3', 2, [4, 5, 6, 48], [[-28, 22.6, T], [-27.6, 26.6, T]], { prepare: a => turn(a, { m1: 'east', m2: 'up', m3: 'east' }) }),
  fight('4', 3, [7, 8, 9, 49], [[16.8, 23, T], [16.4, 25.4, T]]),
  fight('5', 5, [42, 43, 44], [[35.8, 11.8], [35.4, 12.4]], { prepare: a => turn(a, { m4: 'east' }) }),
  fight('6', 5, [45, 10, 11], [[21.2, 19.3, B], [21.4, 20.3, B]]),
  fight('7', 7, [12, 13, 14, 46, 15, 16], [[9.2, 34.2], [10.4, 34]]),
];
