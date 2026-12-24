# Tasks

<!-- One file per project — a database of open work, not an archive.
     A task is one line: `- [ ] T-42 Короткий заголовок — детали, промпт, ссылки`;
     the title before the first ` — ` is what the dashboard shows, so always write one.
     Ids are global and never reused: get the next one from `~/ai-kit/bin/tasks next`.
     Started work lives in Now. When work is done, delete the line and mention T-N
     in the completing commit — provenance lives in git, not here.
     Keep the sections in this order. Russian or English is fine. -->

## Now
- [ ] T-529 Combo and chaos: three ball drills — Turnaround (a set here, the next behind you), Circuit (from circle to circle, balls go faster while you stand), Near and far (track a big ball, then long shots) are in; open until the owner has played them, then tune (`js/modes/drills.js`, `notes/drills.md`)
- [ ] T-530 Second main map — a research institute in the mountains with its own light, the older maps hidden behind `?old`; open until the owner has played it
- [ ] T-531 Reload arc on the reticle and a real recoil of the Anvil — the arc shows when the first shot is possible; gun, arms, body and reticle fly up as one event; open until the owner has tried it (strength in `js/core/recoil.js`)
- [ ] T-532 Item wheel of six, frag and smoke grenades — hold LB for the wheel, D-pad up for the last grenade, hold RT and let go to throw; open until the owner has played it (`js/core/nades.js`)
- [ ] T-533 Sampled sounds: head shot, sides, signal rocket — the three hit sets are gone, only a head shot is heard; enemy shots come from the left and right; the rocket flies by physics and lights everything red; open until the owner has heard and seen it (loudness of `head` in `js/audio.js`, strength of the light: `LIGHT` in `js/flares.js`, `notes/sound.md`)
- [ ] T-534 Smarter enemies — teams that go round the player, rats, one helper at a time, areas instead of a crowd; open until the owner has played it, then tune (`js/core/squad.js`, `notes/enemies.md`)
- [ ] T-535 Feel of ARC Raiders: look, camera, speeds, Anvil — everything is in and measured in the owner's recording; also a difficulty only the player changes, better aim, enemies that never get stuck; open until the owner has played it and heard the new Anvil. Not in the recording, so by eye: Anvil from the hip and crouched, aimed walk, roll on the spot. Known: with the back to a wall the hero fades, crouched camera lower than theirs because of the low cover (`notes/arc-raiders.md`, `notes/anvil.md`, `notes/people.md`, `notes/enemies.md`)
- [ ] T-537 Third main map — Orrin Quay, a ferry terminal at sunrise, with a team that roams the great hall; everything is in, open until the owner has played it (`js/core/quay.js`, `js/core/roam.js`, `notes/sites.md`)
- [ ] T-538 Fourth main map, the dark one — Kelder Cistern, a drained reservoir with a pump station; everything is in, open until the owner has played it: too dark or not (lamps and `fill` in `js/core/cistern.js`), hard at level 6 (`notes/sites.md`)
- [ ] T-540 Better looking people — the hero without the edge light, the Detective (a finished model) beside the Scavenger, the other four are out, the picture is sharper; open until the owner has played with her; next, if wanted: finished models for the enemies (`notes/people.md`)
- [ ] T-541 New menu, full screen, sound without a click — the chosen building with the player behind the menu, settings in blocks, full screen and sound with the first press; open until the owner has tried it with a real pad in their browser (`notes/menu.md`)
- [ ] T-542 Походка и бег Детектива — four manners out of recordings (Easy trot, Hips, Proud, Springy) stand side by side at /people/gaits.html, in the game with `?manner=1…4`, off by default; waits for the owner's choice, then: the chosen one becomes hers (`js/skins.js`), the others go; also the back of her coat tears between the legs (corners there hang on one leg only, `bind` in `tools/fit.mjs`) (`js/moves.js`, `notes/people.md`)

## Next
- [ ] T-543 Убрать оружие, быстрый бег без него и ближний бой — as in ARC Raiders: a short press of swap changes the gun, holding it puts the gun on the back; without it she runs with free arms (`P.bare` in `js/figure.js` already draws that) and a little faster; aiming or firing brings it back after a delay; a melee hit on a free button (RB or D-pad left), with and without a gun; strikes to look at: Quaternius Universal Animation Library 1 and 2, CC0 (Punch_Jab, Punch_Cross, Melee_Hook). Check the difficulty of the sites afterwards. After T-542

## Ideas
