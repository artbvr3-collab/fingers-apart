# People

People (2026-12-23; owner: not photorealistic, but good looking in this setting; guns simple and clean): sculpted in code from distance functions (`js/sculpt.js`), looks and the two guns in `js/models.js`, 27 bones in `js/bones.js`, poses in `js/figure.js`, drawing in `js/people.js` + `js/glsl-people.js` (bones on the card; the light is the one of the place). Made in small steps in the menu, about 1.6 s in all; `Scene.ready` finishes them before a run, so nothing is built during one. The hero has a lamp on each shoulder strap, the lit one is where the flashlight comes from. Enemies have three looks (`LOOKS`) dealt in turns: a look never says anything about behaviour or weapon. Their faint red (`FOES.ember`), outline and visor are constant and make them readable: `light.test.mjs` checks every look at every hiding place. The setting “Enemy highlight” takes all of it off, the stripes and the mirrors on the floor included (`visor: -1`); `MARKS=0 node tools/look.mjs …` shows it. Hit shapes were not touched; `models.test.mjs` checks that head and trunk are drawn where they count. The outline takes its normal from the whole figure (`WHOLE`), else every plate glows like wire. A stiff plate over a joint gets no `under`, else its cut edge shows when the joint bends. Cost against the old capsules, same views in turns: about +0.3 ms a frame; most of it is corners of the hero, so mind the triangle limits in the test. Uncapped measuring warms the machine: compare old and new in turns, never one after the other. The cover is a composed view of the factory; a plain screenshot would show the menu instead.

## Proportions (T-535, 2026-12-24)
After the figure in the owner's recording of ARC Raiders; only sizes and posture, the design is ours. Total height stays 1.80 m, so cover, doors and hit shapes stay.
Seen from the same camera, theirs → ours before → ours now: cap .19 m wide → hard hat .27 → knitted cap .18; pack with what hangs from it about .67 m tall → .42 → .67,
.32 wide → .25 → .31; legs about half the height → .52, kept; shoulders were wide enough, kept. The pack and the legs are read off single pictures, ±15 %. In a sprint the trunk leans further than before.
The masks of the enemies are drawn together to nine tenths towards the neck (`SLIM` in `js/models.js`); the hit shape of the head (.15 m) was not touched and is
now 2 to 3 cm larger than what is seen on each side.

## Poses (T-535, 2026-12-24)
- Aiming up and down: the gun points exactly along the look, at once; the back bends or opens, arms and head follow, with soft stops towards the ends. Enemies
  bend their trunk only 30 % of that, so that it stays where hits count. The lamp on the strap does not dip with the chest.
- Gait: a planted foot is locked to its place on the floor, the hips turn towards a sideways walk, feet step when turning on the spot. The phase runs on
  frame time with a rate of its own; never derive it from the whole way walked (`stride`), a change of the factor then throws the legs.
  Slide of a planted foot under 0.2 m/s (was 2.5), 2.9 steps a second in a jog, 3.0 in a sprint (at 2.85 and 5.3 m/s); `tests/gait.test.mjs`. The first version took long steps with
  the feet far apart, and the owner disliked it: now they land close under the body, with step width, landing and knees after four clips of the CMU motion capture
  library (free for any use; only numbers were taken). Strafing is by eye.
- Known: going into a slide or a roll is still abrupt; on stairs the feet assume a flat floor.
- To look at it: `node tools/strip.mjs OUT.png factory/dock fire=0 do=sprint step=48 n=11` (also `side`, `run`, `sprint+roll`).
