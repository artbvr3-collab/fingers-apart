# The shooting range (T-549, 2026-12-25)

Asked for by the owner: a place with AFK bots and all kinds of obstacles to test animations and movement, for one or for two at once. Menu → “Shooting range” (alone) or “Range with a friend” (a link, as in `notes/together.md`). The map is called Proving Ground.

- **Plan** `js/core/proving.js`, look `js/dress-proving.js`, mode `js/modes/proving.js` (`Proving`, a `Duo` that also works without a partner). It is in `RANGES`, not in `SITES`: no record, no choice of a building, the menu keeps the one chosen before.
- **Firing lane** (west): bots 5, 10, 15, 20 and 30 m from the counter, the distances on both walls; one crouched behind a crate, one half behind a stack; one near the start for the baton.
- **Vault course**: a row to run over (.6, .9, 1.2 m, a rail), the same with depth, scanners to crouch or slide under, a wall with a sill, a door and a low gap, pillars to look round.
- **Climbing course**: boxes of 1.5, 2 and 2.5 m (the highest she can), gaps of 2.2 and 3 m, one up to 3.4 m, on to a balcony with a bare edge; where it has a rail she takes no hold.
- **Bots** never see, shoot or move. Down: back after 2 s; only hurt: whole after 4 s without a hit. The line under the clock tells the damage and distance of the last hit, or how long the bot took to fall. Magazines are reloaded as always; items come back one by one every 3 s.
- **Two players**: the shooter decides and sends `bot` (index, gun, head, hits, distance, whether it fell); the other side takes the same off by the tables of `combat.js`. Only the word of the shooter brings a bot down there. A frag is decided by its thrower. The version of the protocol is 7: both have to reload the page.
- Pictures: `node tools/look.mjs DIR proving`. Tests: `tests/proving.test.mjs` (no Chrome), one case in `tests/together.test.mjs`.
