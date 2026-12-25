# T-552: levels made to be played blind

Agreed with the owner on 2026-12-25. The game gets a fixed set of tried mechanics; then one short prompt makes an agent build a whole level
from them, which the owner and a friend play **without knowing what is in it**. World, machines, difficulty and the stages of building: `levels.md`.

## Done when
- The owner says one sentence, and gets a level that a bot has finished, that keeps 100 fps and of which they know nothing but its length.
- Before that, one open trial level made of the same parts has been played by both and tuned: the freight yard, `plan-T-558.md`. The owner knows its idea, so it is never the secret one.

## Decided
- The levels are for two players; alone one can only look around, with noclip. Rounds and stock are finite only in them; the older maps and the training stay as they are.
- Slots for two guns, a shield, six quick slots (the wheel) and a backpack (`big.md`).
- One to two hours with knockdowns and time spent puzzled, never more than three; after a fall one goes on from the last finished step.
- The level maker may add one mechanic nobody was told of, and the boss is a surprise too.
- A boss may break two rules of the game: heavy attacks announce themselves by movement and sound, and his armour goes only by a mechanic. Under it his health is ordinary.
- The boss of the yard is sculpted in code and places its own feet; a finished man-shaped model was turned down (`plan-T-558.md`). The secret level picks by itself from what is there; nothing is downloaded without asking.

## Steps
1. T-553 A big open place: done (`big.md`).
2. T-554 Inventory, ammunition, crates: in, open until the owner has played it.
3. T-558 The yard, in one go and grey first. It takes in what it needs of the next four; what is left of them follows:
   T-555 both against common enemies (the largest part, everything else leans on it); T-556 parts for levels, with the check that walks through every state;
   T-560 loader and watcher; T-557 parts for a boss.
   Both have played it on 2026-12-26: the boss was very good, people too easy, the map too much of a square (`levels.md`, "What the first play taught").
4. T-559 The prompt for a level played blind, its checks and its silence: done, `plan-T-564.md` and `prompt-T-564.txt`.
5. T-564 The second level, the first one played blind. It takes in T-561, cutter and repairer.

Every step only adds: a plan without the new fields runs as before.

## Silence
Nothing of a secret level goes into replies, tasks, commit messages or notes the owner reads: only “ready, so long, checks passed”. What has to be written down stands in `notes/sealed/`, which the owner does not open.

## Rejected
- Levels put together by dice at every start: walkable, but no idea in them, and nobody has looked at the result before the players do.
- Loading a map piece by piece while one walks: not needed up to about 100 x 100 m.
