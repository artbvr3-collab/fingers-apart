/* What there is in the game, in the words of the menu: where it is found, what it is, for how many. The screens (js/ui.js) are built from these lists,
   so whatever is new needs an entry here; tests/catalogue.test.mjs finds what was forgotten. No DOM.
     id: a map (sites.js), or a mode if `mode` is set; players: '1', '2' or '1 or 2'; text: what one does there, usually the text of the plan; contest: the name of the contest of a map
   Nothing about what is in a level that is played blind: only how long it is and for how many. */
import { SITES, siteOf } from './sites.js';

const listed = s => s.replace(/, ([^,]*)$/, ' or $1'), entry = players => e => ({ players, text: e.mode ? '' : siteOf(e.id).text, ...e }), groups = (players, all) => all.map(([name, list]) => ({ name, list: list.map(entry(players)) }));
export const MODE_NAME = { balls: 'Balls', turn: 'Turnaround', circuit: 'Circuit', range: 'Near and far', rooms: 'Rooms', track: 'Target and commands', duel: 'Duel on the move', hold: 'Pure tracking', precise: 'Precise shot', dodge: 'Dodging', free: 'Warm-up' };

/* the three things one can come here for: the first screen */
export const WAYS = [
  { id: 'solo', name: 'Play alone', text: `Clear a building full of enemies: ${listed(SITES.map(s => s.name).join(', '))}. Also a long level and a test map` },
  { id: 'friend', name: 'Play with a friend', text: 'Three contests and plain duels against each other, or a long level side by side. One opens a lobby, the other types its password' },
  { id: 'training', name: 'Training', text: 'A shooting range with an obstacle course, balls to shoot, drills for aiming, tracking and dodging' },
];

export const SOLO = groups('1', [
  ['Clear the building', SITES.map(s => ({ id: s.id }))],
  ['Big maps', [{ id: 'freight', players: '1 or 2' }, { id: 'ridge', players: '2' }, { id: 'greyfield' }]],
]);

/* `short` stands beside the name in the lobby. The text of a contest begins with its name */
const contest = id => { const [, name, text] = siteOf(id).bout.text.match(/^(.*?): (.*)$/); return { id, contest: name, short: name, text: text[0].toUpperCase() + text.slice(1) }; };
const empty = s => ({ id: s.id, short: 'no enemies', text: `${s.text.replace(/, about .*|, six .*/, '')}. No enemies when two play; with friendly fire it is a duel` });
export const TOGETHER = groups('2', [
  ['Contests, one against one', ['marrow', 'vantry', 'ark'].map(contest)],
  ['Duel for points', [{ id: 'crossdock', short: 'made for duels', text: siteOf('crossdock').about }]],
  ['Side by side', [{ id: 'freight', short: 'a long level' }, { id: 'ridge', short: 'a long level' }, { id: 'proving', short: 'bots and obstacles' }]],
  ['Buildings', SITES.map(empty)],
]);

export const TRAINING = groups('1', [
  ['Move and shoot', [
    { id: 'proving', players: '1 or 2' },
    { id: 'free', mode: true, text: 'A slow buoy, nothing is measured: try your settings' },
  ]],
  ['Balls, 90 seconds', [
    { id: 'balls', mode: true, text: 'Far striped ones need the pistol, near yellow ones the SMG' },
    { id: 'turn', mode: true, text: 'A set of balls here, the next one behind you' },
    { id: 'circuit', mode: true, text: 'Run from circle to circle and shoot on the way' },
    { id: 'range', mode: true, text: 'Track a big ball up close, then take long shots' },
  ]],
  ['One skill at a time', [
    { id: 'precise', mode: true, text: 'One shot per ball, no reloading, one minute' },
    { id: 'hold', mode: true, text: 'Keep the reticle on the buoy, one minute' },
    { id: 'track', mode: true, text: 'Track the buoy and follow commands, 90 seconds' },
    { id: 'duel', mode: true, text: 'The buoy shoots back, two minutes' },
    { id: 'dodge', mode: true, text: 'Do not get hit, one minute' },
  ]],
]);

export const nameOf = e => e.mode ? MODE_NAME[e.id] : siteOf(e.id).name;
export const playersOf = e => ({ 1: 'one player', 2: 'two players' })[e.players] || 'one or two players';
export const find = (lists, id) => lists.flatMap(g => g.list).find(e => e.id === id);
/* what is being played, for the pause: its name and what it is about. two: with a friend; bout: the contest of the map is on */
export function playing(id, place, { two = false, bout = false } = {}) {
  if (id !== 'rooms') return { name: MODE_NAME[id], text: find(TRAINING, id).text };
  const e = find(two ? TOGETHER : [...SOLO, ...TRAINING], place), name = siteOf(place)?.name || MODE_NAME.rooms; if (!e) return { name, text: '' };
  return !e.contest ? { name, text: e.text } : bout ? { name: `${e.contest}, ${name}`, text: e.text } : { name, text: 'A plain duel for points' };
}
