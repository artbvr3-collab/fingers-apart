/* The people of the Freight Yard: who stands where, by hand (level-foes.js tells what a line means, and runs them). `id` is what the record calls them (yard-log.js: gone).
   The crew `roam` hears a shot all over the yard */
import * as level from './level-foes.js';
import { STITCHER, ANVIL, TORO, FERRO } from './combat.js';
import { TOP } from './freight.js';
import { UP } from './site.js';
export { here, cleanScene, BEAM, beamOf, struckBy } from './level-foes.js';

/* kind, gun, area, the place they keep to (x, v, y: the nearest hiding place of the area) and the point they look at */
export const FOLK = [
  { id: 1, crew: 'ware', kind: 'camper', weapon: STITCHER, zone: 'yard-ware', at: [-24, 56.4, UP], watch: [-38, 36] },
  { id: 2, crew: 'ware', kind: 'runner', weapon: STITCHER, zone: 'yard-ware', at: [-36, 49.6, 0], watch: [-40, 34] },
  { id: 3, crew: 'ware', kind: 'pusher', weapon: TORO, zone: 'yard-ware', at: [-39.4, 69.6, 0], watch: [-40, 50] },
  { id: 4, crew: 'roam', kind: 'runner', weapon: STITCHER, zone: 'yard-lane', at: [-20, 76, 0], watch: [-16, 60], told: true, ear: 45 },
  { id: 5, crew: 'roam', kind: 'pusher', weapon: ANVIL, zone: 'yard-lane', at: [-14.6, 85, 0], watch: [-16, 60], told: true, ear: 45 },
  { id: 6, crew: 'control', kind: 'camper', weapon: ANVIL, zone: 'yard-control', at: [-9, 69, TOP], watch: [9, 71] },
  { id: 7, crew: 'control', kind: 'pusher', weapon: TORO, zone: 'yard-control', at: [7.6, 71, TOP], watch: [-10, 71] },
  { id: 8, crew: 'control', kind: 'runner', weapon: STITCHER, zone: 'yard-control', at: [8.5, 73.8, TOP], watch: [0, 70] },
  { id: 9, crew: 'call', kind: 'pusher', weapon: STITCHER, zone: 'yard-lane', at: [-17.4, 101.4, 0], watch: [-16.5, 80], free: true, hunt: true, told: true, when: l => l.call > 0 },
  { id: 10, crew: 'call', kind: 'runner', weapon: ANVIL, zone: 'yard-lane', at: [-15.6, 101.4, 0], watch: [-16.5, 80], free: true, hunt: true, told: true, when: l => l.call > 0 },
  { id: 11, crew: 'sniper', kind: 'camper', weapon: FERRO, zone: 'yard-roofs', at: [20.35, 52, TOP], watch: [0, 40], free: true, sniper: true, told: true, posts: [52, 34.4] },
];
/* after a knockdown of both: whoever was beaten out of a crew that is not beaten yet */
export const again = log => level.again(log, FOLK);
