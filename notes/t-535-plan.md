# T-535: aim up and down, gait, flashlight button, ARC Raiders look (plan)

Prepared 2026-12-24, no game code changed yet. Starts only after the chats on sounds (T-533) and enemies under fire are done:
they edit the same tree. Delete this file when the task ships; what stays true goes to `notes/people.md` and `SOUL.md`.

## Aim up and down (`js/figure.js`)
Found: only the direction of the gun takes the pitch. Trunk and shoulders ignore it, the grip hardly moves, the head takes 55 %.
At +45° the gun stands upright beside the helmet and the elbow sticks out; at −45° the trunk stays straight.
- Share the pitch: spine and chest about a third, shoulders carry the grip round the shoulder joint, the head follows, the gun gets the rest.
- Soft stops before the ends of the look (−58…+62°), no hard clamp; smooth the trunk, never the gun: shots and reticle answer at once.
- Check at −58, −30, 0, 30, 62°, both guns, both shoulders, crouched, moving, reloading, with a grenade; both hands stay on the gun
  (`tests/recoil.test.mjs`). The flashlight hangs on the chest: it must not dip with it. Enemies share the pose.

## Gait
Measured on 743ea76 with `figure()` alone: the planted foot slides 2.5 m/s in a jog, 2.3 aiming, 3.1 in a sprint. The start of a sprint
throws a foot 39 cm in one step of 1/240 s: the phase is `stride * (running ? 1.75 : 2.15)`, so the whole way walked is rescaled.
- The phase is added up from frame to frame (in `pose`), its rate blends; step length depends on speed.
- A planted foot stands still on the floor; a sprint gets a flight phase, more knee, arms and lean. Sideways and backwards too.
- Speeds: jog 4.5 → about 3.9, sprint 7 → about 7.5 m/s (one community test of ARC Raiders: 3.65 and 6.32). Look at `slideFrom`, the
  length of a slide, the low openings and the tests afterwards.
- Reference curves: Quaternius, Universal Animation Library, Standard, CC0, free, 15 MB zip on itch.io (45 clips, names not listed
  there). The owner allowed an open rig. Only the curves of walk, jog and sprint go into the game, baked into a small module: no loader.

## Buttons (`js/core/bindings.js`, `js/store.js`)
As the owner has them in ARC Raiders (their words, 2026-12-24: “the flashlight is on the right one”, read as the right stick, since the
shoulder is on the right arrow; the defaults there are the other way round):
- Shoulder: D-pad right (15) instead of R3 (11). Flashlight, new action: R3 (11).
- Roll: off RB (5), RB stays free. It becomes a double press of crouch, see below; a button of its own can still be given in the settings.
- Saved layouts keep the old buttons: change them once, only where shoulder is still on 11 and roll on 5, and only onto free buttons.
- Flashlight off: `torch` null in `scene.js`, the renderer copes with that. A click sound, the glass on the strap goes dark, kept through a restart.

## Roll as in ARC Raiders (`js/core/player.js`)
Known (arcraiders.wiki, allthings.how, other guides): on a pad it is a quick double press of crouch (B), not of jump, as the owner half remembered;
direction from the left stick; the speed comes from the speed before it, a roll out of a sprint is faster and longer; forwards goes farthest,
backwards least; it costs stamina. Disputed: invulnerable for 0.3 s or not at all. Nobody gives metres or seconds: take them from the owner's video.
Now: 0.62 s, 9.6 → 4.2 m/s from any start, the same in every direction, no hits from 0.04 to 0.44 s.
- The first press crouches (or slides out of a sprint) at once, as now; a second one within about 0.3 s rolls. After that it stands up as before.
  So standing up again straight after crouching is no longer possible within these 0.3 s; the test of a quick second press changes.
- Length and speed by the speed at the start and by direction; the body turns over in the direction of the roll; crouch held at the end stays down.
- There is no stamina here: a short pause between two rolls instead, or rolling beats running.
- Commands (`track`, `judge.js`, `hud.js`): “Roll” must show “B twice”, and its first press must not count as the wrong button. `bot.mjs` presses
  the button of `roll`, it has none now.

## Look as in ARC Raiders
Its pad settings (arcraiders.wiki): horizontal 10–400 (80), vertical 10–400 (60), zoom multiplier 1–200 % (25), curve exponential, linear or
sinusoidal, inner dead zones 0–90 (5, 15), look boost 55 / 15 with ramp-up 1.6, zoomed boost 55 / 39 with ramp-up 1.2, FOV 60–80 (70).
The owner's (photo, 2026-12-24): 115 / 115, zoom 25 %, scoped 50 %, linear, both dead zones 0, boost 0 / 0, aim assist on. FOV not in the photo.

Measured in the owner's video (phone, 60 pictures a second), stick fully over:
- A full turn takes 75.2 pictures from the hip and 300.5 aiming: 287 and 71.8 °/s. So one unit is 2.5 °/s (115 → 287.5) and the zoom multiplier
  is a plain share of it (25 % → 71.9). Up and down aiming moves the picture as fast as sideways: the same 2.5. Within about 1 %.
- No ramp: full speed two or three pictures after the thumb moves.
- FOV by the motion of far things: from the hip about 112° across, which is 80° up and down, so the slider counts the height and stands at 80;
  aiming about 71° across, 44° up and down (±2°), with a pistol. The way there takes about 0.3 s.
- Here now 80° across is only 50° up and down, and the zoom takes 30 % off instead of about half.
- Camera, as shares of the picture, middle of the head from the reticle, width of the head: hip 9 % left, 5 % up, 4.6 % wide; aiming 22 % left,
  15 % up, 12.4 % wide. With a head of 0.24 m: 1.75 m behind and 0.47 m aside, aiming 1.35 and 0.42 (±15 %). Match the shares in our own picture.
To do:
- Settings in the units of ARC Raiders (sensitivity, zoom multiplier, FOV 60–80 by height); the owner's numbers become the defaults, saved ones
  change over once. No look boost: the owner has it at 0. No aim assist here, so near an enemy it will not feel the same.
- Frame times afterwards: more than twice the width comes into view. The cone of the hip (`HIP`) was measured in footage: check which FOV was assumed.
- Still wanted: a clip of rolls (standing, walking, sprinting, to the side, back) and of a jog and a sprint. In the first video there are none.
