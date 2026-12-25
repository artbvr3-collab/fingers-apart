# The big levels: size, crates, what is carried

For levels that are walked through once by two players (T-552). So far there is one plan of this kind, **Grey Field** (`js/core/greyfield.js`, menu: Test map), 88 x 99 m, grey on purpose, for one player.
A plan switches all of this on with `pack: true`; the older maps know nothing of it: seven places on the wheel, rounds that never run out.

## The place
- The size of the light grid comes out of the plan (`cellsOf` in `js/site-trace.js`); `air` marks what lies under the open sky and is lit by sky and sun.
- Measured 2026-12-25 on the M5, inner picture 1789 x 1006: Grey Field 4.0 ms a frame, worst 4.9; Orrin Quay the same way 6.1. The light is complete 28 s after the start (Quay 19 s), the start itself does not wait for it.
- In the yard bullets of the player fly instead of being there at once (`notes/weapons.md`).

## What is carried (`js/core/pack.js`)
- **Two guns, one shield, six quick slots, twelve slots of the pack** (owner, 2026-12-25: slots for weapons, armour and quick use, not one heap).
- The wheel **is** the quick slots, the first one straight up, then clockwise every 60 degrees. The heal button and the grenade button reach only what lies there. The snap hook is a thing like the others and can be moved to the pack, but never put down.
- A quick slot belongs to a *kind* and holds its first stack; more of it takes slots of the pack and moves up by itself. A place that ran empty stays its kind's.
- Ammunition: light (Stitcher), heavy (Anvil, Ferro), shells (Il Toro). A reload takes only what is missing. Special loads fit every gun: piercing goes past the shield, shock drains it twice as fast.
- Guns that were not brought and the light and the heavy shield lie once each in the crates. A second gun or shield of a kind is taken apart: rounds, a recharger.
- Shields: 45 and 6% faster, 70, 95 and 8% slower. **Our numbers, not the owner's**: he wants equal shields for everybody, so a heavier one costs speed and the medium one, which the enemies have, is what everybody starts with. A change never brings charge with it.
- Supply: with every pair of guns there is at least a quarter more than the enemies cost if every second shot meets (tested). The bot opens no crates and runs dry.

## The inventory (`js/modes/bag.js` rules, `js/satchel.js` picture, `js/pictures.js` + `js/things.js` what lies in the slots)
- While it is open **the pad belongs to it alone**, buttons and both sticks (`Field.claim`, asked by the engine before anything else reads the pad; the flashlight in `main.js` asks too). The fight goes on: she stands still and can be hit, health and shield stay in view. A button that is still held when it is shut must be let go first.
  The first version let her walk on and handed only some of the buttons to the pack; the D-pad then also switched the flashlight (owner: it does not catch the input).
- D-pad or left stick: move. A: use, carry the gun, put on, load. Y: between quick use and the pack; with six full slots it asks which one. X: put down. B or View: close.
- Look: what is there is a pale plate like the signs over the doors, an empty place a dark recess, yellow is where the cursor is. The pictures are drawn from the models of the game by a small rasteriser on a canvas, one a frame during the countdown (3-30 ms each).
- It costs no frame time: 2.8 ms a frame open or shut (1920 x 1080, without waiting for the screen), the longest frame while opening 9.3 ms.

## Crates (`js/modes/field.js`)
Hold Reload .9 s at a crate, .3 s for what is left in it or lies on the floor; shorter than .2 s it is a reload. What does not fit stays inside. After a knockdown everything is as it was at the last save.
