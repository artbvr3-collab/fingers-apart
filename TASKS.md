# Tasks

<!-- One file per project — a database of open work, not an archive.
     A task is one line: `- [ ] T-42 Короткий заголовок — детали, промпт, ссылки`;
     the title before the first ` — ` is what the dashboard shows, so always write one.
     Ids are global and never reused: get the next one from `~/ai-kit/bin/tasks next`.
     Started work lives in Now. When work is done, delete the line and mention T-N
     in the completing commit — provenance lives in git, not here.
     Keep the sections in this order. Russian or English is fine. -->

## Now
- [ ] T-529 Combo and chaos — second version is merged to main; next, combo and chaos modes on the same engine (`js/modes/`); the GameSir G7 Pro works over Bluetooth in Chrome
- [ ] T-530 Second main map — a research institute in the mountains with its own light, the older maps hidden behind `?old`; open until the owner has played it
- [ ] T-531 Reload arc on the reticle and a real recoil of the Anvil — the arc shows when the first shot is possible; gun, arms, body and reticle fly up as one event; open until the owner has tried it (strength in `js/core/recoil.js`)
- [ ] T-532 Item wheel of six, frag and smoke grenades — hold LB for the wheel, D-pad up for the last grenade, hold RT and let go to throw; open until the owner has played it (`js/core/nades.js`)
- [ ] T-533 Sampled sounds: hits and kills to choose — all physical sounds, three sets of hit and kill sounds (setting “Hit sounds”) and the signal rocket are in; open until the owner has played it and chosen a set, then drop the other two; after that, if the owner wants it, enemy shots heard from the left and right (`notes/sound.md`)
- [ ] T-534 Smarter enemies — teams that go round the player, rats, one helper at a time, areas instead of a crowd; open until the owner has played it, then tune (`js/core/squad.js`, `notes/enemies.md`)
- [ ] T-535 Feel of ARC Raiders: look, camera, roll, gait — everything is in: sensitivity, zoom, field of view and camera in its units, roll by a double press of crouch, aim up and down, feet that do not slide, flashlight on D-pad right; open until the owner has played it; next: compare the camera with their gameplay clip, which also settles rolls and speeds; the visibility test of the institute is red at one place of the archive since the camera changed (the enemy is plain to see there), settle it with the final camera (`notes/arc-raiders.md`, `notes/people.md`)

## Next

## Ideas
