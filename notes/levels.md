# The big levels: their world, their machines, how one is built

Agreed with the owner on 2026-12-25 (T-552). The first level built by it is the Freight Yard (`notes/yard.md`); both played it on 2026-12-26, and what they said is under
"What the first play taught". What the big levels share: `notes/big.md`.
This file is open to the owner. **Nothing about a secret level ever goes in here**, not even the idea of one.

## The world: forgotten automation (the owner's choice of three)
- People left large industrial places in a hurry; the automation still follows its last order. What was worth something is still inside.
- The two players come for **one thing** per level. Foreign crews come for the same thing: these are the enemies with guns there are now.
- The place itself holds the thing: it lies under a load, under water, behind something that still runs. To get it one has to understand how the place
  works and interfere. That is the puzzle, and the boss is the answer to it.
- One main mechanic a level, met three times: in peace, under fire, and to break the armour of the boss.
- The shape is that of a metroidvania (owner, 2026-12-25: Dark Souls or Hollow Knight, only without bonfires): one connected place, one comes back to a door seen earlier once there is a way to open it.
- Goals to choose from: take it; start a dead place up, step by step; shut a place down, where every switch changes the map; carry a load out, one carries, the other covers.
- Rejected: quarantine (needs living models with animations, and such creatures ask for a crowd, which the owner does not want); a robbery (easiest, but all enemies alike and a boss who is only a thick man).

## The machines (the owner: all four; the yard gets the first two, the others come later)
They do not shoot. Each one breaks one habit of the player. One or two at a time, never a crowd. They belong to the place, so foreign crews are strangers to them too.
- **Loader**: rams. It hears or sees somebody, speeds up and drives straight on. Its front stops every shot; step aside at the last moment and it hits a wall,
  is stuck for about two seconds and shows its back. Whoever stands in its way is hit, foreign crews too. Drives people out of cover in the open.
- **Watcher**: hangs in plain view and sweeps a beam. A beam that rests on somebody for a second or two starts a siren, and whoever is near goes to that place,
  never the whole map. One can hide from the beam, shoot the watcher down or cut its power. It punishes not looking.
  It needs no search of its own: the crews already remember where somebody was seen, tell each other, and send one to look (`js/core/squad.js`, `notes/enemies.md`).
- **Cutter** (later): small, comes through low passages to whoever stays in one place for long, indoors, where the loader has no room. Its disc is heard early, it hurts only at arm's length and dies quickly.
- **Repairer** (later): repairs **machines only**, never the shields of people. A loader that is down gets up again while a repairer is alive, so find it first. Pointless without other machines near by.

First version of the loader: cover does not break, it drives round it or hits it. Breaking cover, and crews and machines that hunt each other, are work of their own and can follow.

## Hard, never by numbers (owner, 2026-12-25)
Both players have finished Elden Ring and the like and want it hardcore, but not by a mass of enemies to shoot down. So it gets harder by who stands where, who
works with whom and what the place does, never by more of the same. If a fight is still too easy or too hard, turn **how well the enemies aim and how hard they hit** (owner): rather
few who are accurate and hurt than a crowd. Health stays equal for everybody. More than one foreign crew on a map; about twelve places, on several heights, and a good part of them under the open sky, not only rooms.

## Rules of level design (the owner asked for them: known rules one can simply follow)
Each is written so that it can be checked on the grey map. Break one only on purpose, and write down why.

Finding the way
1. The goal is seen in the first minute and again from most open places. One tall landmark (the crane) can be seen from everywhere outside, and every place has a silhouette and one thing nobody else has.
2. Light, open doors, pipes, rails and painted lines on the floor lead the eye to the next place. Whoever enters a place sees at least one way on and one thing to be curious about.
3. A lock is seen before its key: the high door before the hook, the gas before the ventilation. When the key is found, at least three locks seen earlier come to mind.
4. What looks the same works the same: every lever of a line has the colour of its line, every edge that can be climbed looks like one, a door that never opens does not look like a door.
5. Ways are loops, not corridors with a dead end. A long way there ends in a short way back: a gate opened from the inside, a ladder let down, a drop. A dead end always pays with loot, a view or a secret.

