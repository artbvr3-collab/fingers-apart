# The feel of ARC Raiders: look, camera, roll (T-535, 2026-12-24)

The owner's wish: a number from ARC Raiders typed into the settings feels the same here. The settings count in its units.

## Look
Their pad settings: 115 / 115, zoom multiplier 25 %, linear, dead zones 0, look boost 0, aim assist on. These are our defaults (`js/core/settings.js`).
Measured in their video (phone, 60 pictures a second), stick fully over:
- A full turn takes 75.2 pictures from the hip and 300.5 aiming: one unit is 2.5 °/s (115 → 287.5), the zoom multiplier a plain share of it. Up and down
  aiming is as fast as sideways. No ramp. Within about 1 %.
- The field of view counts the height of the picture: 80 there is about 112° across. Aiming about 44° high (±2°, with a pistol), reached in about 0.3 s.
- Middle of the head from the reticle and width of the head, as shares of the picture: hip 9 % left, 5 % up, 4.6 %; aiming 22 % left, 15 % up, 12.4 %.
  `CAMERA` (`js/core/rooms.js`) and `cameraOf` (`js/core/player.js`) are set to that, for the open modes too.
Not here: look boost (theirs is 0) and aim assist, so near an enemy it does not slow down as it does there. The curves “exponential” and “sinusoidal” are not copied.
Open: the cone from the hip (`HIP`) was once measured in footage, and nobody wrote down which field of view was assumed. If it was 80 across, the true cone is wider.

## Roll
There a quick double press of crouch. Here too (`js/core/player.js`): the first press answers at once, a second one within 0.3 s rolls. Modes see `roll`
instead of the second `slide`. A button of its own can still be given. Metres and seconds: standing 3.4 / .60, jog 3.7 / .60, sprint 5.2 / .70, a jog sideways
3.35, backwards 3.0. No hits from .04 to .34 s, then a pause of .35 s, as there is no stamina here. All of it in `FEEL` and an estimate: sources agree
only that a sprint makes it longer and backwards is shortest. A clip of the owner's rolls would settle it.

## Speeds
Jog 3.9 and sprint 7.5 m/s (were 4.5 and 7: the owner found walking too fast, running too slow). One community test of the game says 3.65 and 6.32.
