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
- Rats: 40 % of single enemies, 25 % of areas of loners have one. They do not shoot while hidden (unless within 4 m), come out when the
  player is within 7 m or looks away within 15 m, and move after two strikes.
- No news for 8 s: one looks at the last place and up to three hiding places near by, then all go home.
- Nobody has to be hunted for: after 6 s in an area pushers get a hint every 8 s; after 20 s without contact the nearest one comes, after 40 s a rat too.
- The last crew has no area (`hunt`) and gets a hint every 4 s.
- Damage, health and the number of shooters at a time (`TOKENS`) are untouched.

## Tuning
By level in `foeTune`: `call` (seconds until a team knows), `flank`, `help` (chances), `late` (seconds of a fight before help). The rest are
the constants at the top of `squad.js`. `node items/gamepad-trainer/tools/foes.mjs factory 4 4` plays runs and prints the numbers; tests: `tests/squad.test.mjs`.

Six runs each of the pretend player, before → after: deaths, factory 8.3 → 6.7, 11 → 11.5, 17 → 13.2 (levels 1, 4, 7), institute 8.5 → 8,
12.8 → 12.3, 17.3 → 14.7; 5 to 15 attempts to go round per run. The pretend player does not turn round or use cover like a person, so this says
"not broken", not "as hard as before". The crew costs about 0.001 ms a step on average; planning a way takes up to some 5 ms, rarely 8.