Teaching without text
6. A new thing in four steps: safe and alone; with a small price; mixed with something known; turned round (the players use it against somebody). Never two new things in one place.
7. The players can see what a switch did from where they stand at the switch, or they hear it: light goes on, a gate runs up, the crane hums.
8. Nobody can lock themselves in or use something up for good. Trying things out costs time, never the run.

Fights
9. Before a fight there is a place from which it can be looked over unseen: who is there, where they walk, which ways lead in. Being surprised is fair only if there was something to hear or see.
10. Every arena has two or three ways in, a way round for both sides, something high that is strong but open to another place, and a way to get out. No spot from which everything can be held; no spot without a way to be driven out.
11. Cover comes in two heights (low 1.2 m, high 2.2 m) with gaps of 4 to 8 m, a short sprint. For two players: always two places from which they cover each other, and one flank that needs both.
12. Enemies stand where the place gives them something to do (guard, look out, work, walk a round), not in the middle of a room facing the door. Few, and each with a different task.
13. After a hard part comes a quiet one: loot, a view, a shortcut. The way back after a knockdown is under a minute and does not lead through the same fight twice.
14. Danger, reward and height go together: the best loot lies where one is seen best.

After the first play (2026-12-26)
15. The outline of a level is not a filled rectangle, and its middle is not an open yard with buildings round it. Whoever draws the way from memory draws a shape of its own.
16. No emptiness: whoever crosses a place decides something on the way (which side, which height, now or later). A place that is only crossed gets smaller or goes.
17. Whatever looks as if it could be used answers when it is tried, also when it is not needed yet: it says so. A lamp or a screen that is lit promises something.
18. After the boss the next thing to do is as plain as the boss was: both see where to go without asking.

Our sizes: a jump 1.15 m, a vault .5 to 1.3 m, **a climb up to 2.5 m** (so high cover is a way up, and a lock that is only a height needs more than 3.5 m), a sprint 5.3 m/s, the snap hook 20 m,
a line without cover at most 35 m except where a sniper is the point.

The snap hook goes almost anywhere within 20 m, so it is never handed out by the way: on a big level it is **found**, in a chest (owner, 2026-12-25), and before that nobody has it. From then on every place has to be
thought through again with it: what it opens (roofs, galleries, a quick way over the yard) and what it must not open. Things that stop it are real: a closed roof, a shut gate, glass, gas, a weight on top of the goal; never an invisible wall.

## What the first play taught (the owner and the friend, Freight Yard, 2026-12-26)
- **The boss was very good**: the crane, the ballast, the shooting in between. Armour that only the place takes off stays the pattern; the next one needs an idea of its own.
- **People were far too easy.** Equal health means that two Stitchers need less than a second for one of them (20 hits; the shield lets part of each through). Eleven on 9,200 m² are met one by one, seen first, and gone before
  they answer. So a fight is made by people who are met together, from two sides, out of cover and awake. The sign was there before: walkers who never dodge or heal were knocked down only by the boss.
- **The map felt like a square** with empty places one runs between. The brief had asked for just that: 100 x 100 m, a yard in the middle, buildings at the edges. The fourteen rules were kept and did not notice: hence 15 and 16.
- **The loader was nothing**: slow, alone, met once, and two players kill it while it stands dazed once. A machine must outlast one opening, and come with something that uses the moment.
- **Too few kinds**: two or three more were wanted, not twice as many enemies. The cutter and the repairer had been put off.
- **Things that confused them**: a lit lever that did nothing yet (17), and what to do after the boss (18).
- **A gap ran along the foot of every outer wall**, and no picture had shown it: they were taken from chosen places, inwards. A level is looked at from its whole way and at every wall, on both sides, and holes are looked for by a program.

