# Gamepad trainer: grenades and smoke (T-532)

Owner's wish (2026-12-23): variety in the run, after the item wheel of ARC Raiders. Only the player throws.

## Hands
- The wheel (hold LB) has seven places: bandage, medkit, stim, shield, frag, smoke, snap hook. Heals keep their directions; a tap on LB
  still uses the last heal at once.
- D-pad up takes the last grenade into the hand, again (or swap) puts it away; reload puts it away and reloads. The arc
  shows as soon as it is in the hand. Hold RT: the arm goes back; let go: it flies. No cooking: the 3 s begin when it leaves the hand. A pause never throws.
- Pocket: starts with one of each, at most two of each. On the shelves: one for every quiet area, .25 elsewhere, with dice
  of their own, so the enemies and things of an old seed stay the same (this is what makes bot runs comparable).

## Rules (`js/core/nades.js`, `smoke.js`, `combat.js`)
- The arc and the flight are one function with the same steps (`fly`): never compute one of them another way.
- Frag: `BLAST` 80 damage up to 2 m, none from 7.5 m, through the shield as a shot is. Cover protects: rays to several points of
  the body. The thrower takes half and always keeps 1 health. Enemies run from one that lies near them (`dread` in `foe.js`).
- Smoke: a cloud on a grid of .6 m that spreads through free cells only (never through a wall, a shutter or glass), 4 m, 12 s, three at
  most. It hides both ways alike (`veiled`) and stops no bullet. An enemy that loses the player fires half a burst at the
  old place, and again after a noise; a pusher goes to the last known place, not to the player.

## Picture
- `js/thrown.js`: grenades, arc, blast, sparks. `js/glsl-smoke.js`: one march through the grid of the rules at a quarter of the size, lit by
  three lamps, moon, flashlight and flashes. What the picture hides and what the rules hide come from the same grid.
- The space between the eye and the player is carved free, else one would not see oneself in the cloud.
- The pass runs only while a cloud or the smoke of a blast is in view. The first pictures of a run draw an invisible puff: this
  builds the shaders, so the first throw does not stop the game. Keep it.
- To look: `tools/look.mjs DIR institute/chamber~8` (cloud 8 m ahead; `~0` around the player, `~b` blasts, `~f` firing),
  `tools/strip.mjs OUT.png factory/bridge nade=4` (the arm) and `boom=7` (a blast frame by frame).

## Numbers of 2026-12-23 (M5, picture of a 4K screen at the highest detail, headless Chrome, no screen limit; mean and 99%)
| | factory `hallNorth` | institute `chamber` |
|---|---|---|
| no cloud | 3.9 / 4.7 ms (before this work the same) | 4.2 / 5.2 ms |
| camera in a cloud | 5.0 / 6.4 ms | 5.3 / 6.0 ms |
| two clouds, firing | 5.3 / 6.2 ms | 5.7 / 7.1 ms |
| two clouds, firing, blasts | 5.5 / 9.1 ms | 6.0 / 7.4 ms |

If it must get cheaper: fewer steps, then fewer lamps, never less density, because the picture must hide what the rules hide.
First throw, blast and smoke of a run at 60 Hz: no frame later than its turn.

Bot runs, 24 seeds, difficulty 3 (mean): all finish.
| | seconds | knockdowns |
|---|---|---|
| factory before = now without throwing | 305 | 10.4 |
| factory with grenades | 309 | 9.8 |
| institute before = now without throwing | 331 | 10.1 |
| institute with grenades | 357 | 10.4 |
The bot throws 4 to 5 a run and hits .3 to .5 enemies with them: it throws at old places and people run away. So its runs show
that nothing gets stuck or unfair, not how strong a grenade is in the hands of a person; that is open.
