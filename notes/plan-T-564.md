# T-564: the second level, played blind (brief for a long run on its own)

This brief is open to the owner: it says how good the level has to be and how that is checked, never what is in it. **Theme, place, puzzle and boss are chosen by the run** and stay with it (`## Silence`).
Read first: `SOUL.md`, `AGENTS.md`, `notes/levels.md` (above all "What the first play taught" and the rules of level design), `notes/yard.md`, `notes/big.md`, `notes/together.md`, `notes/enemies.md`, `notes/hook.md`, `notes/light.md`.

## What the owner wants
One run, and then he and his friend open a lobby, start the level and play a **finished game**: painted, lit, with sounds, a puzzle, enemies that are dangerous, and a boss as good as the walking crane but new. They know nothing about it.
They have finished Elden Ring and the like: hard, never by a crowd, and every knockdown is one's own fault. When two ways are possible, take the one that is more fun to play, not the one that is easier to test.

**A grey map, a level without its boss or one that nobody has looked at is not a result.** The first run stopped after an hour with most of the budget left, because every box was ticked. This one is not done when it works, but when a fresh pair
of eyes finds nothing serious any more (step 8).

## Silence
Two people play this blind. Nothing about what is in the level goes into: messages in the chat, titles and descriptions of subagents, commit messages, `TASKS.md`, `SOUL.md`, the open notes, names of tests that are printed, the menu, the report.
- Allowed everywhere: its name (a plain name of a place that gives nothing away), its length, for how many, numbers of checks, frame times, which step is done.
- Everything else goes into `notes/sealed/T-564.md`: passport, plan, locks, enemies, boss, decisions, state of the run, what is missing. Its first line warns the owner not to open it. Subagents get their task from there: they are told to read a section of it.
- Pictures go into the scratchpad and are looked at there; none is sent to the owner. Commits say things like `Level two: step 4, enemies (T-564)`.
- Hints exist in the game, on request only, as in the yard.
- If something must be asked or reported that would give a thing away, say only that it exists and in which section of the sealed file it stands.

## The level
- For two from the lobby, for one with noclip to look around; one to two hours with knockdowns and time spent puzzled, never more than three. By the times of the chats the yard took them less than an hour, half of what was meant.
- World: forgotten automation (`levels.md`). Everything else is free, but **unlike the yard**: another kind of place, another main mechanic, another way of moving through it, another light and other colours, another boss. No crane, no containers, no power
  lines of which two can be on, no snow. The hook may be there, found again, or something else may take its place.
- One main mechanic, met in peace, under fire, and to open the armour of the boss. One mechanic nobody has been told of is welcome.

### Its shape (rules 15 and 16; the owner: "it felt like we came to a square and run about on it")
Checked by a script on the plan, before anything is painted; the numbers go into the sealed file:
- The outline covers at most 65 % of the rectangle around it, and no place touches all the others.
- 4,500 to 6,500 m² to walk on, all floors together; no single open space above 15 % of it, and none above 350 m² that nothing divides (height, water, a machine, a drop).
- The main way changes its floor at least eight times, uses at least three heights, and crosses over or under itself at least three times.
- At least two places are changed by the players for good, so that the way back through them is another one.
- No line without cover above 35 m, except one that is made for it.
Walls are axis-aligned boxes: the shape comes from outline, height, narrow and wide, over and under; slanted and round things are only drawn (and then as big as what is solid). The light grid ends about 10 m above the ground and frame time is the limit: check
both before going higher or deeper than the yard.

### Its enemies (the owner: "gone in a millisecond", "two or three more kinds, not twice as many")
- **14 to 18 people** in crews of two or three, at most three in an area; health, shield and guns equal for all people, as ever. Harder by place, by working together, by aim and by damage.
- **At least four kinds that ask for something different**, besides the plain shooter: the **cutter** (drives people out of cover), the **repairer** (gets machines up again, so it goes first), a **shield bearer** (ordinary health, a plate in front that stops
  bullets: go round, or use baton, grenade or whatever the place offers), and **one new** that nobody has been told of. The loader and the watcher may come back, never as the only idea of a fight.
- Each is met alone or in peace first, then together with others. No two fights of the level are the same task.
- Machines are not people, their health is free: none dies in one opening. After a set share of damage the opening shuts, so two players need at least two, and something else goes on meanwhile.
- People are awake when the fight starts or wake each other within a second; whoever loses a partner does not stand there; a fight has a second direction from which somebody comes, which could be seen or heard before.

### Its boss
A new idea on the known pattern: the place itself takes his armour, he changes the rules of the place, then a plain fight. Both players have something to do in every phase. Machine, sculpted in code, stiff parts, no toy proportions; how it moves is
worth as much as how it fights: the gait of the walking crane was the best thing of the first level. Every heavy attack is told by movement and sound. After him the way on is plain (rule 18).

## Checks this run has to build, because they were missing
Each one first proves that it finds a known fault; a check that has never been red does not count.
1. **Fights, one by one** (`tests/bench-*.mjs` or the like, in the engine, no browser). Two pretend players with human limits: .25 s to react, a third to a half of their shots hit, they take cover, heal, help each other up. Every fight over 20 seeds:
   it lasts 40 s to 4 min; in 9 of 10 runs the enemies hit somebody before the first of them is down; in at least half of the runs somebody is knocked down or loses more than 60 % of health and shield; the pair wins 50 to 90 % of the runs.
   Known fault: the warehouse crew and the loader of the Freight Yard must come out as too easy. The bounds are our guesses: if the yard's boss, which the owner likes, fails them, correct the bounds and write down why.
