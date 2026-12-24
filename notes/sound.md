# Sound

Sound (2026-12-24, T-533, a trial the owner judges by ear): the sounds were all synthesised (`js/audio.js`); everything physical and a quiet hall of the factory now also come from files (`js/samples.js`, `sounds/*.flac`, about 3 MB), and the setting “New sounds” switches back to the old ones to compare. The files are made on this Mac by Stable Audio 3 small-sfx: `tools/sounds.py`, prompts, seeds and cuts in `tools/sounds.json`; the model lives in `~/.local/share/stable-audio-3` (2 GB, may be deleted, the game does not need it). Lessons: one event per prompt, “a single … instant sharp crack”; lists of actions and falling brass give noise. A reload is three files, the last one plays on `loaded`, so the gun snaps shut when it can fire; whatever breaks the reload off cuts them. The hall must have no knocks: they would pass for an enemy. The owner's verdict on the first round: much better, but flat, no echo; reloads are fine. So since the second round a shot is layered (`layers`: dry hit, echo of a hall, lows), stereo, with 0.7 to 1.6 s of tail; shots and frags have a louder way of their own in `audio.js` with a slower limiter and a soft ceiling, and in a burst every shot pushes the echo of the one before down (`line`). Balance is measured with `tools/loud.mjs`, not heard: the Anvil stays above a Stitcher burst. A sound still has no direction, and nobody has footsteps (steps of enemies would warn, which the owner does not want).

## State on 2026-12-24
Accepted by the owner: guns, reloads, frag, hall. Made since, not heard by the owner yet: shots of enemies that fill the room (`foeShot`), all other physical sounds from files (moves, empty, swap, reload of an enemy, grenades, smoke, healing, wounds, shield, whiz, gate, `boom`), and new hits and kills. The setting is now called “New sounds” (id `real`); off brings back every old sound, hits included.

The Anvil was made anew after ARC Raiders (`notes/anvil.md`), not heard by the owner yet: a dry crack, the boom 21 ms later, a flat echo. The layers are still our own files; `tones` and `course` in `tools/sounds.json` bend their mix to the measured bands and loudness. Its hit comes .185 s after the shot instead of .055, the hammer clicks at .87 s, and the reload is heard round by round.

## Hits and kills
Asked for by the owner: satisfying sounds for a hit, a head and a kill, like the kill sound of Apex and the signal fire over a downed raider in ARC Raiders. Three sets in `js/hits.js`, chosen with the setting “Hit sounds” (id `hits`), which plays a set when it is moved: Punch (default; files `flesh`, `plate`, `helmet` and low bells), Arcade (ticks that climb in a burst, notes upwards), Signal (soft taps, glass, a call sign with echo). It is an audition: when the owner has chosen, drop the other sets and the setting. In all of them body, shield, head and kill are told apart; `shield` is in the `shot` event (the shield before the bullet), `head` in `kill`. They start 25 ms behind a Stitcher shot and 55 ms behind an Anvil, whose crack would cover them.
A kill of a person also fires a signal rocket (`js/flares.js`): .16 s after the kill it climbs to the ceiling (6.5 m at most), bursts and glows for 1.5 s. Picture only; its light comes last in the list of flashes, so it never takes the place of a shot or a blast. Three at once cost less than the noise of the measurement (about 0.2 ms). `tools/strip.mjs OUT.png factory/dock kill=1 fire=0 look=-12,3 step=150` shows it. The sound leaves with it: `ROCKET` in `audio.js` is `LEAVE` in `flares.js`.

## What is left
Stay synthesised: signals of the interface (`call` `verdict` `warn` `pickup` `healed` `healStop` `healNo` `wheel` `wheelPick` `end` and the like). No footsteps. Open: the owner's choice of a set, and direction (below) if they want it.

How to add one:
1. A prompt in `tools/sounds.json`; `tools/sounds.py takes DIR name` makes 10 takes and prints rise, ring and hits. Choose a short rise and one hit; a ring as long as the clip means noise, so reword it. Whole `seconds` only: 1.5 and 2.5 gave pure noise with every prompt. A spectrogram (ffmpeg `showspectrumpic`) shows the rest.
2. `picks`, `length`, `fade`, `level` (`above`: cuts the rumble below so many Hz, for cloth), then `make name`.
3. The name and number of takes in `TAKES` (`js/samples.js`), the event in `REAL` (`js/audio.js`). Often repeated ones need 3 or 4 takes. A missing file falls back to the synthesised sound.
4. Balance: add the event to the cases of `tools/loud.mjs`; `tools/loud.mjs hit` measures only names with “hit” in them, hits with the shot muted. These sounds belong well under the guns; the level of the reloads is a good measure.
5. The page test “sound files” in `tests/page.test.mjs` loads every file.

Direction: `foeShot` and `foeReload` in `js/modes/fight.js` would have to carry the place of the shooter (`at`), and `Samples.hit` a panner; the listener turns with the camera.

How the owner works: listens and describes in plain words, wants short rounds and no long test runs. Claude cannot hear, only measure: say so. Generating takes seconds; cutting and balance take the time.
