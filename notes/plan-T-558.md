# T-558: the freight yard, a first playable level (brief for a long run on its own)

The owner goes to sleep and wants to find **something he can walk through and play** when he wakes up. Read `SOUL.md`, `notes/levels.md` (world, machines, hints,
difficulty), `notes/plan-T-552.md`, `notes/big.md`, `notes/sites.md`, `notes/enemies.md` first. This file decides what they leave open.

## What the owner wants of it (his words, put together)
Something **good** to play, not a list of features ticked off. Two friends who like Elden Ring and Hollow Knight, who want to be lost a little, find out by themselves how the place works, come back stronger
and beat something that looked impossible. Hard, but every knockdown is one's own fault. Use the known rules of level design (`notes/levels.md`, "Rules of level design") and check the grey map against them one by one.
When two ways are possible, take the one that is more fun to play, not the one that is easier to test. Before each commit ask: would I want to walk through this again?

## Goal
One level **for two players from the start** (owner, 2026-12-25), in the grey look of the test map, chosen in the lobby like every map, as `Freight Yard`: from the gatehouse to the
container and out again. With knockdowns and time spent puzzled it should take two good players one to two hours, never more than three (owner).
The owner alone can start it too, to look around and try things: with **noclip** (below). It is not balanced for one.

## Done when
- Two pages in Chrome start it from the lobby and finish it, without the console and without a dead end; both see the same enemies, doors, lines, containers, loot and progress, also with a bad line (delay, lost packets) and after one of them reloads the page.
- The owner alone can start it and fly through all of it.
- A test goes through every state of the puzzle (lines, containers, doors, hook): the goal can be reached from each, and never without the steps meant for it, hook and climbs included.
- Two scripted players walk the whole route; the tests of the sites pass for the plan; the older maps pass their tests unchanged.
- The worst view stays under 10 ms a frame (`tools/measure.mjs`, not while tests run).
- Pictures of every place were looked at (`tools/look.mjs`), not only made.

## The place: about 100 x 100 m, twelve places, about half of it under the open sky
Open: the Yard (large, the crane over it), the Sidings before the depot, the Loading Apron before the warehouse, the Roofs, the Crane Rails.
Indoors: Gatehouse, Warehouse (floor and a gallery all round), Substation, Depot (with a pit under the rails), Tunnel under the yard, Store with the hook, Control Room.
Heights: −3.4, 0, +3.4, +6.8. The light grid ends about 10 m above the ground; do not build higher. Each place has one idea of its own:
- **Yard**: crossed several times and different each time: under the beam, in the dark, under the sniper, with the boss. The goal is seen from the first minute.
- **Warehouse**: rows of shelves, a gallery above. Whoever is up there rules the floor; it can be reached from the far side or from below.
- **Depot and Sidings**: long straight runs for the loader, walls for it to hit; the pit hides from it, but one climbs out in plain view.
- **Tunnel**: the short way under the yard, full of gas without ventilation.
- **Roofs and Crane Rails**: narrow, little cover, a fall costs height, not the run.
- **Control Room**: glass all round, one looks down on everything done so far.

## Power: four lines, two at a time (switched in the Substation, later in the Control Room too)
- **Floodlights**: the yard is lit and the watchers see. Off: dark, the watchers are blind, the sniper holds his fire beyond about 20 m.
- **Gates**: the roller gates of the depot and the apron are open. Off: shut. Shortcuts are opened by hand from the inside and stay open.
- **Ventilation**: no gas in the tunnel.
- **Crane**: it can be moved.
At the start floodlights and ventilation are on.

## Two players (this takes in T-555 as far as the yard needs it)
- Look at `notes/together.md` first and keep to its rules: everybody moves only themselves; whoever shoots decides on a hit; everything from the other machine is checked before use.
- The host's page runs the enemies, machines and boss and tells the guest; the guest shows them a moment in the past and reports hits. Enemies see, hear and choose between both players.
- Lines, doors, containers, crates, loot, hook and progress are **one numbered record** both keep, as `room.js` does with the rules: the higher number counts. Whoever comes back gets it whole.
- A new thing is shared in the same step in which it is made, never added later.
- One player down can be picked up by the other within a while; both down: back to the last finished step. Both have to ask for a hint. (Our defaults.)
- The bigger tasks need both, but nobody waits idle: one at the crane, one at the door; one lures, one drops.

## Noclip and trying things out
- A command `noclip` in the console, also on a pad: fly through everything, fast and slow, enemies take no notice; off again where one stands. The console opens on this map also for one player.
- With it: `line` to switch a line, `step N` to go to a step of the level with everything that belongs to it, `foes off`, `foes aim N` and `foes damage N` (1 = as built), so the owner can turn the difficulty while playing. In a lobby they are told to the other one like every command.

