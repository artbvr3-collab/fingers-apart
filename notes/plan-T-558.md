# T-558: the freight yard, a first playable level (brief for a long run on its own)

The owner goes to sleep and wants to find **something he can walk through and play** when he wakes up. Read `SOUL.md`, `notes/levels.md` (world, machines, hints,
difficulty), `notes/plan-T-552.md`, `notes/big.md`, `notes/sites.md`, `notes/enemies.md` first. This file decides what they leave open.

## Goal
One level, **for one player**, in the grey look of the test map, in the menu as `Freight Yard`: from the gatehouse to the container and out again. With knockdowns
and time spent puzzled it should take a good player one to two hours, never more than three (owner). Two players come later (T-555); build nothing that shuts them out.

## Done when
- The level can be started from the menu and finished with a pad, without the console and without a dead end.
- A test goes through every state of the puzzle (lines, containers, doors, hook): the goal can be reached from each, and never without the steps meant for it, hook and climbs included.
- A scripted player walks the whole route; the tests of the sites pass for the plan; the older maps pass their tests unchanged.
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

## The way through
1. Gatehouse: the goal in view under two containers, the crane dead, the beam over the yard.
2. Apron and Warehouse: the first crew. A door high up that cannot be reached yet.
3. Substation: first switching, in peace. The depot needs the gates; whoever adds ventilation goes through the tunnel, whoever adds floodlights crosses a lit and watched yard.
4. Depot: the loader, met alone. In the store lies the **hook, which one does not have on this map until then**. A shortcut from the sidings to the gatehouse.
5. Back with the hook: up to the high door, over the roofs, the sniper on the rails, down into the control room and its crew.
6. The crane puts containers on a few marked places only, and every move can be taken back. Each free place is good for something: one shuts the way reinforcements come,
   one gives cover in the yard, one shuts the depot. The first move is made in peace, the second under fire.
7. The goal is lifted and the foreman comes, in a cargo suit. (1) No shot goes through his front: lure him under the crane and drop a container; for one player there is a lever in the yard,
   the drop comes a moment later. (2) He tears out the power: dark, he hunts; back to the substation by the ways opened before, crane on, a second drop. (3) Open, quick, a plain fight.
8. Take what is in the container, out through the main gate.

## Who is there
Three crews of two or three (warehouse; one that roams and comes to noise; control room), one sniper, one loader, two watchers, the foreman. **Hard by who stands where, never by numbers.**
Equal health, shield and guns for all people, as everywhere. Every ambush can be noticed beforehand; the way back after a knockdown is short. Hints only on request, in three steps
(where to look, what is wrong, what to do).

## Order of work: after every step there is something to play, committed
1. The grey map, walkable from start to exit, in the menu. 2. Lines, switches, gates, gas, dark. 3. The hook to be found, shortcuts, progress that is kept. 4. Crews and sniper.
5. Crane and containers. 6. Loader and watchers. 7. The foreman. 8. The test of all states, balance, hints.
If time or the limit runs out, the earlier steps count: a whole level without a boss is worth more than a boss without a level. Until the foreman is there the crew of the control room defends the container.
Machines and foreman are sculpted in code (rigid parts, no download). Looks, new sounds and light beyond the grey are not part of this.

## Known about the code
- A big level is a plan with `pack` (`js/core/greyfield.js`) run by `js/modes/field.js`, which extends `site.js`; list it in `js/core/sites.js`, its look in `js/plant.js`.
- Gates already open and shut during a run for bodies, shots and ways (`close` in `js/core/site.js`, `gates()` in `js/core/nav.js`). Containers on a few set places can probably be made the same way: boxes that are there or not.
- `roam`, squads, searching and hearing exist. Lamps have a strength per frame (`light.now`), the bounced light is baked: check what the dark yard really looks like.
- Bots do not use levers, crates or the hook.

## Rules for the run
- Work as the skill `oneshot` says: no questions, sane defaults, one line each in the report. Never wait for an approval: if a step is refused, leave it out, do the rest and report it.
- Work in this folder on `main`, small commits, everything additive: a plan without the new fields runs as before. No push, no `TASKS.md`: that comes after the owner's «ок».
- One main agent decides; `coder` agents may take separate files. Never more than three test files with Chrome at once.
- Watch the limits (`get_usage`): every step is committed before the next one begins, and at 98 % of the weekly limit stop with a clean, playable state and write the report.
- The report, in Russian: what can be played now and how to start it, what is missing, what was decided, what he should pay attention to while playing.
