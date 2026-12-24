/* The main maps, in the order of the menu. Each is a plan for site.js. */
import { FACTORY } from './factory.js';
import { INSTITUTE } from './institute.js';
import { QUAY } from './quay.js';
export const SITES = [FACTORY, INSTITUTE, QUAY], siteOf = id => SITES.find(s => s.id === id);