## The way through
1. Gatehouse: the goal in view under two containers, the crane dead, the beam over the yard.
2. Apron and Warehouse: the first crew. A door high up that cannot be reached yet.
3. Substation: first switching, in peace. The depot needs the gates; whoever adds ventilation goes through the tunnel, whoever adds floodlights crosses a lit and watched yard.
4. Depot: the loader, met alone. In the store stands a **chest with two snap hooks**, one for each. **On this map nobody has one before** (owner: with the hook in the bag from the start the whole idea is gone). A shortcut from the sidings to the gatehouse.
5. Back with the hook, which now reaches almost everything within 20 m, and that is the fun of it: up to the high door, over the roofs, the sniper on the rails, down into the control room and its crew.
6. The crane puts containers on a few marked places only, and every move can be taken back. Each free place is good for something: one shuts the way reinforcements come,
   one gives cover in the yard, one shuts the depot. The first move is made in peace, the second under fire.
7. The goal is lifted and the walking crane comes, the foreman in it. (1) No shot goes through its plates: one lures it under the yard crane, the other drops a container, which breaks a leg joint open; a lever in the yard does it too,
   a moment later, for when one of them is down. (2) He tears out the power: dark, he hunts; one keeps him busy, the other runs to the substation by the ways opened before, crane on, a second drop. (3) Open, quick, a plain fight.
8. Take what is in the container, out through the main gate.

## Who is there
Three crews of two or three (warehouse; one that roams and comes to noise; control room), one sniper, one loader, two watchers, the boss. **Hard by who stands where, never by numbers.**
Equal health, shield and guns for all people, as everywhere. If it is too easy or too hard, turn how well they aim and how hard they hit (owner), one pair of numbers for the map, never how many there are. Every ambush can be noticed beforehand; the way back after a knockdown is short. Hints only on request, in three steps
(where to look, what is wrong, what to do).

## The boss: a fight that lives on the gait (the owner likes the gait as it is in the sketch: "walks and turns super cool")
It turns slowly with its legs, and that stays so: slow legs are what one plays against. What makes it dangerous all round is the rest of it.
- **The arm** on its back turns by itself, fast, all the way round: a sweep of the heavy load block at chest height. Crouch, jump, or stand under the belly.
- **The gun in the cabin** covers about 120° to the front and follows one player; behind it one is out of its sight. So one is hunted, the other works.
- **The snap turn**: with somebody behind or beside it for about three seconds it presses its legs down, the hydraulics howl for .6 s, and it swings round by 120° to 180° in under a second;
  the legs hit whoever stands close. Never twice within eight seconds. This is the quick turn the owner asked for, as an attack one can see coming.
- **Under the belly** the gun and the arm do not reach, but after two seconds the hull drops and slams down. Out in time, and the vents on top stay open for a moment.
- **The charge**: a short gallop in a straight line, through crates; at a wall it gets stuck and shows its back.
- It chooses whom to hunt by who hurt it last, changes after 8 to 12 s, and never uses two heavy attacks at once. Every heavy one is told by movement and sound, no signs on the screen.
- **A broken joint limps for real**: the gait goes on with that leg dragging, turning to that side gets slower. After the second one it goes down on that corner, and the plates over the core hang open: phase 3.
- Dark phase: only the cabin lamp, the glow of the vents and the steps, which are heard and felt, tell where it is.
- The snap hook is the way out: up onto containers and the crane rails, away from the charge and the snap turn. Its half charge a shot is the limit, so it saves one twice, not always.
First the gait, the gun, the arm and the snap turn; slam and charge after that, if there is time.

## Order of work: after every step there is something to play, committed
1. The grey map, walkable for two from start to exit, and noclip. 2. The shared record: lines, switches, gates, gas, dark. 3. The hook to be found, shortcuts, progress that is kept.
4. Common enemies: crews and sniper, loot, being picked up. 5. Crane and containers. 6. Loader and watchers. 7. The boss. 8. The test of all states, balance, hints.
If time or the limit runs out, the earlier steps count: a whole level without a boss is worth more than a boss without a level. Until the boss is there the crew of the control room defends the container.
~~Looks and light beyond the grey are not part of this.~~ Owner, after the first run (2026-12-25): by MVP he meant a **finished, painted game**; the grey level is not a result. What is left: `## Part two` below. New sounds are (owner, during the run, 2026-12-25): they are made with the local model on this Mac (Stable Audio 3, `tools/sounds.py`), nothing is downloaded.
Each step gets its sounds when it works: levers and lines, gates, gas, the crane and containers, the loader, the watchers, the walking crane.

