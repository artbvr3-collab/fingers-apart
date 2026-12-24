# Playing together (T-545, T-546, 2026-12-24)

Two ways: **one against one** on an arena of its own (below), and **looking around together** on one of the four sites. **Step 1, in:** they see and hear each other (figure, skin, aim, shots, reload, grenades, baton, flashlight, steps) on an empty, open site. **Step 2, agreed, not begun:** common enemies, damage, items and doors, knockdowns, what a pause means.

## How it goes
- Menu → One against one, or Look around together, makes a room (for the arena or the chosen site) and shows a link `/?join=CODE`. The friend opens it, both press a button of the pad, the run starts by itself. Both need a gamepad.
- The page at `127.0.0.1` cannot be reached from outside. `python3 tools/share.py` opens a quick tunnel of Cloudflare (no account, a random address, gone with Ctrl+C) and writes the address to `.share`; the server hands it to the menu (`GET /net`), and the link changes by itself. The owner starts it: it makes the game public for that time. The host goes on playing at 127.0.0.1, where the saves are.
- Leaving ends it. Whoever reloads as a guest comes back into the same run; a host who reloads has to send a new link. A pause stops only the own game.

## The line (`js/net.js`, `Rooms` in `serve.py`)
- WebRTC, directly from browser to browser, encrypted by the browser: the shortest way there is, so the delay is the ping between the two. The server only passes on one offer and one answer (long polls, in memory). STUN of Cloudflare tells each its address from outside; there is no TURN, so two strict networks may not get through ("blocked"): then a TURN of Cloudflare with a key is the next thing to add. The two see each other's IP address (fine for the owner: friends only).
- `state`: 60 a second, unordered, never sent again. `word`: ordered, for what happens once (hello, shot, reload, toss, skin, bye).

## The other one (`js/core/mate.js`, `js/together.js`, `js/modes/duo.js`)
- Everybody moves only themselves, at once. The partner is shown 35 ms or more in the past, more only if the packets come unevenly (`LATE`), and shots and throws when their figure gets there. A lost packet is bridged by the ones around it, 0.1 s of silence by the last movement.
- The site is the same because both build it from one seed (`rand` of `Site`). A new random thing in the building of a site has to take `rand`, or the two stand in different rooms.
- Looking around: grenades of the partner fly here once more by the same rules and do no damage; there is no friendly fire and nobody blocks the other's way.
- The number in the HUD is the time there and back between the two games.

## One against one (`js/modes/versus.js`, `js/core/crossdock.js`)
- First to 10 points, then 7 s in the cabins and the next match by itself. Same guns, health and shield, no difficulty; whoever falls is up again after 2 s, unhurt, at a place far from the other one and out of their sight. No arrow to the other one.
- **The shooter decides on a hit**: what the reticle was on, on their own screen, is hit (`hurt`), so nobody aims ahead of the line. The price: one can still be hit up to a ping after getting behind cover, and a roll gives no immunity. The message says which gun, how far and how many pellets hit; the one who was hit takes the damage off by the tables of `combat.js` and answers (`took`: shield gone, down).
- A grenade is decided by whoever stands near it: they see its flight and know whether they got away. The own one never kills its thrower, as everywhere.
- `life` in the packets: a hit counts only for the life it was meant for, so late bullets do not hurt somebody who has just got up.
- The score is one record that both keep and merge (later match, higher number), so it survives a guest who reloads. Both sides trust each other about hits: a changed page could cheat, which is fine among friends.
- The other one is `Rival`, a stand-in in `eng.foes`, so aiming, blows and hit marks are the ones for enemies; everything that draws or hears enemies skips `f.mate`.
- Cross Dock: one hall, 22 x 26 m, three lanes, a bridge across. Every wall, thing and lamp has its twin turned half round the middle (a test holds that); warm light in the south, cool in the north. It is in `ARENAS`, not in `SITES`: the menu, the record and the tests of the sites do not know it. No more than seven lamps may meet in one place.

## Safety
Everything from the other machine is checked before use: packets have a fixed length and finite numbers in range, whole numbers index the tables, names of sites come from the list, texts are never shown. The server takes POST only at `/net/CODE/host|guest`, JSON up to 40 kB, 20 rooms, 40 held requests, forgets a room 90 s after its host; codes are random, the answer needs the key of the host. Tests: `tests/mate.test.mjs` (bad line, nonsense, the room), `tests/together.test.mjs` (two pages in Chrome).

Tried by the owner, 2026-12-24: Thailand to Ukraine through the real tunnel, no delay to speak of. Not tried yet over the internet: one against one.
