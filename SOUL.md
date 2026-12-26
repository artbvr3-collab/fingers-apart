# fingers-apart

<!-- Project memory. Agents read this file first and update it with every change.
     Keep it short (about 100 lines). Details go to notes/, listed in notes/README.md. -->

## What it is
“Fingers apart”, the owner's browser game; when the owner says “the game” (“наша игра”), it is this one.
It began as a gamepad trainer (pressing buttons must not disturb the aim of the right stick or stop the left one) and is becoming a **hard third-person
shooter for two friends**: connected levels in the way of a metroidvania, each with a puzzle and a boss, which an agent builds and the two play without
knowing what is in them. The training modes stay.

Where it stands (2026-12-26): the shooter, four maps with enemies for one player, a grey test map with a backpack and crates, two players on one map, and the
first level of the new kind, with a look and a story of its own: the **Freight Yard**, for two with common enemies, a puzzle and a boss. `notes/yard.md`, brief `notes/plan-T-558.md`.
Both played it on 2026-12-26: the boss is what they want, people were too easy, the map too square. The second level for two, **Hallam Ridge**, is built and waits to be played blind (brief `notes/plan-T-564.md`, T-564); what is in it stands only in `notes/sealed/`.
What every level for two shares is `js/modes/level.js` and `js/core/level-log.js`; a level adds its map, record, machines, hints and papers.
The way there: `notes/plan-T-552.md`; world, machines and how a level is built: `notes/levels.md`.

## How it works
- Plain WebGL2 and JavaScript modules: no libraries, no build step, no npm, works offline. All text of the game is English.
- `serve.py`: file server at http://127.0.0.1:8819/, serves only the page's files. launchd owns the port and starts it on the first connection, it leaves after 15 idle minutes (`deploy/`). It also introduces two browsers to each other.
- `js/core/`: the game without DOM, in fixed steps of 1/240 s, so nothing depends on the frame rate. Feel numbers: `FEEL` in `player.js`; settings with defaults: `settings.js`; guns and damage: `combat.js`.
- `js/modes/`: the modes. A mode knows the engine, the engine only calls the mode. `site.js` runs the maps, `field.js` (extends it) the big levels, `duo.js` and `versus.js` two players.
- The rest of `js/` is the page: picture (`scene`, `gl*`, `plant`, `figure`, `people`), `input` pad, `ui` screens, `hud`, `audio`, `store`.
- A map ("site") is a plan (`js/core/factory.js` …, listed in `js/core/sites.js`) and a look (`js/dress-*.js`); everything else is shared and comes out of the plan. How to add one: `notes/sites.md`.
- Saves: `localStorage`, key `gamepad-trainer-v1` (the old name), bindings per pad id. Changed defaults reach old saves through `upgrade()` in `settings.js`.
- URL: `?fps` shows frame times, `?old` brings the older buildings back into “Play alone”.
- Running, tests and tools: `AGENTS.md`.

