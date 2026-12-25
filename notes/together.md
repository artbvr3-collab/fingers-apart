# Playing together (T-545, T-546, T-551)

Two players in one lobby, on any map but the grey test map (`MAPS` in `js/core/room.js`): the four sites, the arenas (Cross Dock and the three with a contest of their own, `notes/bouts.md`), the shooting range. They see and hear each other (figure, skin, aim, shots, reload, grenades, baton, flashlight, steps); whether they can hurt each other is a rule. On those maps there are no enemies when two play. The Freight Yard is the exception: common enemies, doors, containers and progress, things for each of them, and a pause of one does not stop the yard for the other (`yard.md`). A tab of the host that is hidden does stop it: the browser halts it.

## How it goes
- Menu → Play with a friend → Open a lobby shows the address and a password of six digits. The friend opens the address, types what they were told by voice, and is in: from outside the page begins with the digits. The same screen has them in the menu too, for the other way round. Both need a gamepad to play.
- The password is made by the server, good for one entry, and a new one is there at once. No generated links (the owner: sending one each time is slow and awkward).
- The page at `127.0.0.1` cannot be reached from outside. `python3 tools/share.py` opens a quick tunnel of Cloudflare (no account, a random address, gone with Ctrl+C) and writes the address to `.share`; the server hands it to the lobby (`GET /net`). The address stays the same as long as that runs, so it is sent once. The owner starts it: it makes the game public for that time. The host goes on playing at 127.0.0.1, where the saves are.
- Whoever reloads or loses the line, host or guest, comes back into the same lobby and run without a password (`sessionStorage` of the tab). A pause stops only the own game.

## What both agree on (`js/core/room.js`)
- One record: map, rules, round, run. **Both may change anything at any time**, in the lobby, in the pause ("Map and rules") or in the console; it counts at once and the other one reads what has changed. Every change has the next number, the higher one counts, at a tie the host's. A run is known by its seed.
- Rules: friendly fire, points to win, damage, arrow, endless ammo, endless items, gravity, running speed. Choosing Cross Dock switches friendly fire on and the arrow off; everything can be switched back.
- Alone nothing of this counts: `haste` and `heft` of the player are 1.

## The console (`js/console.js`, `js/core/commands.js`)
- The key above Tab, or Console in the pause; only while there are two. `help` lists everything: each rule by its name (`ff on`, `gravity 0.5`), `map`, `start`, `lobby`, `score`, `reset`, `heal`, `give`, `goto`, `bring`, `ping`. Tab completes, arrows go back, a Russian or Ukrainian layout is understood.
- What one does the other is told. Only the name of a command goes over the line, never the typed text.

## The line (`js/net.js`, `Rooms` in `serve.py`)
- WebRTC, directly from browser to browser, encrypted by the browser: the shortest way there is, so the delay is the ping between the two. The server only passes on one offer and one answer (long polls, in memory). STUN of Cloudflare tells each its address from outside; there is no TURN, so two strict networks may not get through ("blocked"): then a TURN of Cloudflare with a key is the next thing to add. The two see each other's IP address (fine for the owner: friends only).
- `state`: 60 a second, unordered, never sent again. `word`: ordered, for what happens once (hello, room, shot, reload, toss, skin, bye) and a sign of life each second, from a timer, because a hidden tab draws no frames. After 8 s of silence the guest dials anew. Both need the same `VERSION` (`js/together.js`), or both are told to reload; raise it with every change of the packets or of the rules of a run (the door of Last lift, 2026-12-26: a friend on the old page stood behind a shut door that was open for the host).

## The other one (`js/core/mate.js`, `js/together.js`, `js/modes/duo.js`)
- Everybody moves only themselves, at once. The partner is shown 35 ms or more in the past, more only if the packets come unevenly (`LATE`), and shots and throws when their figure gets there. A lost packet is bridged by the ones around it, 0.1 s of silence by the last movement.
- The site is the same because both build it from one seed (`rand` of `Site`). A new random thing in the building of a site has to take `rand`, or the two stand in different rooms.
- Grenades of the partner fly here once more by the same rules; without friendly fire they do no damage. Nobody blocks the other's way.
- The number in the HUD is the time there and back between the two games.

## Friendly fire (`js/modes/versus.js`, `js/core/crossdock.js`)
- `Versus` serves every map for two and takes a change of the rules in the middle of a run. With friendly fire and a goal it is a match: they begin at the two ends, first to 10 points (or the chosen number), then 7 s of break and the next match by itself. With no limit they begin side by side and it never ends. Same guns, health and shield, no difficulty; whoever falls is up again after 2 s, unhurt, at a place far from the other one and out of their sight.
- **The shooter decides on a hit**: what the reticle was on, on their own screen, is hit (`hurt`), so nobody aims ahead of the line. The price: one can still be hit up to a ping after getting behind cover, and a roll gives no immunity. The message says which gun, how far and how many pellets hit; the one who was hit takes the damage off by the tables of `combat.js` and answers (`took`: shield gone, down).
- A grenade is decided by whoever stands near it: they see its flight and know whether they got away. The own one never kills its thrower, as everywhere.
- `life` in the packets: a hit counts only for the life it was meant for, so late bullets do not hurt somebody who has just got up.
- The score is one record that both keep and merge (later match, higher number), so it survives a guest who reloads. Both sides trust each other about hits: a changed page could cheat, which is fine among friends.
- The other one is `Rival`, a stand-in in `eng.foes`, so aiming, blows and hit marks are the ones for enemies; everything that draws or hears enemies skips `f.mate`.
- Cross Dock: one hall, 22 x 26 m, three lanes, a bridge across. Every wall, thing and lamp has its twin turned half round the middle (a test holds that); warm light in the south, cool in the north. It is in `ARENAS`, not in `SITES`: the menu, the record and the tests of the sites do not know it. No more than seven lamps may meet in one place.

## Safety
Everything from the other machine is checked before use: packets have a fixed length and finite numbers in range, whole numbers index the tables, names of sites come from the list, texts are never shown. The server takes POST only at `/net/enter` and `/net/CODE/host|guest`, JSON up to 40 kB, 20 rooms, 40 held requests, forgets a room 90 s after its host; codes are random, the answer needs the key of the host. Passwords: ten wrong ones a minute for everybody together, then 429, so guessing one of a million takes weeks; the owner finds that safe enough for a link only a friend has. Tests: `tests/room.test.mjs` (what is agreed, the console), `tests/versus.test.mjs` (the rules in a run), `tests/mate.test.mjs` (bad line, nonsense, the room of the server, the password), `tests/together.test.mjs` (two pages in Chrome).

Tried by the owner, 2026-12-24: Thailand to Ukraine through the real tunnel, no delay to speak of. Not tried yet over the internet: the lobby, the password, friendly fire.
