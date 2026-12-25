# Snap hook (T-550)

Owner's wish (2026-12-25): the grappling hook of ARC Raiders, with its controls. References: two of the owner's screen recordings and a picture of the buttons.

## Hands
- Wheel (hold LB), down to the right. RT launches, LT lets go, swap (or strike, reload) puts it away. The owner's picture names no button of its own for it, so there is none.
- Both guns are on the back while it is in the hand. A tap on LB heals with the hook still there.
- The reticle turns yellow and a ring lies on the surface when the hook would hold. Without a rope out, LT only aims.

## What was measured, and what is a guess (`js/core/rope.js`)
- Out of the recordings: a shot is half of the charge; it waits about 1 s, then 4.4 % a second come back; the pull begins .85 s after the shot; 8 to 9 m
  in 1.2 to 1.3 s; the speed stays when it lets go; edges are climbed; an underside in the way ends it.
- Range 20 m: from the web, not from the recordings. An update of October 2026 is said to have made it 18 m and dearer; the owner's
  recordings show 50 % a shot, so the older numbers stand. https://allthings.how/arc-raiders-snap-hook-stats-range-crafting-repair/
  and https://playday.one/2026/10/08/arc-raiders-frozen-trail-update-is-available-now/
- Guesses: `fly`, `pull`, `fast`, `steer`, `noise` (10 m, like a sprint).
- Ours: it never wears out, and on the maps there are now it is always there. It is a thing of the inventory, so a level may lay it into a crate (owner, 2026-12-25); on the freight yard one has to find it (`plan-T-558.md`).

## Rules (`js/core/hook.js`, `haul` in `player.js`)
- The hook flies from the hand to what the reticle is on. Glass and shutters do not hold it, rails let it through. Nothing nearer than 2.2 m.
- The hand goes to the anchor, not the feet. What stands in the way is climbed along. Too little progress for `stuck` seconds: it lets go.
- An edge is caught without the stick, but not one more than `past` metres below the anchor: else every crate on the way ends the flight.
- A wall is no hold, except one that carries a roof (`ledge` of a plan, only the Freight Yard): there the ring goes to the edge.
- An edge with a rail on it is no hold for anybody (`railFloor` in `FEEL`): with the rope one gets over a rail only by aiming well above it.
- After the rope (`P.flung`) the stick steers and never brakes. Crouch held on landing: a slide.
- Up to a ceiling she stops 5 mm below it: with none, `resolve` pushes her sideways through the wall.
- `rope.js` is a leaf because `player.js` may not import `heal.js` or `hook.js` (a circle).

## Picture, sound, the other player
- `js/snap.js`: launcher, hook, rope, ring; the arm is in `figure.js` (`pose.tool`). The launcher throws no shadow, or it would lie right on the target.
- The rope is a little thicker far away, or it could not be seen.
- Packets carry phase, time and anchor (`mate.js`); both players need the same `VERSION` (`js/together.js`).

## Checks
`tests/hook.test.mjs`. Thousands of random shots on every map must never end in a wall or out of the map.