2. **Holes and naked faces** (`tools/holes.mjs` or the like, in Chrome). From every place where one can stand, and before every wall on both sides, compare what is solid (`cast` in `js/core/world.js`) with what is drawn (a pass that writes depth, or what the
   picture is made of): solid but not drawn, drawn but not solid, a surface without a material of its own. Known fault: take the fix of commit 45ee3e1 out in a scratch copy; the gap along the outer walls of the yard has to be found.
3. **Pictures of the whole way**, not of chosen places: one every 3 m along the route of the two walkers, ahead, back and up; each wall from outside and inside, near and far; roof edges, corners, stairs from below; every state of what can be
   switched; the boss in each phase; the place after him. Put together on sheets, and **every sheet is looked at**.
   Known fault: the same gap of the yard has to be plain to see on its sheets.
4. **A blind tester**: a fresh subagent that may not read the repo. It gets a tool with which it sees the picture and the words on the screen and can go, look, use, shoot and ask for a hint. It says what it believes it has to do at each lock, what looks usable and
   is not, and where it does not know where to go. Its aim may be helped, its understanding may not.
   Known fault: in the yard it has to stumble over the lit lever that does nothing yet, as both players did.

## Order of work: each step committed, tests that it touches green
1. **Choice.** Five passports, each with an outline and the way through it. A fresh subagent that has read about the older maps names for each what it is too much like and what one would tell a friend about it. Take the best one, not the first.
2. **Ground.** What the yard has and the second level needs (record, doors, hook, puppets, film, being helped up, saving, console) becomes common code; the yard plays as before and its tests stay green. No second copy of the yard mode.
3. **Grey map** for two, start to exit, all states tested as in `tests/yard-states.test.mjs`; the script for the shape; the rules of level design 1 to 18 one by one. Whatever breaks one goes back to the plan.
4. **Enemies** and check 1. A fight that is too easy is built anew (place, directions, who is in it) before aim and damage are turned.
5. **Puzzle under fire, and the boss.** The fight with him goes through check 1 as well, phase by phase.
6. **Looks, light, sound**: every place with a colour, a silhouette and one thing nobody else has; what happened here, told by the place and by sheets of paper; new sounds from the local model (`AGENTS.md`), nothing downloaded; music from what is there.
7. **Two pages in Chrome** play it from the lobby to the end, one reloads on the way; a late line that loses packets; frame times.
8. **Rounds of polish, at least three.** Each round: checks 1 to 4 on the state as it is, then a fresh subagent as critic, who has built nothing, gets the sheets, the numbers and the owner's words above, and lists what is wrong, worst first.
   Mend everything serious, then take **all** pictures again. After three rounds the run is over when a critic finds nothing serious; after six in any case, with what is left in the report. Serious is: a hole or a missing surface, a place that
   looks unfinished or empty, a fight outside its bounds, a lock the blind tester does not understand with hints, anything that could stop a run.

If the limits end the run early: the level stays whole. Better one place or one kind of enemy less than something unfinished on the way.

## Rules for the run
- Skill `oneshot`: no questions, sane defaults, one line each in the report (in the sealed file, if it gives something away). A step that is refused is left out and reported.
- This folder, `main`, small commits; everything additive: the older maps draw and play as before, their tests stay green. No push, no `TASKS.md`: that comes after the owner's «ок». `VERSION` in `js/together.js` goes up. An entry in `js/core/catalogue.js`: only length and number of players.
- One main agent decides and looks at pictures itself; `coder` for bounded pieces with files of their own, `reviewer` is not needed. Never more than three test files with Chrome at once; never measure while tests run; whatever starts Chrome or a server goes through `tools/chrome.mjs`.
- The friend plays on Windows through Direct3D, which cannot be tried here. New shaders keep to "When the picture is lost" in `notes/light.md`, above all no shadow map in a vertex shader; the report names what is new.
- Frame time: the worst view under 10 ms at 1920x1080.
- Console on this level as in the yard: `noclip`, `step N`, `foes off`, `foes aim N`, `foes damage N`. It is played for the first time without anybody knowing how hard it is, so these have to work for both during a run.
- **Limits** (`get_usage`): every step is committed before the next one begins and has its line in the sealed file. At 85 % of the five-hour limit commit, then set **one** one-time scheduled task for five minutes after `resetsAt`: it looks at this session by its id
  (`get_session` with "self" gives it) and, if it is not working, sends it "Go on with the goal". It changes no files. At 98 % of the weekly limit stop with a clean, playable state and write the report.

## Done when
1. Steps 1 to 7 are committed, and at least three rounds of step 8 are done, the last critic without a serious finding (or six rounds).
2. Two pages of Chrome play it from the lobby to the end; every state has a way to the end and none goes round the puzzle.
3. The four checks have each found their known fault, and pass on the level; every sheet of the last state was looked at.
4. The tests of the older maps and of the yard pass, the worst view is under 10 ms, `git status` is clean.
5. The report, in Russian and without a word about what is in the level: name, how to start it, how long it should take, the numbers of the checks, commands for noclip and difficulty, what is not done (or: how many points stand in the sealed file), what the friend on Windows should try first.

## The prompt that starts it
In a new chat in this folder. It is in `notes/prompt-T-564.txt`, so that it can be copied whole.

## After they have played
What they say becomes rules in `levels.md`; the sealed file moves to the open notes; numbers of the checks are held against what the two felt, and the bounds are corrected.
