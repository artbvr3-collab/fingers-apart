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
- Known: on stairs the feet assume a flat floor.
- The figures are made by workers (`js/maker.js`), one each, as soon as the page is open, about 1.1 s; a run that starts earlier waits with “Getting ready” instead of standing still for 1.6 s. Without workers `People.make` does it in the page.
- To look at it: `node tools/strip.mjs OUT.png factory/dock fire=0 do=sprint step=48 n=11` (also `side`, `run`, `sprint+roll`).

## Skins of the hero (T-539, 2026-12-24)
Six looks to choose from in the menu and in the settings (`skin`, a number): 0 Scavenger, the first one; 1 Lightkeeper, yellow oilskin coat with hood and cape, dry bag, rolled tarpaulin,
lantern and rope; 2 Night diver, black rubber and deep teal, sealed helmet, two slim bottles, bands that throw light back, made for the dark maps; 3 Dune courier, wound scarf, poncho with
woven bands, basket with parcels; 4 Operative (T-540), the first woman: a close dark suit under a light plate carrier, flat hard pack, holster, fair hair tied high; 5 Detective (T-540), a finished model, see below. The sculpted ones are all in `js/skins.js`, the first one still in `js/models.js`; the names stand in `js/core/settings.js` in the same order. New ones go to the end, a save keeps the number; a number that is not there means the first.
- Only looks: body, height, hands and lamps come from the same parts, `models.test.mjs` checks that, the triangles (95 to 99 thousand each) and that nothing is as red as an enemy.
- In the game the player is always the look `hero`; `People.model` says what that is. Only the chosen skin is made (`People.dress`); another one is made in small steps in the menu while the old one stays on,
  and `ready` finishes it before a run. What was made once stays on the card until the page is closed.
- `back` of a skin has to hold everything that stands out from the body (coat, poncho, pack), else a pale patch of edge light lies on it in the dark. `tint` are the colours in the mirrors on the floor.
- The skirt of the coat follows the thighs (slits before and behind), the poncho follows the arms with wider shares than a sleeve; under the arm it is filled up, else its hem tears. A thin shell needs walls of
  two cells or it gets pimples. Straps need the shape they really lie on as `under`, else their edges float.
- The operative has a body of her own (`SLIM`, `LEAN`, `LIMBS`) on the same bones, so everything that lies on her is grown from those shapes, never from `COAT` or `LEGS`. Sporty and covered on purpose: carrier, flaps and pouches lie over the suit.
- The player has no light on the edges any more, with any skin (owner, 2026-12-24, T-540: `RIM` in `js/scene.js` is black, only the small share of the own colour stays, so that nobody is lost in the dark). It made everybody look like plastic. Enemies keep theirs.
- Tried and dropped (T-540): relief of cloth and metal in the shader. Free, but hardly to be seen at play distance; more triangles would not be seen either. Silhouette, contrast between parts and the missing edge light do the work.
- Known: in a sprint the coat tail of the lifted leg goes up with the thigh like a stiff flap.
- To look at one: `skin=2` for `strip.mjs`, `SKIN=2` for `look.mjs`.

## Finished models (T-540, 2026-12-24)
The owner saw the Operative and a sculpted pilot in anime style and called both “Minecraft”; the first finished model was taken into the game the same day. So: no more sculpting of people, take models by artists.
- Detective: serious anime style, dark suit, pale coat with cyan lines; “Blonde-Bob Cyber Detective” by Nilo AI, CC BY 4.0, 12.4 thousand corners, 19 thousand triangles, one picture of 2048². The credit stands in the hint of the setting and in `people/CREDITS.md`. The GLB itself is not kept here (Sketchfab wants a login).
- `tools/fit.mjs` does the work once: reads the GLB, moves every corner from the T-pose into the rest pose of `js/bones.js` (each limb stretched to the length of ours, total height 1.80 m), brings four weights down to two bones along the chain
  (so the bones between two others keep the joints round), leaves out the hands and writes `people/NAME.bin` + pictures. Only the base colour is used; the normal and roughness maps are not.
- Hands: the model has no finger bones, so ours are used (`gloves`), closed around the guns. No lamps: they would hang beside her shoulders; the flashlight still comes from that place.
- In the shader material 9 is painted: colour from the picture (`uSkin`, unit 15), the bytes of the last normal hold the place in it, cyan parts give a little light. Corners stay 32 bytes.
- Loaded when chosen (`People.fetch`), the skin before stays on until then; if the file cannot be had, the first skin is worn.
- Cost: none against the Operative (4K, same views in turns, medians 5.2/6.7 against 5.5/6.8 ms; a second round on a warm machine was noisy). The shadow uses all her triangles.
- Resolution: the cap at high detail went from 1.25 to 1.8 million pixels (`PIXELS` in `js/main.js`; 1789×1006 at 4K). In a fight of the bot at 4K, 16 s each, one run each: median 5.2 ms at 1.25, 6.0 at 1.8, 8.2 at 2.5; still views in the hall reached 9.4 at 2.5 on a warm machine, so no more than 1.8.
- Known: a few tiny dark nicks on the back of the coat, seen in bright light; wide hair hides a little more on the left while aiming; crouched, the coat puffs up over the thighs; the enemies look plain beside her. A test cannot see how red her picture is; by eye there is none.
- Licences seen on the way: models of known characters (Asuka, Rei) are somebody else's, not used.
