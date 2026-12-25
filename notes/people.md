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
- Going into a slide or a roll gathers speed first and coming out brakes (`SOFT`, `turned` in `js/figure.js`, 2026-12-24): the peak of the acceleration of head and hips is about half of what it was. Only the picture: distance, time and the dodge of a roll are the same.
- Stairs and the step to the side: below, T-548.
- The figures are made by workers (`js/maker.js`), one each, as soon as the page is open, about 1.1 s; a run that starts earlier waits with “Getting ready” instead of standing still for 1.6 s. Without workers `People.make` does it in the page.
- To look at it: `node tools/strip.mjs OUT.png factory/dock fire=0 do=sprint step=48 n=11` (also `side`, `run`, `sprint+roll`).

## Characters of the player (T-539, T-540, 2026-12-25)
Four, chosen in the menu and in the settings (`skin`, a number): 0 Scavenger, the first one, sculpted in `js/models.js`; 1 Detective, 2 Astronaut, 3 Andromeda, finished models, see below. The list is in `js/skins.js`, the names in
`js/core/settings.js` in the same order. Lightkeeper, Night diver, Dune courier and Operative were taken out at the owner's wish on 2026-12-24 (they are in the history before that day); `recast` turns the number of an older save into the new one.
- Only looks: body, height and hands come from the same parts, `models.test.mjs` checks that and that nothing is as red as an enemy.
- In the game the player is always the look `hero`; `People.model` says what that is. Only the chosen one is made (`People.dress`), the old one stays on until the new one is there.
- `back` has to hold everything that stands out from the body (pack), else a pale patch of edge light lies on it in the dark. `tint` are the colours in the mirrors on the floor.
- The player has no light of their own: none on the edges (owner, 2026-12-24, T-540: it made everybody look like plastic) and, since 2026-12-25, no constant share of the own colour either, and the stripes of the Scavenger no longer shine: in a dark room the figure glowed and broke the picture (owner). They are lit like an enemy with the highlight off, only by real light, and may nearly vanish in the dark. The other player the same, except a rival with the highlight on. Only the cyan lines of the Detective and the lamp on the strap give light. Dark places without the flashlight: `TORCH=0 MARKS=0 node tools/look.mjs DIR cistern/forestN,aisle`.
- Tried and dropped (T-540): relief of cloth and metal in the shader. Free, but hardly to be seen at play distance; more triangles would not be seen either.
- To look at one of them: `skin=N` for `strip.mjs`, `SKIN=N` for `look.mjs`, `?skin=astronaut` for `gaits.html`.

## Finished models (T-540, 2026-12-24)
The owner saw the Operative and a sculpted pilot in anime style and called both “Minecraft”; the first finished model was taken into the game the same day. So: no more sculpting of people, take models by artists.
- Detective: serious anime style, dark suit, pale coat with cyan lines; “Blonde-Bob Cyber Detective” by Nilo AI, CC BY 4.0, 12.4 thousand corners, 19 thousand triangles, one picture of 2048². The credit stands in the hint of the setting and in `people/CREDITS.md`. The GLB itself is not kept here (Sketchfab wants a login).
- `tools/fit.mjs` does the work once: reads the GLB, moves every corner from the T-pose into the rest pose of `js/bones.js` (each limb stretched to the length of ours, total height 1.80 m), brings four weights down to two bones along the chain
  (so the bones between two others keep the joints round), leaves out the hands and writes `people/NAME.bin` + pictures. Of the pictures only the base colour is used; how a place shines can come along in the corners (`_SHINE`, below).
