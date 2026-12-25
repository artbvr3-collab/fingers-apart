# Menu, full screen, start of the sound (2026-12-24)

The owner asked for a full screen, sound without a click of the mouse, a cleaner interface, another background and settings in blocks.

- Background: the chosen building with the player in it, in the chosen character (`js/stage.js`: one view of each building, `SHOTS`). One still frame, like every menu. Until the light of the building is traced
  (4 to 8 s after the page was opened, about 4 s for every other building) a photograph of the same view stands there (`backs/*.jpg`), then the building comes in softly over it. After a change of a building, its light or its view:
  `node tools/backs.mjs`. A soft lamp beside the camera (`eng.lamp`, `lights` of `scene.draw`) shows the figure in the dark places.
- Look: signs of a building at night, dark enamel and pale letters, yellow only for what is chosen now. The names of the buildings are the one big thing; only the chosen one has its line of text.
- The pad goes by what is where on the screen (`beside` in `js/ui.js`): up and down to the nearest row, left and right along it.
- Settings: blocks Game, Aim, Reticle, Picture, Sound (`BLOCKS` and `block` in `js/core/settings.js`); LB and RB turn them, or left and right on their names. The hint of the chosen line stands beside the lines, “Reset to defaults” only counts for the open block.
- Full screen (`js/full.js`, setting `full`, on): browsers open it only right after a press. The first click, key or, in Chrome, button of the pad does it. Chrome gives Esc to the game (keyboard lock): short pauses, held leaves; elsewhere Esc leaves and pauses.
  Whoever left is not pulled back in until the setting is touched or the page is loaded anew.
- Sound (`wake` in `js/audio.js`): made when the page is opened, so the files are loaded; every press tries to start it. Chrome counts a button of the pad as a press (`HasUserActivation` in its `navigator_gamepad.cc`), Safari is not known to:
  there the menu says after a moment that one click is needed. Tested with a real key in headless Chrome; a real pad cannot be pretended there.
- The page can be installed (`app.webmanifest`, `icon.png`): a window of its own, and by its documentation Chrome then lets sound start without any press.

## Gamepads
The DualSense works on the Mac. The GameSir G7 Pro over Bluetooth is unknown to Chrome (Android-style report) and is translated into the standard layout in `js/core/pads.js`; a new unknown pad gets an entry there. The owner confirmed the raw numbers and the translated game in Chrome (2026-12-23; the Xbox button sends nothing); its cable and dongle modes and Safari are untried.
