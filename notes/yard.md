# Freight Yard (T-558): how it is built

The brief, and what the owner wants of it: `plan-T-558.md`. The rules it is checked against: `levels.md`. This file: where things are and why. x west is negative, v metres from the south wall.

## The place (99 x 99 m)
All outer walls and all buildings are 6.8 m high; every roof is a floor (deck) at 6.8. Nothing between 3.65 (a jump and a grab) and 6.8 may be stood on from which a roof could be climbed: that
height is the lock which the hook opens. Over the outer walls stands a glass noise barrier (6.8 to 11 m): the hook slips off glass, so nobody leaves the map, and one can see why.

| place | where (x, v) | its own idea |
|---|---|---|
| Gatehouse | −11..11, 0..22 | start; the main gate (`exit`) right beside the way in; the big door frames the goal under the crane |
| Loading Apron | −49.5..−11, 0..33 (open) | the high door over it: balcony at 6.8 on the south edge of the warehouse |
| Warehouse | −49.5..−22, 33..77 | rows of shelves, a gallery at 3.4 all round, two stairs |
| Substation | −49.5..−22, 77..99 | the four levers, in peace; stairs down into the tunnel |
| North Lane | −22..−11, 66..99 (open) | narrow; the crew that is called comes from here, through the gap in `v 66` |
| Yard | −22..22, 22..66 (open) | the crane over it, the goal stack in the middle |
| Sidings | 11..49.5, 0..55 minus the yard (open) | wagons on two tracks, long straight runs |
| Depot | 22..49.5, 55..99 | the loader, a pit under the rails |
| Store | 38.5..49.5, 88..99, inside the depot | the chest with two hooks |
| Tunnel | −3.4: substation, under the lane and the stair hall, under the yard, up in the sidings | gas |
| Roofs and Crane Rails | 6.8 | warehouse, substation, gatehouse, stair hall; the rails along x = ±22 |
| Control Room | −11..11, 66..77 at 6.8, over the stair hall | glass all round, desk of the crane, second set of levers |

Doors: `exit` main gate (end). `apron` and `depot` hang on the line Gates. Bolted from one side, opened by hand and open for good: `bolt-sidings` (sidings → gatehouse),
`bolt-stairs` (stair hall → yard, from inside), `bolt-depot` (depot → yard, from inside). `shed`: the walking crane stands behind it from the start.

## Lines
`flood`, `gates`, `vent`, `crane`, in the colours white, amber, green, blue; two at a time: the third one throws out the one that has been on longest. Start: flood, vent.

## Containers
Slots of the crane: `s1`, `s2` on top of the goal; `lane` shuts the gap to the North Lane (no reinforcements), `mid` cover against the sniper, `east` shuts the opening to the sidings (no loader). Every move can be taken back.

## The record (`js/core/yard-log.js`)
What is switched, opened, moved and beaten is one small numbered object; the host changes it, the guest asks, both draw and compute out of it. It is kept in the tab (`sessionStorage`), so a reload of
either page goes on in the same place. `leap`/`step N` in the console jump to a step. Enemies, crane, machines and boss run on the page of the host; everybody decides on the own page whether they are hit.

## The order of the locks
Gates line → depot (loader) → store: the chest with the hooks → roofs and control room → crane → two containers away → lift the white one → the walking crane takes it → ballast → it tears the
power out, back only in the substation → ballast → its open sides → open the container → out by the main gate, both together. With a hook from the start the gates can be skipped, nothing after that.
- `tests/yard-states.test.mjs` cuts the map into pieces and goes through every record that can come about (7,664), from every place, with and without a hook: no dead end, no way round.
- That test takes for granted that the hook gets one up. Until step 8 it mostly did not: hands take no `wall` (vault.js), and here nearly every roof ends in one. Now `ledge` of a plan marks walls that carry a
  roof; the ring of the hook goes to that edge when it is aimed up to 1.6 m under it. Walls that stand free have no orange edge and are no hold. Other maps have no `ledge`. `tests/yard-route.test.mjs` climbs three of them.
- `tests/route.mjs` is the whole way as tasks for two walkers: in the engine (`yard-route`, seconds) and in two pages of Chrome from the lobby (`yard-finish`, about four minutes, in real time).

## Enemies
Ten in four crews (two of them come only after the first container), a sniper on the rails, two watchers over the yard, a loader in the depot, the walking crane. In the dark they see 15 m, the sniper 20, the watchers nothing.
A knockdown: the friend helps up; alone after 45 s or when given up; both down: back to the last finished step, the beaten crews stay beaten. Balance at full damage, two walkers who never dodge or heal: 2 to 6
knockdowns in a run, nearly all in the second phase of the boss. Rounds on the map: about 10,000 damage if every shot hit, against 2,500 of all who must or may be shot.
The boss goes on along its path when it stands beside its squares (`rejoin`): going to the nearest square it turned round on one lame leg for many seconds at the lever.
When its way lies behind it, it swings round as in its snap turn (`ASTRAY`): on a lame leg it turns 15 degrees a second and hardly walks meanwhile, and the second phase lasted up to five minutes. Now 30 to 130 s over twelve seeds.

Its wreck pushes only with the hull: with its feet as well, 3 of 250 resting places beside a crate shut somebody in. The floors (nav.js) know nothing of it; whoever walks goes round it.

