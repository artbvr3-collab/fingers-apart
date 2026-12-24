# Gamepad trainer: the sites (main maps)

## The Skarn Institute (T-530)
Idea: a research station built around a shaft that was drilled into the ice. The drill rig stands in the middle and is seen
from most places, so it tells where one is; the levels look at each other across the hole.

- −3.4 m: Drill floor under the rig, with tunnels and stairs to the Server hall, the Core archive and the Test chamber.
- 0 m: Arrivals (the start, in the cabin of a cable car), Clean rooms, Shaft ring, Server hall, Core archive, Test chamber.
- +3.4 m: Galleries around the shaft, Greenhouse, balconies over the halls below.
- +6.8 m: Observatory with the way out to a snowy terrace. The last crew comes there.

Ten areas in any order; 16 of the shutters are optional and 4 of those are shut in a run. All names, signs and rooms are our
own; from ARC Raiders come only the mood and the sizes named in `SOUL.md`.

## Orrin Quay (T-537, 2026-12-24)
Idea: the ferry terminal of a cold coast, minutes after sunrise. One great hall, 46 m long and 24 m wide, with big cover on its floor
and a balcony all round that is open to it; rooms along both long sides. So the hall can be passed on the left, on the right,
above and below.

- −3.4 m: Pump room under the hall, with stairs from the hall, the Luggage store and the Promenade.
- 0 m: Arrivals (the start, a bus shelter), Customs, Luggage store, Boat shed in the west; the Ferry hall; Promenade and Tide Café in the east.
- +3.4 m: Harbour office in the west, the Balcony with a bridge under the departures board.
- The last crew comes from the quayside in the north, through the exit of the hall.

What makes it different from the other two, all tested in `site.test.mjs` for every plan with `roam`:
- Take any one door or stair away and every area is still reached; the ways into an area lie far apart.
- No hiding place is safe from all sides: each is seen from two directions at least 60° apart.
- In the hall only slits are longer than 35 m without cover.
- The enemies of the hall are one team that roams: `roam: { from, rooms }` in the plan, `js/core/roam.js`, rules in `notes/enemies.md`.

Look: low sun from the sea through the tall windows (`light.sun`, `sunny`), cold blue `sky` on the other side, thin haze (`fog`), terracotta
and cream tiles (materials 22, 23), dark green wood, brass, worn paint. `out: { dawn: true }` in the dress picks the sunrise sky.
The terracotta is deliberately dull: in direct sun it turned orange. 30 of 49 lamps work.
The haze is as thick as readability allows: with `fog` .0065 seven hiding places in the sun beams failed the light test, .0033 passes.
Checkpoints: the balcony sees nearly everything, so there are many of them in corners; a new beginning is at most 60 m away.

## Glass
Panes and glass balustrades are `thin` boxes: they stop bodies and nothing else. Shots, sight of the enemies, light and the
camera go through, both ways. Whoever is seen through glass can be shot through it. Never make a pane that looks clear and
stops shots, nor a solid thing that looks like glass.

## Light
40 of 63 lamps work. Cold white and blue as a ground, amber on the drill floor and in passages, magenta in the greenhouse,
cyan from the reactor, blue in the archive, night light and snow through the hole in the roof over the shaft.
Lamps whose reach overlaps need different channels, at most 7 in one place: `site-trace.js` stops with a message that names
the place when that is impossible; make their reach smaller.
The dust in front of an open window is damped (`uOut` in `glsl-site.js`), else the storm outside is washed out to white.

## Mirrors and a bright sky
The foot of a thing is drawn a little smaller than its box. A mirror ray that starts there leaves the box from inside and met the sky: a bright blue seam
under every crate once the sky was a morning one. `glsl-mirror.js` asks `filled` first now.

## Faces in one plane
Two faces of different looks in one plane fight for every pixel: the picture shows torn strips that jump with the camera.
A trim stands at least 4 mm out from what it lies on (12 mm on the long edges of the shaft, which are seen from afar), and a
body ends 4 mm under its lid. Back faces are drawn too, so a box without thickness fights with itself. This is picture only:
the solid boxes stay as they are. `tests/faces.test.mjs` finds such pairs in every site and names the place. The 4 mm
are `LID` in `js/shapes.js`.

## To add a site
1. A plan like `js/core/institute.js`; the head of `js/core/site.js` lists the fields. Put it into `js/core/sites.js`.
   `layered: true` when floors lie over each other nearly everywhere.
2. A look like `js/dress-institute.js`, registered in `js/plant.js`.
3. Viewpoints in `tools/look.mjs`, stairs to climb and areas for the fall in the head of `tests/site.test.mjs`.
4. `site.test.mjs` and `light.test.mjs` run for every site in the list. Then look at every view and compare frame times.

## Numbers of 2026-12-23 (M5, 1920x1080 at dpr 2, headless Chrome, not limited by the screen)
| | factory | institute |
|---|---|---|
| median of the views | 3.33 ms | 3.91 ms |
| slowest view | 3.86 ms | 4.37 ms (drill floor) |
| highest 99% of a view | 4.7 ms | 5.7 ms |
| bot runs, seeds 1-9, difficulty 3 | 210-433 s, 7-19 falls | 309-403 s, 7-13 falls |

Known: a run started in the first second or so after the page has opened stops once for about 1.6 s (it did so before the
second site too; probably the shaders are still being compiled). `measure.mjs … free` starts that early and shows it as
"worst"; without the limit of a screen the pace also lowers the sharpness, which did not happen at 60 Hz.

Orrin Quay, 2026-12-24, same setting: median of the views 3.61 ms, slowest 4.36 ms (balcony, looking south), highest 99% 5.7 ms; the Institute on the
same day 4.47 to 4.84 / 5.59 to 5.95 / 7.4 to 7.7. The Mac itself varies by up to 30% within hours: compare with a copy of the old code
measured in the same minutes, not with a number of the morning. From the start to the finished light 19 s (Institute 21 s).
Pretend player, 24 to 36 runs each, falls at level 1 / 3 / 6: Quay 1.8 / 4.9 / 7.4, Institute 2.9 / 4.8 / 8.4; Quay runs take 3 to 10 minutes, 5 on average.
