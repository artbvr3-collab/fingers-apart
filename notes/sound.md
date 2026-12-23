# Sound

Sound (2026-12-24, T-533, a trial the owner judges by ear): the sounds were all synthesised (`js/audio.js`); guns, their reloads, the frag and a quiet hall of the factory now also come from files (`js/samples.js`, `sounds/*.flac`, about 2 MB), and the setting “Sampled guns” switches back to the old ones to compare. The files are made on this Mac by Stable Audio 3 small-sfx: `tools/sounds.py`, prompts, seeds and cuts in `tools/sounds.json`; the model lives in `~/.local/share/stable-audio-3` (2 GB, may be deleted, the game does not need it). Lessons: one event per prompt, “a single … instant sharp crack”; lists of actions and falling brass give noise. A reload is three files, the last one plays on `loaded`, so the gun snaps shut when it can fire; whatever breaks the reload off cuts them. The hall must have no knocks: they would pass for an enemy. The owner's verdict on the first round: much better, but flat, no echo; reloads are fine. So since the second round a shot is layered (`layers`: dry hit, echo of a hall, lows), stereo, with 0.7 to 1.6 s of tail; shots and frags have a louder way of their own in `audio.js` with a slower limiter and a soft ceiling, and in a burst every shot pushes the echo of the one before down (`line`). Balance is measured with `tools/loud.mjs`, not heard: the Anvil stays above a Stitcher burst. A sound still has no direction, and nobody has footsteps (steps of enemies would warn, which the owner does not want).

## State on 2026-12-24
Done and accepted: Anvil, Stitcher, both reloads, frag, hall of the factory. Last wish, done: shots of enemies fill the room, distance makes them duller rather than quiet (`foeShot` in `REAL`, `js/audio.js`); the owner has not heard that one yet. The game's own repo: the sound tools were run here once after the move and work.

## What is left
Still synthesised, all in `SOUND` of `js/audio.js`:
- movement: `jump` `land` `roll` `slide` `crouch` `stand` `shoulder`
- guns: `empty` `swap` `foeReload` (it carries only `far`, no weapon)
- grenades and items: `draw` `stow` `toss` `clink` (`v` speed, `item` 4 is smoke) `hiss` (smoke) `healStart`
- hits and place: `hurt` `crack` (shield, `own` or of an enemy) `whiz` `open` (gates of an area), and `boom` of the duel

Stay synthesised: signals of the interface (`call` `verdict` `warn` `pickup` `healed` `healStop` `healNo` `wheel` `wheelPick` `kill` `end` and the like) and the knock of a hit (`knock`). No footsteps.

How to add one:
1. A prompt in `tools/sounds.json`; `tools/sounds.py takes DIR name` makes 10 takes and prints rise, ring and hits. Choose a short rise and one hit; a ring as long as the clip means noise, so reword it. A spectrogram (ffmpeg `showspectrumpic`) shows the rest.
2. `picks`, `length`, `fade`, `level`, then `make name`.
3. The name and number of takes in `TAKES` (`js/samples.js`), the event in `REAL` (`js/audio.js`). Often repeated ones need 3 or 4 takes. A missing file falls back to the synthesised sound.
4. Balance: add the event to the cases of `tools/loud.mjs`. These sounds belong well under the guns; the level of the reloads is a good measure.
5. The page test “sound files” in `tests/page.test.mjs` loads every file.

Direction: `foeShot` and `foeReload` in `js/modes/fight.js` would have to carry the place of the shooter (`at`), and `Samples.hit` a panner; the listener turns with the camera.

How the owner works: listens and describes in plain words, wants short rounds and no long test runs. Claude cannot hear, only measure: say so. Generating takes seconds; cutting and balance take the time.
