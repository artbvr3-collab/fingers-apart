# The feel of ARC Raiders: look, camera, movement, buttons (T-535)

The owner's wish: a number from ARC Raiders typed into the settings feels the same here. The settings count in its units.

## Look
Their pad settings: 115 / 115, zoom multiplier 25 %, linear, dead zones 0, look boost 0, aim assist on. These are our defaults (`js/core/settings.js`).
Measured in their video (phone, 60 pictures a second), stick fully over:
- A full turn takes 75.2 pictures from the hip and 300.5 aiming: one unit is 2.5 °/s (115 → 287.5), the zoom multiplier a plain share of it. Up and down
  aiming is as fast as sideways. No ramp. Within about 1 %.
- The field of view counts the height of the picture: the setting 80 measures 80.0° ±0.3 (six stretches, camera motion solved from the picture). A sprint and
  a slide leave it alone, here too. Aiming a pistol halves it, 40.2° ±0.4, gently at both ends in 0.37 s ±0.02; out in 0.45 to 0.5 s
  (here 0.38 both ways).
Not here: look boost (theirs is 0) and aim assist, so near an enemy it does not slow down as it does there. The curves “exponential” and “sinusoidal” are not copied.
Open: the cone from the hip (`HIP`) was once measured in footage, and nobody wrote down which field of view was assumed. If it was 80 across, the true cone is wider.

## Camera, figure, speeds: the second recording
56 s on nearly flat ground (−2 to +5°), measured 2026-12-24 by solving the way of the camera (points followed through the pictures, the compass for the turn).
That gives everything in one unknown unit. Metres here take the figure as 1.80 m to the top of the cap, as ours is: ±4 % on every length and speed. A
20-foot container beside the road gives 5 % less, a road sign (if 90 cm) 15 % less. The 3.65 and 6.32 m/s of a community test would need a person of 2.1 m.
- Camera: turns around a point 1.60 m ±.05 above the ground, 1.19 m ±.05 behind it and .34 m ±.04 to the side; the same standing, jogging and sprinting, no
  bob, no lag. Aiming moves it .27 m straight ahead (±.05), in the time of the zoom. Crouched the point is at 1.29 m, sliding .83, rolling out of a jog .97;
  in the dive out of a sprint it first rises, falls to 1.35 and catches up from behind.
- Speeds: jog 2.85 ±.15 m/s, backwards and sideways just as fast; sprint 5.3 ±.2 (one stretch up to 6.1), 1.87 times the jog, reached in .4 to .8 s. A stop from
  a jog takes under .1 s. Crouched about 1.6, seen for .2 s only: weak. Aimed walking was not in the video: 2.1 keeps the old share of the jog.
- Slide: starts at 5.8 m/s, ends at 2.7 after 1.1 s, 4.2 to 4.8 m.
- Roll: jog 2.9 m in about 1 s with getting up, sprint 3.6 to 4.2 m in .7 to .85 s. Standing: not seen.
- Kept apart on purpose: the crouched camera turns at 1.145 m and not 1.29, because low cover is 1.2 m and a crouch has to hide behind it. Copying it means
  low cover of about 1.35 m, and the crouched body and hit shapes with it. The rolling one stays at 1.275 m without the rise of the dive: calm, and nothing between
  it and the crates.
`FEEL`, `cameraOf` (`js/core/player.js`) and `CAMERA` (`js/core/rooms.js`) hold the numbers, for the open modes too.

## Roll
There a quick double press of crouch. Here too (`js/core/player.js`): the first press answers at once, a second one within 0.3 s rolls. Modes see `roll`
instead of the second `slide`. A button of its own can still be given. Metres and seconds: standing 2.6 / .70, jog 2.9 / .70 and then getting up, sprint 4.2 / .80;
sideways .9 and backwards .8 of that. No hits from .04 to .34 s, then a pause of .35 s, as there is no stamina here. Jog and sprint are measured, the rest is an estimate.

## Vaults and climbs (2026-12-25, by the owner's friend, one27studio)
All on the jump button: over crates and low rails in a sprint, up onto them otherwise, a pull-up at tall things, and an edge can be caught in mid-air (crouch or the stick back lets go); anything else is the plain jump.
What can be climbed: `js/core/vault.js`; the recorded clips: `js/core/climbs.js` (`tools/climbs.mjs`); to look at: `/people/climbs.html`.
- Where a rail stands at the edge of a floor above her there is nothing to hold on to (owner: the pull-up over it looked broken; `railFloor`); a rail on her own floor is still vaulted.
- In a pull-up she first pushes herself up on her arms while the legs hang, only then the knees come forward over the edge, one after the other: below that height a knee has no room and went out sideways (owner; `press` in `vault.js`, `LIFTS` in `figure.js`).
- The guns go to their places on the body meanwhile, and the right hand fetches them again.

How long they take there:
Out of three videos, 24 December 2026: youtube.com/watch?v=RsqMCCIrpVk (two halves side by side, the right one without the skill Nimble Climber: it is the later one both times), 7bmc21sO_gY, uJNZHCbq6zY. From the first movement until she stands or runs on; ±.1 s, heights by eye.
- A barrier about 1 m high: .8 s, twice. A ledge about head high: 1.1 to 1.2 s. One about 2.7 m high: 1.6 to 1.8 s; with the skill about a sixth less. Caught out of the air, from the hands on it until she stands: about 1.5 s.
- Here (`FEEL.vaultLeast`, `climbTime`, `climbMore`, `climbCaught`): over a crate .83 s, up onto 1.2 m 1.07, 2.4 m 1.73, a stack caught in the air about 1.4, by what is left to climb. Getting up onto 1.2 m was in none of the videos: it follows from the line through the others.

## Buttons (the owner's, the defaults there and here: `defaults` in `js/core/bindings.js`)
A jump, B crouch and slide, X reload, Y swap (held: gun away), LB heal and wheel, RB baton, L3 sprint, R3 shoulder; D-pad up grenade, right flashlight, left special rounds; View backpack (the last two only on big levels). Roll: a quick double press of crouch.
The owner's pad (their words): left paddle = shoulder, right paddle = crouch/slide, extra left bumper = swap, extra right bumper = reload; the browser sees only the buttons these mirror.