- Hands: the model has no finger bones, so ours are used (`gloves`), closed around the guns. No lamps: they would hang beside her shoulders; the flashlight still comes from that place.
- In the shader material 9 is painted: colour from the picture (`uSkin`, unit 15), the bytes of the last normal hold the place in it, cyan parts give a little light. Corners stay 32 bytes.
- Loaded when chosen (`People.fetch`), the skin before stays on until then; if the file cannot be had, the first skin is worn.
- Cost: none against the Operative (4K, same views in turns, medians 5.2/6.7 against 5.5/6.8 ms; a second round on a warm machine was noisy). The shadow uses all her triangles.
- Resolution: the cap at high detail went from 1.25 to 1.8 million pixels (`PIXELS` in `js/main.js`; 1789×1006 at 4K). In a fight of the bot at 4K, 16 s each, one run each: median 5.2 ms at 1.25, 6.0 at 1.8, 8.2 at 2.5; still views in the hall reached 9.4 at 2.5 on a warm machine, so no more than 1.8.
- Known: a few tiny dark nicks on the back of the coat, seen in bright light; wide hair hides a little more on the left while aiming; the enemies look plain beside her. A test cannot see how red her picture is; by eye there is none.
- Licences seen on the way: models of known characters (Asuka, Rei) are somebody else's, not used.

