# The guns of the fights

2026-12-24, T-547. Four guns (`GUNS` in `js/core/combat.js`), two are carried: “First gun” and “Second gun” in the menu and the settings (`gun1`, `gun2`; the default is Stitcher and Anvil, never the same one twice). The first is in the hands at the start of a run, the swap button brings the other. This holds on all sites, looking around together and one against one. Enemies carry the Stitcher and the Anvil only. The drills keep kits of their own.

## What the owner asked for
- The Stitcher scatters more: a gun for short to middle range.
- Crouched one shoots a little more exactly than standing.
- A pump shotgun and a rifle with a single round after Il Toro and Ferro of ARC Raiders, with their damage.

## Numbers from ARC Raiders (level I, read 2026-12-24)
- Il Toro: 9 pellets of 7, no extra for the head, 38 shots a minute, 5 shells, loaded one by one (1.7 s for the first, .7 s for each further one, about .52 s to close: 5.02 s from empty), half of the damage left far away. https://arcraiders.wiki/wiki/Il_Toro, https://killmath.com/arc-raiders/weapons/il-toro
- Ferro: 40, head 2.5 times, one round, reload 2.88 s (here 2.2 s, see below). https://arcraiders.wiki/wiki/Ferro, https://killmath.com/arc-raiders/weapons/ferro

## Our own estimates (in no source: change these first when it feels wrong)
- All cones, radius in rad, hip / aimed: Stitcher .029 / .0093, Il Toro .049 / .034, Ferro .045 / .0006. The unit of “dispersion” over there is not known.
- Where the damage of Il Toro falls: full up to 6 m, half from 20 m on (`fade`).
- All kicks, and `every` of the Ferro (1.4 s; the reload, 2.2 s, is longer, so it hardly matters).
- Crouched: every cone times .8 (`LOOSE.crouch` in `player.js`), aimed as well. On the move, in the air and in a burst it grows as before.

## What it means
Share of hits on a standing body with perfect aim, 1.5 s of fire. Stitcher before: aimed 100 % up to 30 m, hip 75 % at 20 m. Now aimed 98 / 84 / 68 / 46 % at 10 / 15 / 20 / 30 m (crouched 81 % at 20 m, 57 % at 30 m), hip 83 / 59 / 39 % at 10 / 15 / 20 m. Il Toro, aimed: about 61 of 63 at 6 m, 42 at 10 m, 24 at 15 m, 12 at 20 m.
The bot, which only uses the Stitcher, needs 10 to 20 % longer for the factory and falls about a quarter more often (24 runs each at difficulty 0, 3 and 7). Every run still ends.

2026-12-25, asked for by the owner: Il Toro and the Stitcher scatter less (before .075 / .052 and .040 / .013), the Ferro loads in 2.2 s instead of 2.88 s. How much is our choice. The two lines above are from before. Now, the same measurement: Stitcher aimed 100 / 91 / 79 / 53 % at 10 / 15 / 20 / 30 m, hip 92 / 69 / 50 / 23 %; Il Toro aimed 61 / 51 / 31 / 18 of 63 at 6 / 10 / 15 / 20 m, hip 59 / 39 / 19 / 11 (before 51 / 29 / 14 / 6). Enemies are not touched: they aim by `foeTune.error`, not by these cones.

2026-12-25, once more a little less for both (owner; about 15 %, our choice; before .034 / .011 and .058 / .040). The same measurement: Stitcher aimed 100 / 98 / 83 / 63 % at 10 / 15 / 20 / 30 m, hip 97 / 75 / 59 / 33 %; Il Toro, damage of one load to somebody without a shield, aimed 61 / 52 / 35 / 22 of 63 at 6 / 10 / 15 / 20 m, hip 60 / 43 / 25 / 13.

## The circle of the reticle is the cone (owner, 2026-12-25)
- With “Circle shows spread” its radius is `spreadOf`, nothing else: every bullet of this moment lands inside. Before, it was never smaller than “Circle size” and swelled with each shot, so crouching could hardly be seen.
- Crouching takes a fifth off, little by little as she goes down (before, the cone jumped halfway). At 1080 lines: Stitcher hip 19, crouched 15, aimed 14, aimed and crouched 11 px; Il Toro 32 / 25 / 50 / 40. It never gets smaller than fits around the dot (Anvil and Ferro, aimed).
- **Il Toro's circle is larger when aiming**, although the cone is narrower: the zoom shows everything more than twice as large, the target too.
- The heavy guns still throw it open for a moment after a shot; it is closed again before the next one is possible.

## Bullets that fly (owner, 2026-12-25: “light ballistics”, only outside)
- Only under the open sky (`level.sky`, out of `air` and the roofs of the plan) and only beyond the first 20 m (`FREE` in `engine.js`). Indoors, close by, and on every map without `air` a shot is there at once, as before: so today it is only the yard of Grey Field.
- `speed` in m/s, **our estimates**: Stitcher 140, Il Toro 110, Anvil 160, Ferro 260. At 40 m that is .14 / .18 / .13 / .08 s, at 60 m twice as much. Whoever runs across has to be led a little; whom a bullet meets is decided when it gets there.
- They fall (owner, the same day: without it “all the fun is gone”). The reticle is true up to those 20 m, from there on the bullet drops, `DROP` 20 m/s², twice the earth, or nobody would see it in a yard of 60 m. Lower than the dot at 40 / 60 / 75 m: Stitcher .2 / .8 / 1.5 m, Il Toro .3 / 1.3 / 2.5, Anvil .2 / .6 / 1.2, Ferro .06 / .24 / .45. Under a roof it falls no further.
- The circle and the yellow reticle know nothing of the fall: far away they tell where the dot is, not where the bullet lands. The hit mark and the sound of a head shot come when the bullet arrives.
- In the numbers such a shot is a miss until it arrives (`arrived()` in `fight.js`); the pellets of a load are one hit.
- The enemies' bullets have always flown, 38 m/s, everywhere.

## How it works
- Pellets: `scatter()` in `engine.js`. One `shot` event with the first pellet, the others in `more`; the hits on one enemy are added up into one hit mark and one sound.
- Il Toro is racked by hand after each shot (`PUMP`, `pumpOf` in `recoil.js`) and once more after a reload from empty. The trigger breaks the reload off: the shells that are in stay in.
- A reload that is broken off gives nothing for free. Before, an Anvil with one round left was full again after reload and trigger.
- The bone `mag` is the pump of Il Toro and the barrel of the Ferro, which breaks open. The supporting hand holds at `HOLD` (`figure.js`); further forward the arm is too short when looking steeply up or down (`tests/gait.test.mjs`).
- Sounds (`toro*`, `ferro*` in `tools/sounds.json`) come from Stable Audio 3 like the others. Levels were measured, nobody has listened yet.
- Pictures: `people/gaits.html?gun=toro` and `gun=ferro`, or `node tools/strip.mjs OUT.png factory gun=2` (3 is the Ferro).
- A gun at a wall (owner, 2026-12-25): the bullet flies along the look of the camera, the gun hangs lower and to the side, so at a corner it used to shoot out of the wall. `aside()` in `js/core/muzzle.js` looks for the nearest place between the usual grip and the line of the look (a hand's breadth under it, the reticle stays free) from where barrel and bullet are clear. With no such place, a wall straight ahead, the gun is pulled in and the barrel stands up. What is hit has not changed, so peeking costs nothing and the reticle never lies. Numbers in `LEAD`; `tests/muzzle.test.mjs`. The other player's gun does it too, those of enemies do not, and the outer wall of the pool does not count.
