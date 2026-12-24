# The gun on the back and the shock baton (T-543, 2026-12-24)

The owner: “put the gun away completely”, run without it, and a melee, “but not a pickaxe as in ARC Raiders, think of something for a detective”.

## The gun on the back
- The swap button does both. Pressed shortly it changes the gun exactly as before, without waiting to see whether it is held: the old gun goes down at once, and only when the other one
  would come up (.25 s) does it matter that the button is still down. Held for `stow` (.42 s) the same gun goes on the back; let go in between, the swap goes on.
- Aim, fire, reload or a press of swap bring the same gun back, the shot waits `unstow` (.38 s). Healing, grenades and the baton leave it there. A knockdown puts it into the hands.
- `P.bare`: jog and sprint are 1.12 times as fast (`bare` in `FEEL`; ours, ARC Raiders was not measured). Aimed and crouched speeds stay.
- The picture: over the shoulder, never through the chest; the hand goes along and lets go there. `sling` in `js/skins.js` is how far behind the chest it lies (the Scavenger has a pack).

## The shock baton
- `js/core/melee.js` has the numbers and whom a blow meets, `blow()` in `player.js` its clock, `clubbed()` in `js/modes/fight.js` what it does, `BLOWS` in `figure.js` the motion, `js/baton.js` the picture. Button RB (`melee`), D-pad left is still free.
- With a gun in the hand the other hand strikes and the gun hangs; without one the hand on the side of the camera does. Blows alternate, forehand and backhand. .17 s until it lands, the next one after .46 s.
- A step carries to somebody up to 3 m away in front. It never turns the look: that would be aiming for the player.
- It breaks a reload and healing off, puts a grenade away, nobody shoots during it, a roll ends it. No wall and no glass between.
- 40 damage, four blows for somebody unhurt, all of them about 1.55 s. The shock holds him for .5 s, just longer than the gap between two blows. It is not a shot: no alarm for the building, hits and misses stay what they were; only the one who was hit knows.
- In the modes by the pool it only swings; it is not metered by the button tax.

## Difficulty
The pretend player at level 3, nine runs each; “rush” runs at everybody within 7 m and strikes with a perfect rhythm, which no person does:

| | deaths | damage | minutes |
| --- | --- | --- | --- |
| Factory, guns only | 4.0 | 609 | 4.1 |
| Factory, rush, 45 damage and .75 s | 1.6 | 392 | 3.2 |
| Factory, rush, 40 and .5 s (kept) | 2.1 | 418 | 3.1 |
| Institute, guns only | 4.4 | 655 | 4.4 |
| Institute, rush, 45 and .75 s | 2.6 | 459 | 3.7 |
| Institute, rush, 40 and .5 s (kept) | 3.9 | 604 | 4.2 |

If rushing turns out too strong for the owner, shorten `daze` first.

## To look at
- http://127.0.0.1:8819/people/gaits.html: “Away and back”, “Baton, gun in hand”, “Baton, gun away”, also slowly.
- In the game, frame by frame: `node tools/strip.mjs OUT.png factory/dock press=melee near=2.4 bare=1 skin=1 step=16 n=17`.
- Tests: `tests/melee.test.mjs`. Sounds `swing`, `baton`, `zap` in `tools/sounds.json`.
