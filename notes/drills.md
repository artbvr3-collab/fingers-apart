# Drills: several balls at once (T-529, 2026-12-24)

Asked for by the owner: the mode with the balls, but more advanced. Two balls on one side, turn by 180°, two there; tracking; far targets;
above all moving around instead of one target after the other in front of the nose. Two or three modes, no nonsense.
All in `js/modes/drills.js`; guns, magazines and colours are those of `balls.js` (striped: pistol, yellow: SMG), 90 seconds, adaptive.

- Turnaround (`turn`): a set of two or three balls, the next one behind the back; near a wall the turn is smaller. Striped only for 12 s, then
  every side has its own gun, from 40 s on both may be mixed. The arrow at the top says what waits there, so swap and reload fall into the turn.
- Circuit (`circuit`): every circle reached sends up two or three balls and lays the next circle. While the player is slower than 1.1 m/s the
  balls age 2.6 times as fast: aiming on the move is fine, standing is not.
- Near and far (`range`): a big yellow ball circles the player and goes along with them, 10 to 22 hits of the SMG; then two or three small ones
  across the pool, 15 m away at difficulty 0 and up to about 32 m at 10.

Engine: `eng.flock` holds the balls, `eng.enemy` is the one the reticle is on or nearest to (`lookFlock`). A popped ball leaves the list.
Pretend player, 90 s, 4 runs each: with a steady hand 58, 48 and 56 balls (difficulty at the end 8.6, 6.7, 9.5), with a poor one 33, 22, 17.
Results show how long it took from a new set to the first hit, the circles, the share on the big ball and the longest shot.
