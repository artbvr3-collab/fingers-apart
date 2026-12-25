# Project rules

Read `SOUL.md` first. Global rules are in the global instructions (`~/ai-kit/core/AGENTS.md`); this file holds only what is specific to this project.

## Run and check
- The game: http://127.0.0.1:8819/ (launchd job `com.pr1ce.fingers-apart`, on demand; no process between visits is normal). A change of the game needs only a reload of the page. By hand: `python3 serve.py --port 8820`.
- After changing `serve.py`: `launchctl kill TERM gui/$(id -u)/com.pr1ce.fingers-apart` (the next request starts the new code). After editing the plist in `deploy/`: copy it to `~/Library/LaunchAgents/`, then `launchctl bootout gui/$(id -u)/com.pr1ce.fingers-apart; launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.pr1ce.fingers-apart.plist`.
- Tests: `node --test tests/*.test.mjs` (the page tests need Chrome and take about seven minutes, the light tests about one a site; run files side by side, but not more than three with Chrome at once, or they time out).
- A test or tool that is cut off (Ctrl+C, a timeout, `kill -9`) stops its own server and Chrome within a few seconds (`guard` in `tools/chrome.mjs`). Whatever starts a server or a browser goes through it.
- The Freight Yard: `node --test tests/yard-*.test.mjs` in parts (four with Chrome: page, together, light, finish; the last plays the whole level in real time, about four minutes, `SHOW=DIR` for progress and pictures). Two engines without a browser: `tests/yard-two.mjs`. Pictures of a state: `STEP=5 POWER=gates,crane FOES=1 node tools/look.mjs DIR freight/yardS`; the walking crane: `tools/strider.mjs`.
- The screens around the game: `node --test tests/menu.test.mjs` (Chrome, 20 s) and `tests/catalogue.test.mjs`; a new map or mode needs an entry in `js/core/catalogue.js`.
- Two players: `notes/together.md`; two pages in one Chrome: `tests/together.test.mjs`. `tools/share.py` makes the game public: only the owner starts it.
- A test file can be split with `--test-name-pattern` and its parts run side by side.
- Frame times: `node tools/measure.mjs track 15`. Never measure while tests run.
- Views of a map: `node tools/look.mjs DIR institute`; one shot frame by frame: `node tools/strip.mjs OUT.png factory/dock aim=1`; how enemies behave: `node tools/foes.mjs factory 4 4`; loudness: `node tools/loud.mjs`.
- A finished figure (rigged GLB in T-pose, Mixamo-like names) becomes a skin: `node tools/fit.mjs MODEL.glb people/NAME`, then an entry in `js/skins.js` and `js/core/settings.js`, its author in `people/CREDITS.md`. What a model needs before that (parts off, another helmet, joints, repainting) is a recipe in `tools/dress.mjs`.
- How the player stands, walks, runs and crouches, side by side: http://127.0.0.1:8819/people/gaits.html; a manner out of recordings: `node tools/moves.mjs js/strides.js NAME=FILE.bvh …`, then an entry in `js/moves.js` and `manner` in `js/skins.js`. A figure with a long coat: `node tools/coat.mjs people/NAME` once after fit.mjs.
- Sound files: `~/.local/share/stable-audio-3/optimized/mlx/.venv/bin/python tools/sounds.py make [name]` (`takes DIR [name]` for new takes to choose from).

## Conventions
- No libraries, no build step, no npm, no CDN: the page works offline. The server and tools use only the Python and Node standard libraries.
- All text of the game is English.
- `serve.py` serves only what `SERVED` lists; a new top-level folder the page needs goes in there.
