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

## Faces in one plane
Two faces of different looks in one plane fight for every pixel: the picture shows torn strips that jump with the camera.
A trim stands at least 4 mm out from what it lies on (12 mm on the long edges of the shaft, which are seen from afar), and a
body ends 4 mm under its lid. Back faces are drawn too, so a box without thickness fights with itself. This is picture only:
the solid boxes stay as they are. `tests/faces.test.mjs` finds such pairs and names the place; the machines of the factory
that are older than the rule are listed there as known.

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