## Astronaut and Andromeda (T-540, 2026-12-25)
The owner wanted more to choose from. Their taste, after several rounds of candidates: no faces and no anime, helmets instead; nothing red; no long coats, a cape at most to the belt. Both downloaded by the owner from Sketchfab, both CC BY 4.0, credits in `people/CREDITS.md` and in the hint of the setting; the GLB files are not kept here.
- Astronaut: “Dark Astronaut” by Charles Cloutier, but with another helmet (“Sci fi Dome Helm” by infectedfury, the owner's choice: smooth dome, dark mirror) and amber instead of red stripes. 16.7 thousand corners, 25 thousand triangles, three pictures.
- Andromeda: “T-34 Andromeda Robot” by Joe-Louis, 31 loose parts without a skeleton, a short cape over the right shoulder. 35 thousand corners and triangles, one picture.
- `tools/dress.mjs` does before `fit.mjs` what these two need: takes pieces off (a piece is what hangs together), puts the helmet on the joint of the head, paints red amber and what gave light plain, gives every part of the robot to one bone, paints its relief and shade into the colours. Again: `node tools/dress.mjs astronaut A.glb SUIT.glb HELMET.glb && node tools/fit.mjs A.glb people/astronaut`.
- Shine: `dress.mjs` reads gloss and metal of a picture at every corner; `fit.mjs` keeps them in the byte of the edge and in the red of the corner colour, material 9 reads them. The Detective has none and looks as before. From a gloss of .85 up it is a mirror (the visor).
- The cape (`js/cape.js`, `cape` in `js/skins.js`): the collar goes with the chest, three pieces hang from the shoulders as pendulums on the bones a long coat has, over the arm, before the chest, behind the back. Speed blows them back, the arm lifts the one over it, before and behind never swing into the body. `gait.test.mjs` checks that it does not tear, flies in a run and comes to rest.
- `sling`: the guns on the back hang further out, behind the bottle and over the cape.
- Cost: none that can be measured (4K, two views of the institute, three rounds in turns: Detective 5.4 to 6.7 ms, the new ones 5.5 to 6.6; the later rounds are slower for everybody, a warm machine).
- Known: while aiming the cape hides a little more at the lower left than the others; a corner of the shoulder plate looks through its front when the arm is raised, not seen from behind.

## Manners of moving (T-542, 2026-12-24)
The owner: her legs kick about; wants a light, feminine trot, from ready-made movement if there is any. Until then everybody, enemies too, had the one gait of `js/figure.js`.
- `js/moves.js`: a manner is hips, shoulders and free arms out of a recording, laid over our gait; with it the feet go lower (ankle at most .29 to .34 m up in a jog, .39 without) and closer to one line.
  Speeds, the lock of a planted foot and the aim of the gun stay ours. Only forwards; backwards and crouched nothing changes, sideways see T-548. With a gun in the hands less than half of the shoulders shows.
- `tools/moves.mjs` makes `js/strides.js` from BVH files or clips of a GLB: straight strides found by the feet standing still, left laid over right, the mean kept as six waves.
- The owner chose the light trot ("1 easy trot"), 2026-12-24: it is the Detective's own (`manner` in `js/skins.js`), the other three are gone (commit f838a3e has them). The Scavenger got the men's gait later, see below, the enemies have one of their own since T-548.
- To look at: http://127.0.0.1:8819/people/gaits.html shows a character standing, walking, jogging, sprinting and crouched (`?view=side&skin=hero&gun=ready&slow=1`; also `skin=enemy`, `gun=easy`, `way=right|left|back`, `ground=up|down` for a long stair).
- Sources: 100STYLE (CC BY 4.0, one actor, running at 1.2 to 1.6 m/s in a small room, so the arms are swung a little wider here); no style is called feminine there.
  Quaternius 1 and 2 (CC0) were looked at: the jog is a cartoon with wide leaps, more kicking than ours, not used; good for strikes. Bandai Namco has a feminine style, but not for commercial use. Mixamo needs the owner's Adobe login.
- 100STYLE is 1.5 GB: single files can be read out of the ZIP on Zenodo with range requests.
- The coat: `bind` in `tools/fit.mjs` gives every corner to one leg, so the back tore between them. `tools/coat.mjs people/NAME`, run once after fit.mjs, gives what hangs below the belt to three bones of its own (`BONE.coat`); `skirts` in `js/figure.js` lets them hang, trail and be pushed by the legs. Below the belt a corner goes over from the pelvis to those bones within .38 m (a third bone with a share, bytes 26 and 27 of a corner, only in files).
  The owner saw “two separate models” in a sprint, twice: the coat bent right at the belt and the pockets swung by 7 cm; shoulders and hips turned against each other; the hem was half as wide again as the belt, a bell; the back was painted much darker (130) than the coat below (195).
  So: the bend lies lower (pockets about 1 cm), the trunk turns less in a sprint (`calm` in `figure()`), `tools/coat.mjs` makes the hem slimmer and paints the back as light as the rest (needs ffmpeg; only once, on files fresh from fit.mjs, those are in commit f96c6a4).
  The shins push the back and the sides. A test looks for torn edges, swinging pockets and legs through the cloth, over the real mesh: the capsules of `rough` are thinner than the legs and show nothing.

## The pistol in one hand (2026-12-24)
The owner: as in ARC Raiders, one hand when there has been no shooting for a while.
- After 2.5 s without aiming, firing, reloading, changing guns, healing or throwing (.5 s in a sprint: `quiet`, `quietRun` in `FEEL`) the pistol hangs in the hand of the shoulder the camera is on, the other arm swings free. Both characters; the Stitcher stays in both hands.
- Only a picture: the first shot is as quick and goes to the same place as ever. Fired out of the hanging hand, the gun is up with the same frame (`shot` in `js/scene.js`); aiming brings it up in about .2 s.
- In the drills it stays up while the reticle is on a target; not in the buildings, where that would tell of somebody unseen.

- In a walk it hangs close to the body, the barrel down beside the leg (`near` in `LADEN`; owner, 2026-12-25: running it is right far away, walking it has to be closer). It goes over between 1.6 and 2.6 m/s; crouched too it hangs close now (`low`; the owner, the same day: “crouched the pistol is too far to the side”), .39 m from the middle at its muzzle, clear of knee and floor.

## The men's gait (2026-12-25)
The owner wanted one of their own for the men: the Scavenger and Andromeda (`STRIDE` in `js/moves.js`); the women keep the trot, the enemies their `MARCH`.
- Running out of “Proud” of 100STYLE: upright, quiet hips, feet wider and turned out, longer steps. Walking out of a recording of its own, “SwingShoulders” walked, .42 of its shoulders: the first manner with a separate walk (`walk`), the two go over into each other with the speed.
- `free`: the free arm swings like the manner's own recording; everybody else's like the trot.

## Stairs, enemies, the step to the side, the heavy Anvil (T-548, 2026-12-25)
The owner has seen all of it and likes it (2026-12-25).
Only the picture: hit shapes, aim and what enemies hear are the same, speeds too but for a sprint on stairs.
- Stairs: the body goes along the ramp as before, the feet stand on the steps (`stairAt`, `stepMid` in `js/core/world.js`, `footing` and `STAIRS` in `js/figure.js`). Shorter and quicker steps, the trunk leans in upwards.
  The gait begins to change .12 s before the stair or its end (`AHEAD`): without it a foot in the air had to change its landing late and jumped. A foot keeps to the step it has chosen, in the last 15 % of its way almost always.
  Measured over 30 starts each: a planted foot sinks at most about 3 cm into a step (8 in a sprint where the stair begins or ends), no foot faster than 14 m/s. A swinging one may cut an edge by up to 13 cm for a moment.
- The owner on the first version: walking on stairs so so, running up them disgusting; sprint slower there, so that the feet meet the steps. At 5.3 m/s a foot flew over five steps, and never the same way twice.
  So a sprint on stairs is 3.5 m/s, up and down (`stairs`, `stairsIn`, `stairsAhead` in `FEEL`; 1.45 s for a whole stair instead of about 1); a jog, aiming, crouching and the enemies are as fast as before. Crouch in a sprint still slides there.
  And the cadence is locked to the steps (`treads` in `js/figure.js`): every foot goes over a whole number of them, two in a walk and a jog, three in a sprint. The trunk leans less in a sprint on stairs.
- Enemies: `MARCH` in `js/moves.js`, broad shoulders at work, feet wider; out of “SwingShoulders” of 100STYLE. The same for every look, so it says nothing about how one fights. `sway` keeps hips and shoulders where hits count.
- The step to the side: the trunk leans into the way, the hips go over the leg that carries (`ASIDE`). By eye: there is no recording of it here. 100STYLE has some (`Neutral_SR`, `Neutral_SW`, about 1.1 and 1.9 MB packed), to be fetched if the owner wants more.
- The Anvil on the way (the owner: as in ARC Raiders, one feels its weight, low, a little to the side and back): `LADEN`, `laden`, `lag`. The arm is nearly straight and lags behind the body like a weight on a spring; it fades out while the gun goes from hand to hand. Raising it takes a little longer than before, a shot does not wait for it.
- The coat: crouched it folds up near the floor and no longer stands out as a bell; on the way down a stair the back of it is lifted by the leg behind, at most .85 (`HIGH`).
- Enemies fired with hanging arms for 4 s after every hit, about a third of all their shots, since the gun can go on the back (T-543): `Foe` had a field `bare` of its own, seconds, and `figure()` read it as “the gun is on the back”. It is `exposed` now. `figure()` draws the player, the other player and enemies alike: a new field of `Foe` must not have a name that it reads (`P.…` in `js/figure.js`).
- Some enemies were invisible and fired (2026-12-25 build and before, since T-529): the sheet of bones had room for 16 people, `take` cut the list there, and a run has up to 25 enemies alive at once, plus the player and the dying. The sheet grows now (`room` in `js/people.js`), nobody is cut. The same for the capsules in the mirrors on the floor (`LIMBS`, 256 → 1024, 17 a person). No cost seen: 1080p on the Institute, 60 frames a second before and after. Test: “nobody is left out …” in `tests/light.test.mjs`.

## Falling (2026-12-25)
The owner's wish: a fall by physics, “a step or two the way they are going, then down”. Before, whoever was shot down went on their knees and sank through the floor.
- `js/fall.js`, only a picture: the game still takes an enemy out after 0.7 s and the player still lies 1.5 s; nobody is held up or shielded by a body. It holds for the enemies, the player and the other player.
- 24 balls joined by lengths, in steps of 1/240 s, against the floors, boxes and stairs of the place. For about 0.7 s `figure()` walks a ghost of the person on and springs pull the balls after it, weaker and weaker from the head downwards; the gun leaves the hand after about half of that; then only weight, floor and walls are left.
- Whoever stood still staggers away from the shot. A head shot leaves about one step, somebody crouched just slumps, a frag throws (`throws` in `LIES`, `scene.js`). In the air, in a roll, on the way up something there are no steps.
- The joints of a loose body (2026-12-25, after the video “Improving ragdolls forever” by Lincoln Margison, youtube yY6vck8SuCY; the owner's choice, the living are left alone): a joint brakes in the last 10 cm before its limit instead of stopping dead; a weak pull leads back to the relaxed posture NASA measured (`RELAXED`), far too weak to lift a limb; an upper arm does not go up over the head; a frag throws arms and legs on top of the body, the arms with it, the legs against it, every limb by another amount. All in `JOINT`.
- Two faults of the first version went with it: an elbow somebody fell on used to jump round within one picture (20 to 30 cm, about one fall in twelve), now it goes round (`turn`), and floor and lengths cannot make a part faster than the body already was.
- Bodies lie 20 s, at most six at once, then fade; when the player gets up again all are gone, because the area begins anew. They carry no highlight, so the living and the dead are never mixed up.
- Numbers: `FALL`, `JOINT`, `SPRING` and `LINKS`. Cost: the simulation alone takes about 0.13 to 0.14 ms a frame, 0.01 of it for the joints, for a body that still moves (in Node, an estimate; frames in the game were not measured), nothing for one at rest, besides drawing it.
- To look at: `node tools/strip.mjs OUT.png factory/hall kill=1 fire=0 near=5 go=2.8,0 step=100 n=17` (`head=1`, `low=1`, `frag=0.8` a frag did it, `die=1` for the player); open floor: `quay/hall`. Tests: `tests/fall.test.mjs`, which lets one fall at every hiding place of every site.

## Out of what they climb (2026-12-25)
Nothing of a person is drawn inside the crate, stack, floor or rail of a vault or a climb. Two steps, for every move and skin, no numbers per move:
- `js/clear.js`, used by `figure()`: `boxesOf` keeps the real boxes of the place from the first moment of a move until the pose has forgotten it; trunk, gun, hands and feet are moved out of them the shortest way (`freed`), quickly
  but never faster than `HASTY`. The coat trails higher where it would hang in one. Knees keep their own rule (`kneeling`): a knee that may turn all the way round its limb looks broken.
- The shader (`pressed` in `js/glsl-people.js`, the same in `clear.js` for the tests) moves every corner that is still inside to the nearest side. What was deeper stays nearer to the box, else both sides of a cloth flicker on one plane.
- `tests/clear.test.mjs` films 19 moves with four skins and both shoulders: no corner is inside. The pose alone is up to 10 cm in, the coat of the Detective 17 cm as she lands behind a crate; there a big triangle still cuts its edge by up to 5 cm for about .05 s.
- Only while climbing and vaulting: a gun held at a wall is another matter.
- The source of most of it was the clip of the pull-up: recorded at an edge with nothing under it, its hips stay .2 m from the edge and its knees go .29 m through a wall. `tools/mantle.mjs` makes it again for a wall
  (after `tools/climbs.mjs`): the hips go .5 m back while the arms press, a foot walks up the wall and steps on top, then the hips come over. Turning knees outwards and clamping feet were removed for it. Over a tall rail `BACK` in vault.js does the same.
  A new clip: look at it alone against its edge first, before anything is corrected in `figure()`.
- The vault is recorded, too: a person who runs, puts one hand on something .56 m high and runs on (`tools/vaults.mjs`, `vaulted()` in vault.js; source and terms in CREDITS.md). The hips fly one parabolic arc (`FLIGHT`, `PEAK`) with a clearance floor over the thing (`least`), and the clip plays evenly (`WHEN`) so forward speed and vertical lift flow without stalling or jerking. The poses made by hand before it (`OUTER`, `INNER`) play only for a move without a place.
- Vault and climb durations match ARC Raiders (`notes/arc-raiders.md`; re-aligned 2026-12-25 after faster timings felt too jumpy): vault and low rail .84 s, up onto 1.2 m 1.07 s, pull-up 2.4 m 1.74 s, catch in the air 2.9 m 1.72 s (~1.4 s on 2.4 m), high rail 1.57 s. In `played()`, hip height and forward travel stay driven to the landing spot cleanly (`lands` / `inW`) so climbs finish smoothly into standing or running without sliding back or pausing.
- Only while she vaults or climbs, and .28 s after it, the long coat is cloth (`js/cloth.js`): 13 x 4 points under the belt with threads between them, pushed outwards by the legs, lying on what she climbs; .5 ms a picture. The shader hangs the corners on them
  (`hung`), `drape` says how much. Walking, running and crouching nothing of it runs: there `skirts` hangs the coat, to the last digit as before (the user's wish: do not touch walk and run). The world mirrors the body's axes: a frame made there has to be mirrored, else the cloth is inside out.
