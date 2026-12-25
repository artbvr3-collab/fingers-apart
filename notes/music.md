# Music

Asked for by the owner on 2026-12-25: ambient and fight music made with Google Gemini, built so that it can be cut, looped and switched. Not judged by the owner yet; Claude cannot hear it, only measure.

## The pieces
Seven loops in `sounds/music/*.ogg` (Opus, 1.1 to 1.3 MB each), all D minor, all equally loud in the file (mean .1); how loud they are in the game is `SETS` in `js/music.js`.
- `calm`, `tense`, `fight`: one piece in three states, 120 BPM, 40 bars, 80 s. `tense` is `fight` with the drums taken out by the model on the same timeline (measured: within .04 ms of each other), `calm` a quiet version made from `tense`. They run side by side all the time and only one is heard.
- `boss`: the walking crane, 150 BPM, 48 bars. `menu`: 60 BPM, 18 bars.
- `duel`, `siege`: the contests for two (`notes/bouts.md`), 120 BPM, 40 bars each, each a set of its own.

## When which plays
`js/core/mood.js` picks, `sing` in `js/main.js` asks every frame. A shot of an enemy within 40 m, a wound or an own hit is a fight; 8 s with nothing new and it is tense, 26 s more and it is calm; the calm piece plays 160 s and rests 90 s. An alarm makes it tense.
- It never tells what the player cannot know: an enemy who has noticed them and holds his fire changes nothing.
- No music in the exercises, on the range and in two against each other (there one listens for steps), but for the contests, which ask for a piece between the duels and while the drill runs (`song`). A pause muffles it, a hidden tab silences it. A mode may ask for a piece of its own with `theme` (the yard does for the crane).
- A fight breaks in on a half bar (1 s at most), all else comes and goes slowly from the next bar on. Another set waits until it is loaded and then for a bar of the old one. Only one set is decoded at a time: `run` takes about 93 MB of memory.
- The music goes past the limiter of the sounds, so that neither pumps the other. At volume .5 and music .5 it is about .005 calm, .010 tense, .022 fight, .027 boss and menu; an enemy's step at 10 m is .010, a burst .11.

## How it is made
`tools/music.py ask NAME` sends the prompt of `tools/music.json` to Lyria 4 (Gemini API, $0.10 a request, no free tier, a blocked request is not billed; at most 15 requests in all, counted in `.music/requests`). The key: `.env.example`, `secrets.py sync`. The takes stay in `.music/`, not in git: they cannot be made again exactly, there is no seed.
- What works in a prompt: "Exactly 120 BPM, strict machine-steady tempo", "no intro, no build-up, no ending, no fade-out", "the same 8-bar phrase repeats". The tempo came out exact in every rhythmic piece.
- `from` changes an earlier take on its own timeline: "remove all drums" worked, "isolate the pad" was refused as recitation, "rework into a quiet ambient version" worked.
- `tools/music.py cut` (any Python with numpy) cuts whole bars. The seam lies 40 ms before a beat, or is a crossfade of some seconds in the pieces without a beat; the length is one where the bars before and after the seam are alike. Knocks in `calm` are ducked (`soft`), because a knock would pass for an enemy.
- A changed length or tempo goes into `SETS` as well (`tests/music.test.mjs` compares them).
- Everything Lyria makes carries an inaudible watermark (SynthID).
