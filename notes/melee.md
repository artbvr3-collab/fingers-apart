# The gun on the back and the shock baton (T-543, 2026-12-24)

The owner: “put the gun away completely”, run without it, and a melee, “but not a pickaxe as in ARC Raiders, think of something for a detective”.

## The gun on the back
- The swap button does both. Pressed shortly it changes the gun exactly as before, without waiting to see whether it is held: the old gun goes down at once, and only when the other one
  would come up (.25 s) does it matter that the button is still down. Held for `stow` (.42 s) the same gun goes on the back; let go in between, the swap goes on.
- Aim, fire, reload or a press of swap bring the same gun back, the shot waits `unstow` (.38 s). Healing, grenades and the baton leave it there. A knockdown puts it into the hands.
- `P.bare`: jog and sprint are 1.12 times as fast (`bare` in `FEEL`; ours, ARC Raiders was not measured). Aimed and crouched speeds stay.
- The picture: a long gun goes round the right side to the small of the back, never through the body, the pistol to the right hip; the hand goes along and lets go there. `sling` in `js/skins.js` is how far behind the middle of the body a gun lies (the Scavenger has a pack), `hip` how far to the side the pistol.

### Both guns on the body (2026-12-25)
The owner: “both guns always on the character, and they really take them off themselves”. Only a picture: a swap takes as long as before, and nobody is hit differently.
- `stowed()` in `figure.js` has the places: the pistol at the right hip, a long gun across the small of the back, of two long ones the second over the first, steeper (`SLUNG`). The second gun is drawn with two bones of its own (`BONE.spare`, `uOn` in the shader), and it is `P.other`; enemies have none. The other player's comes over the line (`other` in `mate.js`), so both sides need the same version (`VERSION` in `together.js`).
- A swap (`stowing()`, `STOW`): the old gun is on the body after .22 s, the new one leaves it .27 s before the end. Always the right hand does it, also when the gun is carried on the left.
- Between the two the hand goes past the ribs, not behind the back, and `wrist()` never lets it bend more than 60°: the owner saw at once a hand that stuck out of the forearm at a right angle.
- Taken from below (owner, 2026-12-25: over the shoulder, like a sword, the arm looked broken). The grip lies at the right side of the waist, the barrel down to the left, so the hand goes back past the hip with the barrel along the forearm and the elbow behind; `BESIDE` is the place beside the leg it passes. Tested: no hand over the shoulder, no elbow above it, no butt beside the head.
- About to catch an edge in the air the hand lets go of the gun sooner (`letting`): from the waist up there it is a long way, and it jumped.
- The short cape does not follow an arm that is raised (`raised` in `cape.js`), else it flew over the head (now only at an edge she holds).
- To look at: “Swap guns” and “Slow” on http://127.0.0.1:8819/people/gaits.html.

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
