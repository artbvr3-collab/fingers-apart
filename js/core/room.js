/* What two players have agreed on: the map, the rules and the run that is on. Either of them may change anything at any time, in the lobby and
   during a run. Every change makes a new record with the next number, and the higher number counts on both sides; when both change something
   at the same moment, the host's record stays. No DOM, no network; whatever comes from the other machine goes through roomOf(). */
import { SITES, ARENAS, RANGES, LEVELS, siteOf } from './sites.js';

export const MAPS = [...SITES, ...ARENAS, ...RANGES, ...LEVELS];
const times = v => `× ${v}`;
/* `list`: the values there are, `def`: the usual one; fight: it only means something with friendly fire; on: the maps it means something on */
export const RULES = [
  { id: 'ff', name: 'Friendly fire', hint: 'Shots, grenades and the baton hurt your friend, and every knockdown is a point.', def: false },
  { id: 'bout', name: 'Contest of the map', hint: 'The Marrow, Vantry’s and the Ark each have a contest of their own. Off: a plain duel for points. Counts from the next start.', def: true, on: place => !!siteOf(place).bout },
  { id: 'goal', name: 'Points to win', hint: 'You begin at the two ends of the map. No limit: side by side, and it never ends. The shooting range has no end either.', list: [0, 1, 3, 5, 10, 15, 20, 30], def: 10, show: v => v ? `${v}` : 'No limit', fight: true },
  { id: 'damage', name: 'Damage', hint: 'What a hit on each other costs.', list: [.25, .5, 1, 2, 5, 20], def: 1, show: times, fight: true },
  { id: 'arrow', name: 'Arrow to your friend', hint: 'Off: you have to hear and see each other.', def: true },
  { id: 'ammo', name: 'Endless ammo', hint: 'No reloading.', def: false },
  { id: 'items', name: 'Endless items', hint: 'Grenades, healing and the snap hook never run out.', def: false },
  { id: 'gravity', name: 'Gravity', hint: 'Less of it: higher and longer jumps.', list: [.25, .5, .75, 1, 1.5], def: 1, show: times },
  { id: 'speed', name: 'Running speed', hint: 'On the feet; rolls and slides stay as they are.', list: [.5, .75, 1, 1.25, 1.5], def: 1, show: times },
].map(r => ({ show: v => v ? 'On' : 'Off', ...r }));
const fits = (r, v) => r.list ? r.list.includes(v) : typeof v === 'boolean';
export const freshRules = () => Object.fromEntries(RULES.map(r => [r.id, r.def]));
export const cleanRules = q => Object.fromEntries(RULES.map(r => [r.id, fits(r, q?.[r.id]) ? q[r.id] : r.def]));

/* n: the number of the change, by: who made it ('host', 'guest'); place: the chosen map; round: the match that counts, a higher one begins at nil;
   run: { place, seed } while they play, the seed tells one run from the next, null in the lobby */
export const freshRoom = (by, place) => ({ n: 0, by, place, rules: freshRules(), round: 1, run: null });
export const changed = (room, by, patch) => ({ ...room, ...patch, n: room.n + 1, by });
export const newer = (own, q) => q.n > own.n || q.n === own.n && q.by === 'host' && own.by === 'guest';
/* an arena is made for a fight: choosing it switches that on, everything can be switched back */
export const choose = (room, place) => ({ place, rules: siteOf(place).arena && place !== room.place ? { ...room.rules, ff: true, arrow: false } : room.rules });
const whole = (v, least, most) => Number.isInteger(v) && v >= least && v <= most;
/* a record from the other machine, or null if it is none */
export function roomOf(q) {
  if (!q || !whole(q.n, 0, 1e9) || !['host', 'guest'].includes(q.by) || !whole(q.round, 1, 1e6)) return null; const map = id => typeof id === 'string' && siteOf(id)?.id, place = map(q.place); if (!place) return null;
  if (q.run && !(map(q.run.place) && whole(q.run.seed, 1, 1e9))) return null; return { n: q.n, by: q.by, place, rules: cleanRules(q.rules), round: q.round, run: q.run ? { place: q.run.place, seed: q.run.seed } : null };
}
/* what is different between two records, as lines to read */
export function news(was, now) {
  const out = RULES.filter(r => was.rules[r.id] !== now.rules[r.id]).map(r => `${r.name}: ${r.show(now.rules[r.id]).toLowerCase()}`); if (now.run?.seed !== was.run?.seed) out.push(now.run ? `Start: ${siteOf(now.run.place).name}` : 'Back to the lobby'); else if (was.place !== now.place) out.push(`Next map: ${siteOf(now.place).name}`); else if (now.round > was.round) out.push('The score is nil again'); return out;
}
