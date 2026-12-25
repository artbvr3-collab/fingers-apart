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

## When the picture is lost
- The friend plays on Windows (2026-12-26): in the Freight Yard Chrome said “Error compiling dynamic vertex executable”, lost the graphics card and left a white page. There WebGL runs on Direct3D 11, which makes a vertex program anew at the first draw if corners come as plain bytes. Only the people did (`slots` in `js/people.js`); now they are shares of 1 and the shader multiplies by 255. No new plain integers for `vertexAttribPointer`. Whether that was the whole cause is not proven: it cannot be tried on the Mac; a card that hangs from too much work (Ultra) can end in the same words.
- A lost picture is made anew when the browser gives the card back (`webglcontextrestored` in `js/main.js`). If it has not after 3 s, the page offers a reload, which leads back to the friend. `tests/lost.test.mjs`.

## Older places (`?old`, own shaders `js/gl.js`, `js/glsl.js`)
`js/core/lamps.js` hangs the lamps, opens roofs and computes the bounced light into a grid of points; up to 10 lamps and the sun have real-time shadow maps. Numbers in `LIGHT`. Nobody may hide in the dark there (tested); a red alarm room keeps one cold lamp because the enemies wear red; muzzle flashes stay weak enough to aim through.
