/* The main maps, in the order of the menu. Each is a plan for site.js. */
import { FACTORY } from './factory.js';
export const SITES = [FACTORY], siteOf = id => SITES.find(s => s.id === id);
