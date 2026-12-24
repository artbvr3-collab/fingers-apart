# Gamepad trainer: how the enemies of the sites think (T-534, 2026-12-24)

The owner's wish: enemies that work together, go round the player and hide like rats, but never a crowd running to one point from
the whole map. Only the sites (Factory, Institute) have this; the older rooms keep the plain kinds of `js/core/foe.js`.

`js/core/foe.js` is one body: it sees, shoots, walks. `js/core/squad.js` (`Crew`) thinks for an area, four times a second, one area at a
time, and hands out tasks. A new map needs nothing of its own: everything comes from hiding places, holes and links of the plan.

## Rules
- Nobody knows where the player is, only where somebody last saw or heard them (`at`, `news` seconds ago). Shots, a reload and
  running are heard as before; a near miss is heard by whoever it was meant for.
- Everybody stays in their area and 3 m past its edge (`EDGE`). One enemy of the whole building at a time may be away (`out`): a helper
  from a neighbouring area, tried once per area and never the last one of an area, or one who goes round through another door.
  Then nobody leaves for 15 s (`REST`). Short ways home through a neighbour's area can happen.
- 70 % of areas with two or more are a team: one shoots (`pin`), one goes round (`flank`) by a way out of sight (`Floors.wary`) to where the
  directions are at least 55° apart (36° if there is nothing better), a third watches the way out (`guard`), at most one comes close (`press`).
- At most three in an area (`MOST`; the owner: “teams of up to 3”), a helper comes only where fewer are left.
- Whoever hears shooting in an area tells everybody there: a team after `call` seconds, loners after 1.6 times that, and loners go round only
  a third as often. One comes at the player (always when nobody watches the way out), the others take posts from the side or the exit, each after
  a moment of their own (`late`).
- Rats: 40 % of single enemies, 25 % of areas of loners have one. They do not shoot while hidden (unless within 4 m), come out when the
  player is within 7 m or looks away within 15 m, and move after two strikes. Shot at, a rat fights or runs to another place (`bare`).
- No news for 8 s: one looks at the last place and up to three hiding places near by, then all go home.
- Nobody has to be hunted for: after 6 s in an area pushers get a hint every 8 s; after 20 s without contact the nearest one comes, after 40 s a rat too.
- The last crew has no area (`hunt`) and gets a hint every 4 s.
- Damage, health and the number of shooters at a time (`TOKENS`) are untouched.

## Under fire (2026-12-24)
The owner's complaint: enemies stood like posts while being shot at. Now a hit, or now and then a near miss, gets an `answer` after a short
moment (`Foe.react`, `choose` in `foe.js`): into cover, from side to side while shooting, down on the knees, or standing. Which one is a matter of
kind (`ANSWERS`), of the person (`bold`), of health left, and rarely the same twice. Standing and kneeling last only as long as there is something to
shoot; so does the pause between two bursts and the wait for a turn to shoot (`TOKENS`): then they step aside or go back into cover. A magazine is
changed in cover, or at least on the move. Whoever is on the way round the player keeps going. Runners who know where the player is run to places
with a view of them, not anywhere.
The owner decided not to make up for it with worse aim or slower reactions: if it is too hard, fewer enemies.

Six runs each of the pretend player, before → after, levels 1 / 4 / 7: share of the time in view and just hit in which they stand still, factory
35 / 40 / 41 → 13 / 11 / 13 %, institute 57 / 57 / 59 → 23 / 19 / 21 % (most of the rest is the moment before they react); deaths in six runs,
factory 40 / 69 / 79 → 32 / 72 / 85, institute 48 / 74 / 88 → 43 / 65 / 83. Time per step is the same.

## Tuning
By level in `foeTune`: `call` (seconds until a team knows), `flank`, `help` (chances), `late` (seconds of a fight before help). The rest are
the constants at the top of `squad.js`. `node tools/foes.mjs factory 4 4` plays runs and prints the numbers; tests: `tests/squad.test.mjs`.

Six runs each of the pretend player, before → after: deaths, factory 8.3 → 6.7, 11 → 11.5, 17 → 13.2 (levels 1, 4, 7), institute 8.5 → 8,
12.8 → 12.3, 17.3 → 14.7; 5 to 15 attempts to go round per run. The pretend player does not turn round or use cover like a person, so this says
"not broken", not "as hard as before". The crew costs about 0.001 ms a step on average; planning a way takes up to some 5 ms, rarely 8.
