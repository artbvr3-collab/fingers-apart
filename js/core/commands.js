/* The console of two players: a line of text becomes a change of the room (room.js) or something done in the run. Both have it, and whatever one
   does the other is told. The page gives `api`:
     room; map(id), rule(id, value), reset(), start(), end(), score(): change what is agreed; live: a run is on; ping: milliseconds
     deed(name, item): something in the run, one of DEEDS; gives a line if it cannot be done now
     tries: the run is a level for two (modes/level.js), where TRIES work too, and what the level has of its own, { name: help }; else null. There the console opens also for one player; then `room` is null */
import { RULES, MAPS } from './room.js';
import { ITEMS } from './heal.js';

/* what the other one reads about it. Only the name goes over the line, so what only one level has (`tries` in modes/level.js) stands here too */
export const DEEDS = { heal: 'is healed', give: 'has taken something', goto: 'has come to you', bring: 'has fetched you', noclip: 'has switched noclip', hint: 'asks for a hint', line: 'has switched a line from the console', mirror: 'has turned a mirror from the console', step: 'has gone to another step of the level', foes: 'has changed the enemies' };
/* for trying out a level for two, only there */
const TRIES = { noclip: 'fly through everything, nobody notices you. Sprint: fast, Aim: slow, Jump: up, Crouch: down. Again: back on your feet', step: 'step 5: go to a step of the level, with everything that belongs to it. Without a number: all of them', foes: 'foes off, foes on, foes aim 1.5, foes damage 0.5 (1: as built)', hint: 'the next hint for where you are now. With a friend: when both have asked' };
const DO = {
  help: 'all commands', rules: 'how everything is set now', map: 'map factory: the next map', start: 'begin on the chosen map, or begin anew', lobby: 'end the run, back to the lobby', score: 'back to nil', reset: 'all rules as usual',
  heal: 'full health and shield', give: 'give frag: one more of it', goto: 'to your friend', bring: 'your friend to you', ping: 'the delay', clear: 'an empty console',
};
export const NAMES = [...Object.keys(DO), ...RULES.map(r => r.id), ...Object.keys(TRIES)], ALONE = ['help', 'heal', 'give', 'clear'];   // ALONE: what makes sense without a friend
/* typed with a Russian or Ukrainian layout still on: the same keys, read as Latin ones */
const CYRILLIC = 'йцукенгшщзхъфывапролджэячсмитьбюіїє', LATIN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.s]'";
export const latin = s => [...s].map(c => { const i = CYRILLIC.indexOf(c.toLowerCase()); return i < 0 ? c : LATIN[i]; }).join('');
const flat = s => s.toLowerCase().replace(/[^a-z0-9.]/g, '');
/* by its whole name or the beginning of one */
const named = (list, word, name) => { const w = flat(word), all = list.map(q => [q, name(q).map(flat)]); return w ? (all.find(([, n]) => n.includes(w)) || all.find(([, n]) => n.some(s => s.startsWith(w))))?.[0] : undefined; };
const choices = r => r.list ? r.list.map(v => r.id === 'goal' && !v ? 'off' : v).join(', ') : 'on, off';
const value = (r, w) => r.list ? (v => r.list.includes(v) ? v : undefined)(r.id === 'goal' && w === 'off' ? 0 : w === '' ? NaN : +w) : ['on', '1', 'true'].includes(w) ? true : ['off', '0', 'false'].includes(w) ? false : undefined;
const state = (r, room) => `${r.id}: ${r.show(room.rules[r.id]).toLowerCase()}`;

/* gives the lines of the answer; 'clear' is for the page */
export function command(line, api) {
  const [word = '', ...rest] = latin(line).trim().toLowerCase().split(/\s+/), arg = rest.join(' '), { room } = api; if (!word) return [];
  if (Object.hasOwn(TRIES, word) || api.tries && Object.hasOwn(api.tries, word)) { if (!api.tries) return ['Only in a level for two']; const no = api.deed(word, arg); return no ? no.split('\n') : []; }
  const rule = RULES.find(r => r.id === word); if (!room && (rule || Object.hasOwn(DO, word) && !ALONE.includes(word))) return ['Only with a friend']; if (rule) { if (!arg) return [`${state(rule, room)} (${choices(rule)}). ${rule.hint}`]; const v = value(rule, arg); if (v === undefined) return [`${rule.id} takes ${choices(rule)}`]; api.rule(rule.id, v); return []; }
  if (!Object.hasOwn(DO, word)) return [`No command “${word}”. Type help`];
  if (word === 'help') return [...(api.tries ? Object.entries({ ...TRIES, ...api.tries }) : []), ...Object.entries(DO).filter(([k]) => room || ALONE.includes(k))].map(([k, t]) => `${k}: ${t}`).concat(room ? RULES.map(r => `${r.id}: ${r.name.toLowerCase()} (${choices(r)})`) : [], api.tries ? [] : Object.entries(TRIES).map(([k, t]) => `${k}: in a level for two: ${t}`));
  if (word === 'rules') return [`map: ${MAPS.find(m => m.id === room.place).name}`, ...RULES.map(r => state(r, room))];
  if (word === 'map') { const m = named(MAPS, arg, q => [q.id, q.name]); if (!m) return [`Maps: ${MAPS.map(q => q.id).join(', ')}`]; api.map(m.id); return [`${m.name} is next. Type start to go there`]; }
  if (word === 'ping') return [api.ping ? `${api.ping} ms there and back` : 'Nobody is there']; if (word === 'reset' || word === 'start') { api[word](); return []; }
  if (!api.live) return ['Only during a run']; if (word === 'lobby') { api.end(); return []; } if (word === 'score') { api.score(); return []; }
  let item; if (word === 'give') { item = named(ITEMS.map((q, i) => ({ q, i })).filter(({ q }) => !q.tool), arg, ({ q }) => [q.name])?.i; if (item === undefined) return [`give takes ${ITEMS.filter(q => !q.tool).map(q => q.name.toLowerCase()).join(', ')}`]; }
  const no = api.deed(word, item); return no ? [no] : [];
}
/* the rest of a word that is being typed, if only one fits. more: names of the level */
export const complete = (line, more = []) => { const w = latin(line).toLowerCase(), hit = [...NAMES, ...more].filter(n => n.startsWith(w)); return w && !w.includes(' ') && hit.length === 1 ? `${hit[0]} ` : line; };
