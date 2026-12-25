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
- [ ] T-540 Better looking people — the hero without the edge light, three finished models (Detective, Astronaut, Andromeda) beside the Scavenger, the picture is sharper; open until the owner has played with them; next, if wanted: finished models for the enemies (`notes/people.md`)
- [ ] T-541 New menu, full screen, sound without a click — the chosen building with the player behind the menu, settings in blocks, full screen and sound with the first press; open until the owner has tried it with a real pad in their browser (`notes/menu.md`)
- [ ] T-544 Footsteps — the player and the enemies, five floors, heard 20 m away as in Counter-Strike, silent when slow, crouched or aiming; open until the owner has heard them (loudness: `tread` in `js/audio.js`, reach: `STEP` in `js/steps.js`, `notes/sound.md`)
- [ ] T-545 Two players on one map — step 1 is in: both see and hear each other on an empty site; the owner has tried it from Thailand to Ukraine, the delay is fine; open: the white page of the friend on Windows in the Freight Yard, its cause (issue 3) is fixed, to be tried there (`notes/light.md`), the Ultra level on the friend's card, common enemies, damage, items, doors and knockdowns are T-555 (`notes/together.md`)
- [ ] T-547 Weapons: Stitcher weaker far away, Il Toro and Ferro — four guns, two are chosen in the menu; crouching is a little more exact, the circle of the reticle is the cone, bullets fly under the open sky; open until the owner has played and heard them (cones, fall-off and bullet speeds are our estimates: `notes/weapons.md`)
- [ ] T-549 Shooting range — bots that stand still and an obstacle course, alone or with a friend, are in; also Il Toro and the Stitcher scatter less, the Ferro loads faster; open until the owner has played it (`js/core/proving.js`, `notes/proving.md`)
- [ ] T-550 Snap hook as in ARC Raiders — in the wheel, RT launches, LT lets go, also for the second player; open until the owner has played it, then tune speed, range and charge (`js/core/rope.js`, `notes/hook.md`)
- [ ] T-551 Lobby for two — a one-time password in place of links, map and rules (friendly fire and more) for both, also during a run, a console; open until the owner has played it with the friend over the internet (`js/core/room.js`, `notes/together.md`)
- [ ] T-552 Levels to be played blind — one prompt, a whole level with a puzzle and a boss that the owner knows nothing of; first the parts and an open trial level; the plan: `notes/plan-T-552.md`
- [ ] T-554 Inventory, ammunition, crates — slots for two guns, a shield, six quick slots and a backpack, two special loads, crates; only on the test map; open until the owner has played it, then tune shields, supply and slots (`js/core/pack.js`, `js/modes/bag.js`, `notes/big.md`)
- [ ] T-558 Trial level: the freight yard with the crane — both have played it to the end on 2026-12-26: the boss is very good, people and the loader too easy, the map too square and empty; that goes into the second level (T-564). Left here, if wanted: the lit lever in the yard should say that it is not needed yet, the way on after the boss plainer, harder crews; notes: `notes/yard.md`, `notes/levels.md`
- [ ] T-562 Three contests for two — Front line (The Marrow), Last lift (Vantry's), The drill (The Ark), each on a map of its own; everything is in, open until the owner has played them with the friend and heard the ten sounds and two pieces of music; then tune times and scores (`js/core/bout.js`, `notes/bouts.md`)
- [ ] T-563 New menu — Play alone, Play with a friend, Training; every map and mode says what it is and for how many, contests stand beside their map, settings in six blocks, the buttons can be looked up in the pause; open until the owner has found their way in it with a real pad (`js/core/catalogue.js`, `notes/menu.md`)
- [ ] T-564 Second level for two, played blind — one long run builds, paints and tests it; brief: `notes/plan-T-564.md`, prompt to paste into a new chat: `notes/prompt-T-564.txt`; what is in it stands only in `notes/sealed/`, not to be opened before playing

## Next
- [ ] T-555 Two against common enemies — enemies, loot, crates, doors and falls shared by both players; what the yard needs of it is made in T-558, here is what is left (T-552, step 3)
- [ ] T-560 Two machines for the yard: loader and watcher — the loader rams and is open from behind while it is stuck in a wall, the watcher sweeps a beam and calls whoever is near; no guns, one or two at a time; made in T-558, here is what is left (T-552, `notes/levels.md`)
- [ ] T-556 Parts for levels — levers, keys, power, moving platforms, doors with a condition, progress that is kept; what the yard needs of it is made in T-558 (T-552, step 3)
- [ ] T-557 Parts for a boss — phases, armour, weak places, one boss to try: the walking crane is made in T-558, here is what is left (T-552, step 3)

## Ideas
- [ ] T-561 Two more machines: cutter and repairer — the cutter comes through low passages to whoever stays in one place, the repairer gets machines up again; to be made in T-564 (T-552, `notes/levels.md`)
