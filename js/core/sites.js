/* The main maps, in the order of the menu. Each is a plan for site.js. */
import { FACTORY } from './factory.js';
import { INSTITUTE } from './institute.js';
import { QUAY } from './quay.js';
import { CISTERN } from './cistern.js';
import { CROSSDOCK } from './crossdock.js';
import { PROVING } from './proving.js';
export const SITES = [FACTORY, INSTITUTE, QUAY, CISTERN], ARENAS = [CROSSDOCK], RANGES = [PROVING], siteOf = id => [...SITES, ...ARENAS, ...RANGES].find(s => s.id === id);   // nobody clears the last two: ARENAS are for two players against each other (modes/versus.js), RANGES to practise in, alone or together (modes/proving.js)
