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
- Shoulder: D-pad right (15) instead of R3 (11). Flashlight, new action: D-pad left (14), as right is taken (ARC Raiders has it on right).
- Saved layouts keep the old button: move the shoulder once where it is still on R3 and 15 is free.
- Roll is on RB (5) already. The owner's words can mean “take it off RB” or “put it on RB”: ask, until then leave it.
- Flashlight off: `torch` null in `scene.js`, the renderer copes with that. A click sound, the glass on the strap goes dark, kept through a restart.

## Look as in ARC Raiders
Its pad settings (arcraiders.wiki): horizontal 10–400 (80), vertical 10–400 (60), zoom multiplier 1–200 % (25), curve exponential, linear or
sinusoidal, inner dead zone 0–90 (5), look boost 55 / 15 with ramp-up 1.6, zoomed boost 55 / 39 with ramp-up 1.2, FOV 60–80 (70).
Nobody publishes degrees per second, the boost formula, the FOV while aiming or the place of the camera; mouse converters do not help.
- Needed from the owner: a photo of the settings and one video: stick fully right for three turns, the same while aiming, up and down, standing by a wall.
  From it: rate, boost and ramp, both FOVs, distance and side of the camera.
- Then: settings with the names and numbers of ARC Raiders. The game has no boost yet (`js/core/stick.js`); camera in `CAMERA` (`rooms.js`).
