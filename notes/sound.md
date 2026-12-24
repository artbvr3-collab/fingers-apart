# Sound

Sound (2026-12-24, T-533, a trial the owner judges by ear): the sounds were all synthesised (`js/audio.js`); everything physical and a quiet hall of the factory now also come from files (`js/samples.js`, `sounds/*.flac`, about 3 MB), and the setting “New sounds” switches back to the old ones to compare. The files are made on this Mac by Stable Audio 3 small-sfx: `tools/sounds.py`, prompts, seeds and cuts in `tools/sounds.json`; the model lives in `~/.local/share/stable-audio-3` (2 GB, may be deleted, the game does not need it). Lessons: one event per prompt, “a single … instant sharp crack”; lists of actions and falling brass give noise. A reload is three files, the last one plays on `loaded`, so the gun snaps shut when it can fire; whatever breaks the reload off cuts them. The hall must have no knocks: they would pass for an enemy. The owner's verdict on the first round: much better, but flat, no echo; reloads are fine. So since the second round a shot is layered (`layers`: dry hit, echo of a hall, lows), stereo, with 0.7 to 1.6 s of tail; shots and frags have a louder way of their own in `audio.js` with a slower limiter and a soft ceiling, and in a burst every shot pushes the echo of the one before down (`line`). Balance is measured with `tools/loud.mjs`, not heard: the Anvil stays above a Stitcher burst.

## State on 2026-12-24
Accepted by the owner: guns, reloads, frag, hall. Made since, not heard by the owner yet: shots of enemies that fill the room (`foeShot`), all other physical sounds from files (moves, empty, swap, reload of an enemy, grenades, smoke, healing, wounds, shield, whiz, gate, `boom`). The setting is now called “New sounds” (id `real`); off brings back every old sound, hits included.

The Anvil was made anew after ARC Raiders (`notes/anvil.md`), not heard by the owner yet: a dry crack, the boom 21 ms later, a flat echo. The layers are still our own files; `tones` and `course` in `tools/sounds.json` bend their mix to the measured bands and loudness. Its hit comes .185 s after the shot instead of .055, the hammer clicks at .87 s, and the reload is heard round by round.

## Hits and kills
Three sets of hit and kill sounds (Punch, Arcade, Signal) were on trial; the owner liked none of them (2026-12-24) and asked for less: only the shot in the head is heard, and the signal rocket tells that somebody is down. So a body and a shield are silent (reticle and sparks show them), there is no tune for a kill, a ball pops without a note, and the setting “Hit sounds” is gone. With “New sounds” off everything old is still there.
- The head (`head`, 3 takes, .16 s; `struck` in `js/audio.js`): a short hard blow on steel with a crunch, no ringing, higher than the shots, plus a dull knock under it. It comes 25 ms behind a Stitcher shot and 185 ms behind an Anvil; the echo of the own shot steps back for it (`aside`). By itself it is .09 loud, a Stitcher shot .13. Not heard by the owner yet.
- The rocket: `flare` (pop and rise) and `burn` (sizzling, 3.9 s), from the place where it burns. After a head shot it leaves .16 s later (`leave` in `js/core/flare.js`), so that the two sounds do not cover each other.

## The signal rocket
Asked for by the owner on 2026-12-24: it should fly like a thing and light everything red. `js/core/flare.js` is its way (shot up a little askew at 13 m/s, slowed by the air, bounces off ceilings, walls and glass, a parachute opens where it turns to fall, it sinks at about 1.5 m/s and burns for 4 s, on the floor if need be), `js/flares.js` the picture. Only the brightest one gives light (`LIGHT`), with shadows of everybody, and `chosen` keeps a place for it, so that shots do not make the hall flicker; that is why `SPOTS` is 5 now. The lens of its shadow looks down: what is higher than the rocket gets 12 % of the light without a shadow, so a little may come through a wall up there. The older places have no such shadows and keep a small light.
Cost at 4K, same views in turns, mean and 99 %: press hall 5.0 to 5.7 and 6.4 to 6.9 ms without, 5.7 to 6.0 and 8.6 to 8.7 with; firing as well 5.9 to 6.1 and 8.6 to 8.9; the forest of the Cistern 4.8 to 5.4 and 5.5 to 7.0 without, 5.5 and 7.0 to 7.1 with. To look: `tools/strip.mjs OUT.png factory/dock kill=1 fire=0 look=0,6 step=300 crop=0,0,1,1`; `~k` in `tools/look.mjs`.

