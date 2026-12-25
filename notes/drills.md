# Training: balls, drills, the button tax

`balls` is the main training mode (owner: shooting balls is fun, the rest dull); all of them are under Training in the menu. `track` and `duel` meter the tax, `hold`, `precise`, `dodge` drill one skill each (asked for by the owner), `free` is for tuning settings.

## Balls (`js/modes/balls.js`)
It makes the new buttons necessary instead of ordering them: striped far balls take only the pistol, yellow near ones only the SMG, some striped ones hide behind a pillar raised for them (`setCover` in `world.js`) that only one shoulder sees past while the body stays hidden; leaving cover loses the ball.
A small magazine for the pistol, 30 rounds for the SMG, no automatic reload; a reload with rounds left takes `QUICK` of the full time, in every mode. The kinds join at 0, 10 and 25 s. The guns are a kit of its own (`KIT`).

## Several balls at once (T-529, `js/modes/drills.js`)
The owner: two balls on one side, turn by 180°, two there; tracking; far targets; above all moving around instead of one target after the other in front of the nose. 90 seconds, adaptive, guns and colours of `balls.js`.
- Turnaround (`turn`): a set of two or three balls, the next one behind the back; near a wall the turn is smaller. Striped only for 12 s, then every side has its own gun, from 40 s on both may be mixed. The arrow at the top says what waits there, so swap and reload fall into the turn.
- Circuit (`circuit`): every circle reached sends up two or three balls and lays the next circle. While the player is slower than 1.1 m/s the balls age 2.6 times as fast: aiming on the move is fine, standing is not.
- Near and far (`range`): a big yellow ball circles the player and goes along with them, 10 to 22 hits of the SMG; then two or three small ones across the pool, 15 m away at difficulty 0 and up to about 32 m at 10.

Engine: `eng.flock` holds the balls, `eng.enemy` is the one the reticle is on or nearest to (`lookFlock`). A popped ball leaves the list.

## Button tax (`js/core/tax.js`)
On-target share away from presses minus the share in −0.15 to +0.6 s around a press. Under 5 presses there is no number; a loss is named only when it is 2.5 standard errors large.
- Shooting and aiming are not metered (you shoot when already on target), except `fire` as an answer to a command.
- The moment of a command must never depend on the aim: waiting for a steady reticle biased the tax by about 10 points.
- The reticle is small and turns yellow while the aim counts (a ring as wide as the forgiveness was too big for the owner).