## The look (`js/dress-freight.js`; what moves: `js/yard-shapes.js`, `js/yard-look.js`)
A snowy winter night. Each place has walls, floor and one strong colour of its own; what stands under the open sky carries snow, 2 cm over its box at most. The four lines are cables in their colours on the walls, from the levers of the
substation to the gates, the tunnel and the crane. The goal is the only white container. Windows, trusses, pipes, icicles and what stands beyond the outer walls (silos, chimneys, sheds, poles) come from `extras()` and stop nobody.
Lamps in the halls are `SODIUM`, not `WARM`: with that every wall turned the same orange.

The owner found the first night "bluish and like a cartoon". What makes it look like a photograph now, all of it only here (`out.snow`, `grade.roll` and materials 24-29; the other maps draw the same pixels as before):
- The sky (`js/glsl-overcast.js`): low cloud, nearly without colour, lit from below by a town beyond the hills. Light, fill and grade are close to neutral: strong colours are only for the lines, the goal and the crew.
- The snow (`js/glsl-snow.js`): `FLAKES`, strokes in a box around the eye, each lit by floodlight or flashlight, none under a roof (`out.snow` lists the roofs as boxes); `SNOW`, a thin haze that grows with the distance.
- Materials with a relief, `bump()` in `js/glsl.js`: 24 asphalt with snow blown over it, 25 old brick, 26 lying snow, 27 weathered paint, 28 a printed label, 29 the floor of a workshop. Every fine pattern fades by the size of a pixel (`fwidth`), or it flickers far away. 24 and 29 have the puddles of 6, which the mirrors know.
- The floodlights are one light, `light.sunny` in `js/core/freight.js`: 40 % weaker since 2026-12-26, the owner found the night too bright outside. The lamps in the halls have numbers of their own.
- `grade.roll`: bright places give way sooner, so that a floor under a lamp keeps its pattern.
A `//` comment in the middle of a line of a shader once switched off the colours of every map without an error; `tests/shaders.test.mjs` finds that. Whoever changes `glsl.js` or `glsl-site.js` compares pictures of an older map before and after.

## What happened there (`js/core/yard-papers.js`)
Twelve sheets of paper on the walls, the last one in the white container. They tell why everybody left, what is in the container and why the foreman sits in the walking crane; some help with the puzzle. One reads by the same button as
a lever, and lays the sheet down by going away. Found once for both (`papers` in the record), counted in the results. `tests/yard-papers.test.mjs`: each hangs on a wall with room before it.

## Hints (`js/core/yard-hints.js`)
Never by themselves. Pause → Ask for a hint, or `hint` in the console; with two only when both have asked. Three for every step: where to look, what is wrong there, what to do.

## The rules of level design, one by one (checked 2026-12-25 on pictures of 36 places and with counts)
1. Landmark: **was broken**: the crane was seen from 12 % of the apron and 38 % of the lane. Two masts with red lamps, 20 m: 75 % and 84 %, sidings 90 %, yard all. The goal itself is framed by the first door.
2. Leading: kept. Orange edges, painted band on the walls in a colour per place, signs over the doors, light in open doors.
3. Lock before key: kept. High door, gas, roofs with orange edges, the dead crane, two red-lamped gates are all passed before the chest.
4. Same looks, same works: kept. A colour per line at lever, gate and lamp; orange edge = hold.
5. Loops: kept. Three bolted doors make the short ways back; every place but the store, the stair hall and the tunnel has two ways or more; the store pays with the hook.
6. Four steps: kept for the lines, the crane and the hook; **broken on purpose** for ballast: its first use is in the fight. The crane that crushes whoever stands under a container has shown it before.
7. Seeing what a switch did: kept in part. Lights and lamps in sight, the rest is heard: gates run, the crane hums, the fans start.
8. No lock-in: kept, and tested in every state.
9. A look before the fight: kept. The door of the gatehouse over the yard, the gallery over the depot, the gallery of the warehouse.
10. Two or three ways in: kept. Yard nine openings, warehouse five, depot four; the rails are high and seen from everywhere.
11. Cover: kept. Both heights in every fighting place, 2 to 3 m away at the median, 10 m at most under the open sky. The long lines over the yard belong to the sniper.
12. Something to do: kept. Three in the warehouse between shelves and gallery, two walk the lane, three hold the room with the desk, one looks out from the rails, two are called.
13. Quiet after hard: kept. The nearest way back in is never more than ten seconds away; after the loader the store, after the control room the desk.
14. Danger, reward, height: kept in part. The hook lies behind the loader; the roofs have only a few crates, more of them would be good.

## Frame times (1920x1080, 2026-12-25)
After the realistic night, on a machine that was slower that evening: median 8.2 ms, worst 9.2 (start); the code before it, measured in the same minutes: 8.2 and 8.8. Compare only numbers of one sitting.
18 places with their people: median 5.3 ms, worst 5.9 (warehouse). The fight with the walking crane: 4 ms in the mean, 6.3 at the 99th percentile. Its shapes are made with the first picture of the yard (`striderReady`);
made when it came, they cost one frame of 112 ms.

## Open
- Ballast has no quiet first use (rule 6).
- Nobody but scripts has played it: how hard it is for two people is a guess. `foes damage 0.5`, `foes aim 0.5` in the console, for both and kept.
- The host's tab must stay visible, or the yard stands still for the friend.