## Models
- Loader and watcher: sculpted in code. They are made of stiff parts, so there is no skin to bend; joints are turned, nothing more.
- Boss: **a walking crane**, the yard's own machine, about 4 m tall on four legs, a container on its back, the foreman in the cabin. The owner turned a finished man-shaped robot down
  ("like out of a children's cartoon") and wants one that really walks and places its legs by itself. So no recorded clips: every foot stands still on the ground until the body has
  moved on, then steps to where it will be needed, two opposite legs at a time, onto things too; the body is carried by the feet, sinks at every step and leans on slopes.
  The sketch with all of the arithmetic: `notes/sketches/walker.html` (open it in a browser). Sculpted in code, stiff parts; take care of the look: plates, pistons, cables, worn paint, no toy proportions.
  A finished model may take the place of the hull and the leg parts later, the gait stays.
- Nothing is downloaded during the run.

## Known about the code
- A big level is a plan with `pack` (`js/core/greyfield.js`) run by `js/modes/field.js`, which extends `site.js`; list it in `js/core/sites.js`, its look in `js/plant.js`.
- Gates already open and shut during a run for bodies, shots and ways (`close` in `js/core/site.js`, `gates()` in `js/core/nav.js`). Containers on a few set places can probably be made the same way: boxes that are there or not.
- `roam`, squads, searching and hearing exist. Lamps have a strength per frame (`light.now`), the bounced light is baked: check what the dark yard really looks like.
- Bots do not use levers, crates or the hook.
- The snap hook is a normal thing of the pocket today: everybody starts with one (`start: 1` in `ITEMS`, `js/core/heal.js`; `FIRST` in `js/core/pack.js` gives it a quick slot) and it cannot be put down.
  This map needs a plan field that starts without it, an empty quick slot kept for it, and a crate that gives it. Check the wheel, saving after a knockdown, a reload of the page and the second player. What it can hold on to: `notes/hook.md`.
- Enemies' aim comes from `foeTune` (`js/core/foe.js`), the damage from the common table of guns (`js/core/combat.js`), which players use too: put the map's factor where an enemy's bullet hits a player, do not change the table.

## Rules for the run
- Work as the skill `oneshot` says: no questions, sane defaults, one line each in the report. Never wait for an approval: if a step is refused, leave it out, do the rest and report it.
- Work in this folder on `main`, small commits, everything additive: a plan without the new fields runs as before. No push, no `TASKS.md`: that comes after the owner's «ок».
- One main agent decides; `coder` agents may take separate files. Never more than three test files with Chrome at once.
- Watch the limits (`get_usage`): every step is committed before the next one begins, and this file gets a line on where the work stands (`## State of the run`, at the end).
  The run has a goal set (`/goal`): at the five-hour limit it pauses. So at 85 % of that limit commit, then set **one** one-time scheduled task for five minutes after `resetsAt`. All that task
  does: look at this session by its id (`get_session` with "self" gives it); if it is not working, send it "Go on with the goal". It changes no files itself, so there are never two who write here.
  At 98 % of the weekly limit: stop with a clean, playable state and write the report.
- The report, in Russian: what can be played now and how to start it, what is missing, what was decided, what he should pay attention to while playing.

## Part two: from the grey map to a finished level
Done when nobody could tell from a picture that this began as a test map: every place, thing and machine has its own look, the place tells what happened here, looking round pays. The rules of the game, the solid boxes and
the puzzle stay as they are; what is drawn is exactly as big as what is solid (`notes/sites.md`, "Faces in one plane"). All text and names are our own.

**The look**: a freight yard in a snowy winter night, left in a hurry, its machines still at work. Cold blue night and snow outside, sodium light from the masts, warm lamps indoors. Worn paint on steel, rust at the edges, wet concrete,
snow on whatever lies under the open sky. One strong colour a place, so one always knows where one is:
- Gatehouse: ochre and cream, a porter's lodge, barrier, time clock, lockers. Yard: dark asphalt with snow, painted slots for the containers, containers in faded red, blue, green and ochre; the goal is the only white one, seen from everywhere.
- Loading Apron: brick red, ramps with numbers, the lorry, tyre marks in the snow. Warehouse: timber and orange steel shelves full of goods, brick walls, sacks and barrels.
- Substation: teal enamel, transformers, insulators, cable trays, a board of lamps. Depot: soot black and rust red, engine, rails, inspection pit. Sidings: rails, sleepers, ballast, waggons, signals.
- Hook Store: tools on the walls, a warm lamp over the chest. Stair Hall: tiles, a clock that stands still. Control Room: consoles, plan of the yard on the wall, glass. Tunnel: wet green brick, pipes, gas that glows. Roofs: snow, vents, skylights, aerials. North Lane: a narrow gorge between brick walls.
- The four lines keep their colours on levers, cables and lamps, so a cable can be followed from the switch to what it feeds.