## What is in the game
- **Four main maps** to clear alone: Factory, Institute, Orrin Quay, Kelder Cistern (the dark one). `notes/sites.md`; rules of a run: `notes/rooms.md`.
- **Enemies** work in teams, go round the player, some are rats; they know only what was seen or heard. `notes/enemies.md`.
- **Four guns**, two are carried: Stitcher, Anvil, Il Toro, Ferro. Cones, damage, bullets that fly under the open sky: `notes/weapons.md`; the shot of the Anvil: `notes/anvil.md`.
- **Hands**: gun on the back and shock baton (`notes/melee.md`), frag and smoke grenades (`notes/grenades.md`), snap hook (`notes/hook.md`), heals from the wheel (`notes/rooms.md`).
- **Movement** after ARC Raiders: slide, roll, vaults, climbs, camera, sensitivity, buttons. `notes/arc-raiders.md`.
- **Big levels**: so far only the test map Grey Field (88 x 99 m, for one player): finite rounds, special loads, crates, inventory. `notes/big.md`.
- **Freight Yard** (`js/modes/yard.js`, for one or two): one record of everything that is switched and beaten (`js/core/yard-log.js`), people, machines and boss on the page of the host, seen by both. `notes/yard.md`.
- **Two players** over a direct line, on every map but the test map: lobby with a password, rules both may change, friendly fire, a console, the arena Cross Dock. `notes/together.md`.
- **Three contests for two**, each with a map of its own, all about shooting: Front line (The Marrow, a stranded ship), Last lift (Vantry's, an auction house), The drill (The Ark, an overgrown seed vault). `notes/bouts.md`.
- **Shooting range** with bots that stand still and an obstacle course: `notes/proving.md`.
- **Training**: shooting balls (`balls`) and its three drills, five modes for one skill each; how the button tax is measured: `notes/drills.md`.
- **Characters**: Scavenger, Detective, Astronaut, Andromeda, only looks: `notes/people.md`. Light, photographs on materials, horizon: `notes/light.md`. Sound: `notes/sound.md`. Music follows the fight, in the menu and the buildings: `notes/music.md`.
- **Menu**: Play alone, Play with a friend, Training; what each thing is and for how many comes from `js/core/catalogue.js`, where everything new needs an entry. Settings, full screen, pads: `notes/menu.md`.

## Rules of the owner
Fights
- Hard, never by numbers: by who stands where and who works with whom, never by a crowd. At most three enemies in an area, nobody runs in from the whole map.
- Everybody has the same health, shield and guns. On the maps there are now damage is equal too: tune only `foeTune` and `TOKENS`. On the big levels the owner also allows how hard enemies hit as a dial, next to how well they aim; never health, never more of them (`notes/levels.md`).
- Only the player changes the difficulty; nothing gets easier or harder by itself. The training modes stay adaptive.
- Enemies shoot without any warning signal; no one-shot deaths of somebody unhurt; health only through items. Under fire nobody just stands there.
- Hints only when the players ask for one.
- Nothing about a secret level is ever told: not in replies, tasks, commits or open notes; what has to be written down goes into `notes/sealed/`.

Feel
- Look and trigger answer at once, the body has weight: every stance change has a duration and is finished before the next, a press meanwhile is buffered.
- Nothing turns the look but the player and the recoil. Camera kicks only push along the look or roll around it.
- The circle of the reticle is exactly the cone of the bullets. No shot comes out of a wall.
- Every target of the training moves.

Picture and sound
- Light and feel follow ARC Raiders. An enemy can be read against the background at every hiding place (tested); the owner may switch that help off (“Enemy highlight”).
- A steady 100 fps (4K at 100 Hz, M5): a frame has 10 ms. No denoiser, nothing carried over from the last frame. Read `notes/light.md` before touching light, sharpness, canvas size or big CSS layers.
- The hero has no light of their own. An enemy who is hit does not light up; only a head shot is heard, a red signal rocket tells of a kill.
- Looks never say anything about behaviour or weapon. New people come from finished models by artists, not from code (“Minecraft”); helmets instead of faces, nothing red, no long coats. Machines are another matter: `notes/plan-T-558.md`.
- Footsteps as in Counter-Strike: running is heard 20 m away, slow, crouched and aimed steps are silent.

## Traps
- What enemies hear and see, hit shapes and aim are the game; falls, gaits, the gun at the wall, smoke of the muzzle are only picture. Do not mix the two.
- A new random thing in the building of a map takes the `rand` of `Site`, or two players stand in different rooms. Items have dice of their own, so old seeds stay comparable.
- The two machines of two players need the same `VERSION` (`js/together.js`): raise it when packets or the rules of a run change, or one plays on an old page and nobody is told.
- The reticle has one `transform`, the SVG attribute: a CSS transform on the same group switches it off.
- `figure()` draws the player, the other player and enemies alike: a new field of `Foe` must not have a name it reads.
- The friend's machine is Windows, where Chrome draws through Direct3D: a shader that works on the Mac may take the whole picture away there. No shadow map in a vertex shader (“When the picture is lost” in `notes/light.md`).
- Every new field of a plan is optional: a plan without it runs step for step as before.

## Decisions
- 2026-12-24: a repo of its own instead of a folder in the arcade, which keeps a link card. The server is a small copy of the arcade's: modules never use each other's files. The older history has other commit ids than the arcade.
- 2026-12-25: levels are built by an agent and played blind, not put together by dice at every start: `notes/plan-T-552.md`.

- 2026-12-25: the three contests share one numbered record on the page of the host, as the Freight Yard does; it is `mode.bout`, because `mode.log` means the yard to the picture.

## In progress
See `TASKS.md`.
