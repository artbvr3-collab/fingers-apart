# Light

The owner's reference is ARC Raiders. The owner wants a steady 100 fps (4K screen at 100 Hz, M5): a frame has 10 ms and nearly all of it goes by the pixel.

## Frame budget
- Pixels lit per frame are capped (`PIXELS` in `main.js`, 1.8 million at high detail; more reached 9.4 ms on a warm machine). The level Ultra of “Light detail” lifts the cap to all of 4K for the strong card of the friend (about 4.5 times the work: 19 ms against 4 on this Mac).
- `js/core/pace.js` learns the rate of the screen in the menu and lowers the sharpness when turns are missed. The sharpness changes only the pictures inside, never the canvas: a new canvas size stops the game for some 50 ms, so it changes only with the window, the place or the settings.
- Anything blurred or big over the picture in CSS needs a layer of its own (`#pain`: repainting it cost 20-60 ms a frame).
- Never leave out `invalidateFramebuffer`. Check with `tools/measure.mjs`, on a quiet machine, old and new in turns: the Mac varies by up to 30 % within hours.

## Sites (`gl-site.js`, `glsl-*.js`, `js/plant.js`)
- The light of a building is path traced once per page load, in small pieces while its button in the menu has the focus (`js/bake.js`; the search tree and the sheet of all surfaces are in `js/core/site-trace.js`); whoever starts at once gets a rough version that turns into the good one within some seconds. Lamps: `js/core/site-light.js`.
- Live: shadows of people and loose cover, sun or moon, flashlight, up to three shots, blasts or rockets at a time (`SPOTS`), and from high detail on one mirror ray per place on wet floors within 17 m (`glsl-mirror.js`).
- No denoiser and nothing that carries over from the last frame: it would smear the aiming.
- The puddles of the mirror repeat the formula of material 6 in `glsl.js`: change both.
- The rule is not "no dark places" but "an enemy can be read against what is behind them at every hiding place" (`tests/light.test.mjs`, `tests/seen.mjs`); on the dark map only with the highlight or the flashlight. Visors and outlines glow the same all the time, so they never warn of a shot.
- With “Enemy highlight” off (T-536, the owner's wish) nothing on an enemy shines by itself, the reticle does not turn yellow on one, and in the dark they can be missed.
- Fixed views of a site and their frame times: `tools/look.mjs`.

## Photographs, sharpness, horizon, wind (2026-12-26, asked for by the owner)
Only a place whose dress asks for them has them (`stuffs`, `grade.crisp`, `out.back`, `wind`); the older ones look and cost what they did.
- **Materials**: `js/stuffs.js` lays photographs (CC0, `stuffs/`, sources in `stuffs/CREDITS.md`) over the painted materials. A sheet holds how a place differs from the middle colour of the whole, so the colours of the dress and the traced light stay right. Joints, stains, puddles come from the building as before. Each panel and slab takes its own piece of the sheet, or it would repeat. A new set: unpack its 1K-JPG, a line in `SHEETS`, `node tools/stuffs.mjs DIR`. Costs no measurable time: two reads in place of the painted noise.
- **Sharpness**: `crisp()` in the last pass gives back what enlarging takes, more of it the more the picture is enlarged, never beyond the neighbours, so no halos. 0.1 ms.
- **Horizon**: `tools/backdrop.mjs` cuts the land out of a panorama and makes its sky clear; `glsl-upland.js` sets it behind the near slopes. Cheaper by 0.5 to 1.6 ms than the ranges it drew before.
- **Wind**: shadows of clouds (`passing()`), mist on the horizon, a ripple in what hangs on the bones of a coat (`uWind`). The shadow pass of people gets the same wind, or a figure close to the camera would show holes.
- Until the pictures are there, or when they do not come, the painted materials stand; the menu waits for them (`whole`). 5 MB in all, which a friend loads through the tunnel once.
- Compare in one page, switched on and off in turn: with something else on the card a view of 7.3 ms was measured as 9.7.

## When the picture is lost
- The friend plays on Windows, where Chrome draws through Direct3D 11. In the Freight Yard the page went white (2026-12-26, issue 3): the flakes read the shadow map of the moon in their vertex shader, which Direct3D cannot do (X4532). The program failed at its first draw and Chrome gave up the whole card. Shadow maps are read only in fragment shaders; `tests/shaders.test.mjs` checks it, because the Mac draws such a shader without a word.
- A lost picture is made anew when the browser gives the card back (`webglcontextrestored` in `js/main.js`). If it has not after 3 s, the page offers a reload, which leads back to the friend. `tests/lost.test.mjs`.

## Older places (`?old`, own shaders `js/gl.js`, `js/glsl.js`)
`js/core/lamps.js` hangs the lamps, opens roofs and computes the bounced light into a grid of points; up to 10 lamps and the sun have real-time shadow maps. Numbers in `LIGHT`. Nobody may hide in the dark there (tested); a red alarm room keeps one cold lamp because the enemies wear red; muzzle flashes stay weak enough to aim through.
