/* Which class plays a level that is gone through together, by the id of its plan (LEVELS in core/sites.js). One without an entry here cannot be started; how one is made: level.js */
import { Yard } from './yard.js';
import { Ridge } from './ridge.js';
export const LEVEL_MODES = { freight: Yard, ridge: Ridge };