## Hints
Only when the players ask for one, never by themselves, however long they are stuck (owner, 2026-12-25: a hint that comes when one has nearly got it spoils the fun).

## How a map is built
Eight stages, each with a check. A failed check goes back to the stage where the fault came in; it is not patched later. The examples are the trial level, the yard with the crane.

1. **Passport.** One sentence: what we came for, what holds it, how we interfere, who answers. Several are written, each with an outline of the map, the one least like the earlier maps is taken.
   *Yard: the container lies buried and the crane has no power; we bring it to life, and the foreman comes out in a walking crane.*
2. **How the place works.** What can be switched and what that changes on the map. Check: a program goes through every state: the goal can always be reached, nobody can lock themselves in, the puzzle cannot be bypassed (snap hook and climbs included).
   *Yard: power for two lines of four (floodlights, gates, crane, ventilation) and a few places for containers.*
3. **Rhythm, one to two hours in all, never more than three.** Quiet way in, first meeting with the mechanic, a fight, the mechanic under fire, a rest, a big fight, the boss. Check: never two new things in one place, a rest after every hard part.
   *Yard: the first container is moved in silence, the second under fire.*
4. **Grey map.** Rooms, cover, heights, ways round, no decoration. Check: the tests of the sites (everything can be reached and left, nobody gets stuck).
   *Yard: open in the middle, buildings at the edges, the crane seen from everywhere.*
5. **Enemies.** Every machine is met alone first, then together with people. At most three who shoot and one or two machines in a fight. Check: the room has what the machine needs, a straight run and a wall for the loader, a view for the watcher.
   *Yard: the loader prepares for the boss, the watcher goes blind when the floodlights have no power.*
6. **Boss.** Armour that only the main mechanic takes off, then he changes the rules of the place, then a plain fight. Check: he cannot be beaten without the mechanic; with it rounds and attempts are enough, and it cannot be used up.
   *Yard: a container dropped on the walking crane, a hunt in the dark, an open fight.*
7. **Balance and the blind test.** Bots play it many times; what is changed is where enemies stand, how well they aim, how hard they hit, and the supply; never how many there are, never their health. Then an agent without hints tries to understand the puzzle. If it cannot, the map is changed, no text is added.
8. **Looks, sound, release.** Everything that can be switched has one colour of its own. Check: enemies can be read (`light.test.mjs`), 100 fps, a short second blind test. What the players say afterwards becomes a rule in this file.

Checks that exist: ways, stuck enemies, light, frame times, a quarter of ammunition to spare, the walk through all states, two walkers who use levers and the hook; and since the second level four more, all for any level:
- fights one by one: `node tests/bench.mjs LEVEL [FIGHT] seeds=20 aim=.5` (two pretend players; at least 30 seeds before a verdict, 12 can be off by a third);
- holes in the picture: `node tools/holes.mjs LEVEL --state all`; what is harmless is written down with its reason in `tools/levels/LEVEL.mjs`;
- contact sheets of everything one can see: `node tools/walkby.mjs LEVEL DIR --only way|walls|edges|states|boss`, or one picture with `--at=x,v,y,yaw,pitch`;
- the blind tester: an agent that sees only pictures and words, `node tools/blind.mjs start LEVEL --calm [--from STEP] --session=NAME`. One from the start and one for every part.
What the blind testers taught: there is no compass on the screen, so no text may say north or west; the same name over two doors sends people through the wrong one; a way down needs a sign and a lamp of its own; a long hint goes in several lines below the reticle.
A bot shows that a map can be finished, not that it is fun.

## Our defaults, not confirmed by the owner yet
- Machines warn only naturally: an engine is heard, lamps are seen, no signs on the screen.
- One player down can be picked up by the other; both down: back to the last finished step.
- How many knockdowns are right is open: three to five a level was our first guess, too soft for what the owner wants. In the yard only the boss was hard.
