# Menu, full screen, start of the sound

The owner on 2026-12-25: there are so many modes and maps by now that nobody remembers what is in the game; whoever opens it after a long time should see where to press.

## Where everything is
- **First screen**: three things one can come for, each with what is in it (`WAYS`): Play alone, Play with a friend, Training. Below them Settings, Gamepad and buttons, Past results, Full screen. Whoever has never seen the check of the gamepad gets it on top.
- **Play alone** (`solo`): the four buildings, then the big maps (Freight Yard, Grey Field); below them difficulty, both guns, character. With `?old` the older buildings too.
- **Play with a friend** (`friend`): open a lobby, or type a password; beside it what two can play and which contest is on which map. In the **lobby** the maps stand in groups with their contest beside the name; LB and RB go from the maps to the rules, because on a rule left and right change it. A rule that means nothing on the chosen map is dim (`on` and `fight` in `RULES`).
- **Training** (`training`): shooting range, warm-up, balls, one skill at a time. There is no “Other modes” any more.
- Everything has a line on what it is, for how many, and how it went the last time or “not played yet”. The words are in `js/core/catalogue.js`, usually the `text` of the plan. **A new map or mode needs an entry there**, `tests/catalogue.test.mjs` says so. About a level that is played blind only its length and for how many.
- The pause says what is being played and what it is about, and shows the buttons. After a run: once more, other maps or drills, main menu; B is one step back everywhere.
- Tests: `tests/catalogue.test.mjs`, `tests/menu.test.mjs` (walks every screen with the arrows and fails if something cannot be reached).

## How it looks and works (2026-12-24)
- Background: the chosen building with the player in it, in the chosen character (`js/stage.js`: one view of each building, `SHOTS`). One still frame, like every menu. Until the light of the building is traced
  (4 to 8 s after the page was opened, about 4 s for every other building) a photograph of the same view stands there (`backs/*.jpg`), then the building comes in softly over it. After a change of a building, its light or its view:
  `node tools/backs.mjs`. A soft lamp beside the camera (`eng.lamp`, `lights` of `scene.draw`) shows the figure in the dark places.
- Look: signs of a building at night, dark enamel and pale letters, yellow only for what is chosen now. The names are the big thing, their line of text is always there.
- The pad goes by what is where on the screen (`beside` in `js/ui.js`): up and down to the nearest row, in the own column as long as there is something in it, left and right along the row.
- Settings: blocks Game, Character and guns, Gamepad, Reticle, Picture, Sound, each with a line on what is in it (`BLOCKS` and `block` in `js/core/settings.js`); LB and RB turn them, or left and right on their names. The hint of the chosen line stands beside the lines, “Reset to defaults” only counts for the open block.
- Full screen (`js/full.js`, setting `full`, on): browsers open it only right after a press. The first click, key or, in Chrome, button of the pad does it. Chrome gives Esc to the game (keyboard lock): short pauses, held leaves; elsewhere Esc leaves and pauses.
  Whoever left is not pulled back in until the setting is touched or the page is loaded anew.
- Sound (`wake` in `js/audio.js`): made when the page is opened, so the files are loaded; every press tries to start it. Chrome counts a button of the pad as a press (`HasUserActivation` in its `navigator_gamepad.cc`), Safari is not known to:
  there the menu says after a moment that one click is needed. Tested with a real key in headless Chrome; a real pad cannot be pretended there.
- The page can be installed (`app.webmanifest`, `icon.png`): a window of its own, and by its documentation Chrome then lets sound start without any press.

## Gamepads
The DualSense works on the Mac. The GameSir G7 Pro over Bluetooth is unknown to Chrome (Android-style report) and is translated into the standard layout in `js/core/pads.js`; a new unknown pad gets an entry there. The owner confirmed the raw numbers and the translated game in Chrome (2026-12-23; the Xbox button sends nothing); its cable and dongle modes and Safari are untried.
