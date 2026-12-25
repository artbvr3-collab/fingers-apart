# T-552: levels made to be played blind

Agreed with the owner on 2026-12-25. The game gets a fixed set of tried mechanics; then one short prompt makes an agent build a whole level
from them, which the owner and a friend play **without knowing what is in it**.

## Done when
- The owner says one sentence, and gets a level that a bot has finished, that keeps 100 fps and of which they know nothing but its length.
- Before that, one open trial level made of the same parts has been played by both and tuned.

## Decided
- The levels are for two players (alone: later). Magazines and stock are finite only in them; the older maps and the training stay as they are.
- Slots for two guns, a shield, quick use and a backpack. Quick use is the wheel: six slots the player fills (owner, 2026-12-25; `notes/big.md`).
- The level maker may add one mechanic nobody was told of, and the boss is a surprise too.
- A boss may break two rules of the game: heavy attacks announce themselves by movement and sound, and his armour goes only by a mechanic. Under it his health is ordinary.
- His looks: a finished model with a free licence, three to choose from before anything is downloaded (for the trial level; the secret one picks by itself from what is there).
- One to two hours with knockdowns and time spent puzzled, never more than three (owner, 2026-12-25; it was about 15 minutes before); after a fall one goes on from the last finished step.
- The yard is made in one go, for two from the start (owner, 2026-12-25), with a noclip to look around alone. Common enemies (step 3), the parts of steps 4 and 5 and T-560 are made in it as far as it needs them; brief: `notes/plan-T-558.md`.
- The yard with the crane and the power lines was told to the owner, so it is the **trial** level, never the secret one.
- The world of these levels is forgotten automation, with four machines that do not shoot; the yard gets the loader and the watcher, the cutter and the repairer come later (owner, 2026-12-25). World, machines and the eight stages of building a map: `notes/levels.md`.

## Steps
1. T-553 A big open place: done (`notes/big.md`).
2. T-554 Inventory, ammunition, crates: in, open until the owner has played it.
3. T-555 Both against common enemies: enemies, loot, crates, doors, falls.
4. T-556 Parts for levels: levers, keys, power, moving platforms, doors with a condition, progress that is kept; with the check that walks through every state of a level.
   T-560 The loader and the watcher: any time after step 3, before step 6. T-561 The cutter and the repairer: after the yard has been played.
5. T-557 Parts for a boss: phases, armour, weak places; one boss to try.
6. T-558 The trial level: grey first, then looks (takes in what it needs of steps 3 to 5, see above).
7. T-559 The prompt for the secret level, its checks and its silence; it follows the stages in `notes/levels.md`.

## Silence (T-559)
Nothing of a secret level goes into replies, tasks, commit messages or notes the owner reads: only “ready, so long, checks passed”.

## Rejected
- Levels put together by dice at every start: walkable, but no idea in them, and nobody has looked at the result before the players do.
- Loading a map piece by piece while one walks: not needed up to about 100 x 100 m (a map nine times as large costs rays and paths nearly nothing).

## Risks
- The picture in the open: everything is lit by the sky and one sees far. Measured in step 1; if it is too slow the yard shrinks.
- Step 3 is the largest and everything after it leans on it.
- Every step only adds: a plan without the new fields runs as before, so each one can be taken back by itself.
