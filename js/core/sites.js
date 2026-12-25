/* The main maps, in the order of the menu. Each is a plan for site.js. */
import { FACTORY } from './factory.js';
import { INSTITUTE } from './institute.js';
import { QUAY } from './quay.js';
import { CISTERN } from './cistern.js';
import { MARROW } from './marrow.js';
import { VANTRY } from './vantry.js';
import { ARK } from './ark.js';
import { CROSSDOCK } from './crossdock.js';
import { PROVING } from './proving.js';
import { GREYFIELD } from './greyfield.js';
import { FREIGHT } from './freight.js';
import { RIDGE } from './ridge.js';
export const SITES = [FACTORY, INSTITUTE, QUAY, CISTERN], ARENAS = [CROSSDOCK, MARROW, VANTRY, ARK], RANGES = [PROVING], TRIALS = [GREYFIELD], LEVELS = [FREIGHT, RIDGE], siteOf = id => [...SITES, ...ARENAS, ...RANGES, ...TRIALS, ...LEVELS].find(s => s.id === id);   // nobody clears the last two: ARENAS are for two players against each other (modes/versus.js), RANGES to practise in, alone or together (modes/proving.js); TRIALS try out what the big levels need; LEVELS are the big ones, played through once by two (modes/yard.js, …)
