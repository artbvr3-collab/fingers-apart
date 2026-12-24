# Gamepad trainer: how the enemies of the sites think (T-534, 2026-12-24)

The owner's wish: enemies that work together, go round the player and hide like rats, but never a crowd running to one point from
the whole map. Only the sites have this; the older rooms keep the plain kinds of `js/core/foe.js`.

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
  player is within 7 m or looks away within 15 m, and move after two strikes. Shot at, a rat fights or runs to another place (`exposed`; not `bare`, which `figure()` reads as the gun on the back).
- No news for 8 s: one looks at the last place and up to three hiding places near by, then all go home.
- Nobody has to be hunted for: after 6 s in an area pushers get a hint every 8 s; after 20 s without contact the nearest one comes, after 40 s a rat too.
- The last crew has no area (`hunt`) and gets a hint every 4 s.
- Damage and health are untouched. `TOKENS` in `fight.js`: one enemy shoots at a time below level 2, two from there on (until 2026-12-24 from level 4).
- After a knockdown the enemies of the area where the player fell, and of the area of whoever shot, come back, those already down too. Clear areas stay clear.

## Difficulty (2026-12-24)
The owner's wish: fights a little harder without crowds, better aim, and no automatic easing: only the player's hand changes the difficulty.
- The setting `level` (0 to 10, default 3; slider in the menu and in the settings) counts at once, also during a run; only how many enemies there are is dealt at its start.
- Nothing in a building changes it: not wounds, knockdowns, kills or clear areas. The old mercy, one enemy fewer after three knockdowns in one place, is gone.
- `first` in `foeTune`: how much worse somebody aims in the first 1.2 s of seeing the player, 1.6 at level 0 to 1.1 at level 10 (was 1.8 always).
- The modes outside the buildings stay adaptive on purpose.

The pretend player (`tests/bot.mjs`) turns the level down by one after each knockdown, takes the second gun instead of reloading before an enemy, and goes out of sight to reload or heal.
Eight runs of up to 4 minutes at a fixed level 1 / 3 / 6 with the speeds and guns of 2026-12-24, before → after this change: damage taken per minute, factory 137 / 163 / 221 → 132 / 203 / 303, institute 106 / 158 / 262 → 152 / 217 / 405.
Still, a few dealt hands (two pushers in a small first room) can hold it up for minutes.

## Nobody stands wedged (2026-12-24)
Enemies could hang for good in the Institute. Three causes, all covered by `tests/stuck.test.mjs`:
- The foot of a stair had two nodes on top of each other in `Floors`, and no way led into the lower one. Heights within .3 m are one node now, the higher one, as `support` has it.
- A planned way (`wary`) is a narrow strip. Whoever left it, by dropping from a ledge for example, walked straight at the goal and into a railing; now it takes the usual way (`move` in `foe.js`).
- Somebody standing in a narrow place held up whoever wanted past, the push apart undid every step. After `HELD` seconds on the spot the two may pass through each other for `PASS` seconds (`act` in `fight.js`).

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

## The team that roams (T-537, 2026-12-24)
A plan may say `roam: { from, rooms }`: the enemies of the area `from` are then one team, never rats, and all the rooms named are their ground
(`js/core/roam.js`). Orrin Quay and Kelder Cistern have it. Without the field no line of it runs and no dice are drawn: twelve runs of the two older maps
gave the same positions step by step before and after.
- Calm: 3 s after the start and then every 7 to 15 s they walk to another room together, not back to the last one. Where somebody lives
  already only as many go in as fit (`MOST`, three), the others wait in the hall beside the way in.
- Fight: planned like any team, but the way round may lead through another room, and it does not count as the one enemy who may be away.
- They fall back when one of them is down or has lost the shield: one after the other, the healthiest last, to places the player does not see,
  in another room if possible. After 2.5 to 5.5 s they come again from another side, to where the player was last seen or heard. Then not again
  for 22 s, and a last man alone does it only once (else he can be chased for minutes).
- After a fight they stay near where it ended and go on from there.
- Whose room is full is counted by where they are going (`counts`), so three may pass through a room where one lives for a moment; under 3 % of the time.
Tests: "roam" at the end of `tests/squad.test.mjs`.

## Tuning
By level in `foeTune`: `call` (seconds until a team knows), `flank`, `help` (chances), `late` (seconds of a fight before help). The rest are
the constants at the top of `squad.js`. `node tools/foes.mjs factory 4 4` plays runs and prints the numbers; tests: `tests/squad.test.mjs`.

Six runs each of the pretend player, before → after: deaths, factory 8.3 → 6.7, 11 → 11.5, 17 → 13.2 (levels 1, 4, 7), institute 8.5 → 8,
12.8 → 12.3, 17.3 → 14.7; 5 to 15 attempts to go round per run. The pretend player does not turn round or use cover like a person, so this says
"not broken", not "as hard as before". The crew costs about 0.001 ms a step on average; planning a way takes up to some 5 ms, rarely 8.
