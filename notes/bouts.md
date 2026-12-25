# Three contests for two (bouts)

Asked for by the owner on 2026-12-25: more maps for one against one, with modes that are **about shooting** (tag, crowds and ball games were turned down) and not the obvious ones (no flags, no king of the hill).
The world is **after the end**: everything was left behind by people long gone. Base: `js/core/bout.js` (the record, no DOM), `js/modes/bout.js` (what all three share), `js/bout-look.js` (what moves and shines).

| map | mode | where |
|---|---|---|
| The Marrow (`marrow`) | **Front line** | a freighter that lies aground on a sea that dried up |
| Vantry's (`vantry`) | **Last lift** | an auction house on the night it was left |
| The Ark (`ark`) | **The drill** | a seed vault, overgrown from inside |

## Rules
- **Front line.** Five parts of the ship in a row, the shutters between them down. Both begin at the two ends of the middle one. Whoever wins the duel moves the front one part towards the other's end; whoever breaks through the last part wins. After `LATE` duels one counts for two parts, so that no match goes on for ever.
- **Last lift.** Points are made of kills and nothing else: a trophy for each, the second in a row is worth two, from the third on three. They count only when they have been sent down with the lift: it comes to one of three landings, says so before, and stays for a while; hold Reload there. Whoever falls loses all they carry to the other one. First to `BANK`.
- **The drill.** Rounds without getting up again, the sides change every round. One brings a drill to either of two sealed cells (hold Reload), it works by itself and is loud; the other one has to stop it (hold Reload). A kill, a cell that is open, a drill that is stopped, or no drill in time ends the round. First to `ROUNDS`.
- Both fall within `GRACE`: a draw. In Front line and in the drill the duel is fought again, in Last lift each gets what the other one carried.
- Nobody can hide for good: after `SEEK` seconds of a duel on the ship an arrow leads both to each other.
- Same guns, health and pocket for both at the beginning of every duel.
- The rule “Contest of the map” switched off makes a plain duel of any of the three maps (`modes/versus.js`).

## How it works
- One numbered record, as in the Freight Yard: the page of the host changes it, the guest asks (`{ k: 'bout', op }`), the higher number counts. Clocks are not in the record: with it goes how old the phase is.
- Whoever falls says so (as in `versus.js`), so no hit is decided twice.
- The host waits when the friend is away; when they are back the duel begins anew.
- Every map is fair: the ship and the auction house look the same when turned half round the middle; in the Ark both play both sides.
- `plan.bout` of a map says which contest and where: `gates` and `parts` (ship), `lifts` and `names` (auction house), `cells`, `attack`, `defend` (Ark). Nothing of it is in the seed but the order of the landings and who attacks first.
- In the auction house each begins behind a door of their own (`start`, `exit`); both open when the fight begins and are shut again before the next match.
- During the countdown both stand still (`before`); between two duels nobody can be hurt (`safe`). Whoever leaves the ship over the side has lost (`plan.drop`).
- Holding Reload uses the same line on the screen as the big levels (`#reach` in `js/hud.js`), a short press still reloads.

## Maps
All three are arenas (`ARENAS` in `js/core/sites.js`), so only the lobby offers them; there the contest stands beside the name of its map. Bounds, symmetry, that every place can be reached and that nobody sees the other one from where they begin: `tests/arenas.test.mjs`.
- **The Marrow** (`js/core/marrow.js`, `js/dress-marrow.js`): deck, cabins, hold with a bridge, berths, bow deck. Deck: long shots around a windlass; cabins: corners at arm's length; hold: middle distance on two levels. The evening sun stands over the bow, in nobody's eyes; its white paint is darker than it looks, or the stern burns out.
- **Vantry's** (`js/core/vantry.js`, `js/dress-vantry.js`): hall in the middle, a ring of rooms around it on two floors, four stairs. Landings: the hall and two galleries. Pictures on the walls are drawn by dice of their own from the place they hang at.
- **The Ark** (`js/core/ark.js`, `js/dress-ark.js`): airlock, garden with the tree, seed racks left (magenta) and right (cold), Cells A and B behind them, roots at the back where the defender begins. Leaves and roots of the look stop nobody; whatever is cover is in `things`.
- Lamps are stronger than in the maps with enemies: a duel wants to be seen. At most seven may meet in one cell.

## Sound and music
- The drill, the car of the lift and its bell come from where they are and are heard far (`hums`, `REAL` in `js/audio.js`); a gavel for what has been sent down, the horn of the ship when the front moves. Made with `tools/sounds.py`; the takes were chosen by numbers, nobody has listened yet.
- Music only when no steps have to be heard: `duel` between the duels, `siege` while the drill runs (`song` in `modes/bout.js`).

## Checks
`tests/bout.test.mjs` (record; two engines and a line of 100 ms), `tests/bout-page.test.mjs` (two pages in one Chrome, about a minute). Pictures in a state: `BOUT='{"bout":{"drill":"a"},"ages":{"drill":9}}' node tools/look.mjs DIR ark/drill`. Frame times at 4K, 2026-12-25: 5.5 to 6.2 ms on average in the slowest places.

## Not known yet
Nobody has played it. To be tuned after the first evening: `LIFT` (16 s away, 14 s there), `DRILL` (75 s to set it, 35 s of work, 3.5 s to stop it), `BANK`, `ROUNDS`, `SEEK`, all in `js/core/bout.js`.
