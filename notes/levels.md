# The big levels: their world, their machines, how one is built

Agreed with the owner on 2026-12-25 (T-552), on paper only: nothing of this is in the game yet. What is already there: `notes/big.md`.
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
works with whom and what the place does, never by more of the same. More than one foreign crew on a map; about twelve places, on several heights, and a good part of them under the open sky, not only rooms.

## Hints
Only when the players ask for one, never by themselves, however long they are stuck (owner, 2026-12-25: a hint that comes when one has nearly got it spoils the fun).

## How a map is built
Eight stages, each with a check. A failed check goes back to the stage where the fault came in; it is not patched later. The examples are the trial level, the yard with the crane.

1. **Passport.** One sentence: what we came for, what holds it, how we interfere, who answers. Several are written, the one least like the earlier maps is taken.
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
7. **Balance and the blind test.** Bots play it many times; only how many enemies, where, and the supply are changed, never damage or health. Then an agent without hints tries to understand the puzzle. If it cannot, the map is changed, no text is added.
8. **Looks, sound, release.** Everything that can be switched has one colour of its own. Check: enemies can be read (`light.test.mjs`), 100 fps, a short second blind test. What the players say afterwards becomes a rule in this file.

Checks that exist: ways, stuck enemies, light, frame times, a quarter of ammunition to spare. Missing: the walk through all states, the blind tester, a bot that uses levers and the hook, bots for two.
A bot shows that a map can be finished, not that it is fun: the numbers are set after both have played the yard.

## Our defaults, not confirmed by the owner yet
- Machines warn only naturally: an engine is heard, lamps are seen, no signs on the screen.
- One player down can be picked up by the other; both down: back to the last finished step.
- How many knockdowns are right is open: three to five a level was our first guess, too soft for what the owner wants.
