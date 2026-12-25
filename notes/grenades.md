# Grenades and smoke (T-532)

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

## Cost (M5, picture of a 4K screen at high detail)
About +1 ms a frame with the camera in a cloud, at most +1.8 with two clouds, shots and blasts. The first throw, blast and smoke of a run make no frame late.
If it must get cheaper: fewer steps, then fewer lamps, never less density, because the picture must hide what the rules hide.

The bot throws at old places and people run away, so its runs show that nothing gets stuck or unfair, not how strong a grenade is in the hands of a person; that is open.