## From which side
Since 2026-12-24 (asked for by the owner) shots, reloads and near misses of enemies and the rocket come from their side: events carry `at`, `js/ears.js` makes a way for each sound: the far ear hears it up to .63 ms later, quieter and duller, what is behind is duller for both, straight above has no side. It follows when the player turns meanwhile (`listen`, every frame). Made by hand instead of with the panner of the browser, so it works on speakers and headphones and can be measured (`tests/flare.test.mjs`, `tests/page.test.mjs`). Walls do not muffle anything. Own sounds, grenades and signals have no side.

## Footsteps
Asked for by the owner on 2026-12-24 (T-544): for the player and the enemies, spreading simply, as in Counter-Strike, with a sound for every floor. Until then nobody had any, because steps of enemies warn; that is wanted now. `js/steps.js`:
- Heard is whoever goes faster than 1.9 m/s (`STEP.hush`): a jog and a sprint. Silent: crouched, aiming, healing, a stick pushed less than two thirds, enemies who are calm or sneak at the lower levels.
- Up to 20 m (`STEP.far`), evenly quieter until there (`carry`), duller with distance, from their side. Walls and floors muffle nothing, so somebody a storey higher is heard as well.
- The moment is the one in which the picture puts a foot down (`feet` of the gait in `figure.js`), so sound and leg cannot drift apart.
- The floor comes from the material that is drawn (`look` of the dress): concrete, tile (also polished floors), metal (plates, all stairs, most things to climb on), wood, snow. A new material of `glsl.js` needs a line in `MATTER`, a new thing of wood or stone one in `THINGS`.
- The owner chose the concrete out of eight (2026-12-24) and liked the other four at once. With sand in it, it sounded like straw; with a hollow middle at 250 to 650 Hz, like wood. Concrete does not ring: `eq` takes that middle out, a dry slap of the sole goes on top.
- Five takes for each. Tile, metal and wood have a second, bright layer: the model makes steps dull, and without highs neither the floor nor the side can be told. `mono` in a recipe mixes the layers down to one channel.
- Own steps are quieter than those of the others (`tread` in `js/audio.js`), so that they do not cover them. At volume .5: own about .007, an enemy .019 at 3 m, .010 at 10 m, .003 at 16 m, a burst .11. Measured, not heard.
- Only sound: enemies hear a sprint 5 m away, as before (`HEAR.run`), and nothing of a jog.

## What is left
Stay synthesised: signals of the interface (`call` `verdict` `warn` `pickup` `healed` `healStop` `healNo` `wheel` `wheelPick` `end` and the like).

How to add one:
1. A prompt in `tools/sounds.json`; `tools/sounds.py takes DIR name` makes 10 takes and prints rise, ring and hits. Choose a short rise and one hit; a ring as long as the clip means noise, so reword it. Whole `seconds` only: 1.5 and 2.5 gave pure noise with every prompt. A spectrogram (ffmpeg `showspectrumpic`) shows the rest.
2. `picks`, `length`, `fade`, `level` (`above`: cuts the rumble below so many Hz, for cloth), then `make name`.
3. The name and number of takes in `TAKES` (`js/samples.js`), the event in `REAL` (`js/audio.js`). Often repeated ones need 3 or 4 takes. A missing file falls back to the synthesised sound.
4. Balance: add the event to the cases of `tools/loud.mjs`; `tools/loud.mjs hit` measures only names with “hit” in them, a head with the shot muted. These sounds belong well under the guns; the level of the reloads is a good measure.
5. The page test “sound files” in `tests/page.test.mjs` loads every file.

How the owner works: listens and describes in plain words, wants short rounds and no long test runs. Claude cannot hear, only measure: say so. Generating takes seconds; cutting and balance take the time.