**The story**, told by the place and by short notes on paper, never by a film: why everybody left, what the foreman stayed for, what lies in the white container. **Small finds** off the way (roofs, tunnel, pit, waggons), each with something worth having.

Order, each committed with its pictures looked at: 1 surfaces, colours and light of all places; 2 the things; 3 the crane, gates, levers and machines; 4 story and finds; 5 readable enemies, frame time under 10 ms, the whole route in Chrome again.

## State of the run

One line per step, newest last. Decisions of the design: `notes/yard.md`.

- Step 1, done: the whole map stands in grey (`js/core/freight.js`), alone from the menu or for two from the lobby, start to exit on foot, noclip from the pause menu or the console. Gates are all open, nothing is locked yet.
- Step 2, done: one numbered record for both (`js/core/yard-log.js`): four lines, two at a time, levers in the substation and the control room, gates and bolted doors, gas in the tunnel, a floodlit night that goes dark. Record, place and pack also survive a reload of the page. Until step 5 the end is reached with `step 9`.
- Step 3, done: nobody starts with a snap hook, the chest in the store holds one for each; three doors are bolted from one side and stay open once opened; whoever was knocked down gets up where the last finished step begins, with everything they had. A reload of either page goes on in the same place. Sounds of the machines are made with the local model.
- Step 4, done: eleven people in four crews and a sniper on the rails (`js/core/yard-foes.js`), run by the host and seen by both in the same places, also over a line that is late and loses pictures; they choose between two players, see 15 m in the dark, and leave things for each. The sniper aims with a beam that stands still before he shoots. Whoever is down is helped up by the friend (hold Reload), gives up by holding Reload, or gets up alone after 45 s; both down: the last step again, crews that still stand are whole again. A pause no longer stops the yard for the friend.
- Step 5, done: the crane (`js/core/crane.js`) and its desk in the control room, a plan of the yard on the screen: containers go to three free places and back, one shuts the lane, one gives cover, one shuts the way to the sidings; they are heard, they crush whoever stands under them. The first move is made in peace, then the gate in the north lets a crew of two in. Without power the crane stands still with its load. Both see the same container in the air. Ballast for the boss: from the desk or by the lever in the yard, never runs out. Until the boss is there the last container is free once the crew of the control room is beaten; it is opened, and the exit opens.
- Step 6, done: the loader in the depot (`js/core/machines.js`): hunts, howls, charges in a straight line, a wall stops it and it stands dazed; armour in front, a glowing battery at its back; the pit and the gallery are out of its reach. Two watchers over the yard: a second in their light and the crew on the rails and the sniper know; blind without the floodlights, two or three shots break them. Both players see the same machines, each decides on the own page whether it was run over.
- Step 7, done: the walking crane (`js/core/strider.js` how it walks, `js/core/boss.js` what it wants, `js/strider-look.js` how it looks). It comes out of the shed, takes the hanging container on its back and hunts whoever hurt it last. Gun in the cabin 120 degrees to the front, sweep of the load block, snap turn, slam under the belly, charge that gets stuck at walls. Phase 1: ballast from the yard crane breaks a leg; 2: it tears the power out, only the substation brings it back, second ballast; 3: open plates, a plain fight at its sides. The wreck keeps the container on its back. Both down: it is there again in the phase it was in (kinder than the brief: from the start of the fight). One alone may shoot the hook with the ballast open, since nobody else can stand at the lever.
- Step 8, done: every state of the puzzle is tested (`tests/yard-states.test.mjs`), hints for whoever asks, two walk the whole route in the engine and in two pages of Chrome from the lobby. Found by that: the roofs could hardly be climbed with the hook, and the boss got stuck at the lever; both mended. The exit waits for the friend. The rules of level design one by one: `notes/yard.md`; the crane got two masts for the first of them.
- Part two, done so far: every place has its own walls, floor, light and things, snow, cables in the colours of the lines, a skyline beyond the walls; twelve sheets of paper tell what happened. Crane, containers, ballast and levers have shapes of their own (`js/yard-shapes.js`), and the arm of a lever moves.
- Polish after part two: a grey overcast night in place of the blue one, flakes that hang in the world, asphalt, brick, snow, paint and floors with relief and wear, muted colours, softer highlights; small things in the rooms and on the roofs (`js/dress-freight-rooms.js`).
