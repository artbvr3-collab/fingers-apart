/* the fights of the Freight Yard, for tests/bench.mjs. The owner found the warehouse and the loader too easy: the check has to say so */
import { Yard } from '../../js/modes/yard.js';
export const LEVEL = { place: 'freight', Level: Yard };
export const FIGHTS = [
  { name: 'warehouse', ids: [1, 2, 3] },
  { name: 'loader', ids: [20], step: 2 },
];
