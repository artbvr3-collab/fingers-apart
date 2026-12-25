# Clearing a building: rules and numbers

Mode id `rooms`; the place says which one: a site (`js/modes/site.js`) or, with `?old`, one of the older buildings (`js/modes/rooms.js`). What both share is in `js/modes/fight.js`.

## A run in a site
- Areas in any order. An area is clear when its enemies are down (a quiet one, 1 or 2 a run, when most hiding places were seen), its shutters then open; strips over openings are red or green, the arrow at the top leads. After all of them a last crew comes in through the exit.
- Building, machines, lamps and signs never change; enemies, things, the quiet areas, four shut shutters and some loose crates do.
- A knockdown restarts only the area of the shooter and the one of the fall, from the nearest checkpoint out of sight.
- A bot needs 3 to 13 minutes.

## Owner's rules
- Enemies shoot without any warning signal, no one-shot deaths, the challenge is turning and pressing buttons.
- Health never comes back by itself, only through items (`js/core/heal.js`: bandage, medkit, stim, shield recharger; a tap on LB takes the last one, holding it opens the wheel for the right stick). A knockdown gives back full health and shield and the stock.
- Everybody, player and enemies, has 100 health, a medium shield (70 charge, 42.5 % off what it covers), the same guns and one damage rule (`js/core/combat.js`; numbers of ARC Raiders level I; hits to go down with the Stitcher 20 body / 12 head, the Anvil 4 / 2, tested). Guns: `weapons.md`.
- On these maps damage and health never depend on the difficulty (the big levels may turn the damage of enemies: `levels.md`), nor on the distance (only the pellets of Il Toro lose up to half): tune only `foeTune` (reaction, accuracy, rest, bursts, numbers) and `TOKENS`. Only the player changes the difficulty: `enemies.md`.
- An Anvil head hit downs somebody without a shield at once; so enemies aim at the head only when nothing else is visible.

## Sizes and camera
- Rooms and doors (`SIZE` in `js/core/rooms.js`) come from gameplay frames of ARC Raiders' Stella Montis, within about 20-25 %. Low cover is 1.2 m: over 1.0 m the crouched camera could shoot while the body was fully hidden. Low openings (`SIZE.under`, 1.45 m) need a crouch or a slide.
- The indoor camera (`CAMERA`) is measured, see `arc-raiders.md`; the owner approved it.
- Single jumps of the camera had two causes: a ceiling touched only with the shoulder (`TOUCH`), and a look ahead in `follow()` that knew walking but not turning (`AHEAD`, `SPIN`; a corner that is only grazed pulls the camera in softly, `GRAZE`). What is left are turns that begin right beside a wall: there is no time to be early.

## Older buildings
Baths, Station, Lab, Depot: 8 rooms in a row, 2 or 3 of them empty; death restarts the same room. Hidden 2026-12-23 at the owner's wish, not deleted: `?old` puts them back into the menu; without it a choice of one becomes the factory. Plans are data in `js/core/plans.js` (a building mixes its own with a few of the baths'), looks and furniture in `js/house.js`. A new plan needs only a line there; `tests/places.test.mjs` walks it, checks the hiding places and the light.

The 14 s duel case of the page test fails now and then because the bot may press no measured button, the 14 s rooms case because it may clear no room: run it again.
