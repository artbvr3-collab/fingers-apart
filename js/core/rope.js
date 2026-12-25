/* The numbers of the snap hook and the pull of its rope, for the body (player.js) and for the hook itself (hook.js) */
export const SNAP = {
  range: 20,                       // metres; what the pages about the game say
  cost: .5, rest: 1, fill: .044,   // shares of the charge: a shot; seconds until it comes back; a second. Measured
  wait: .85,                       // seconds from the shot until the rope pulls. Measured
  fast: 10, pull: 16,              // m/s, m/s²: eight or nine metres take 1.2 s in the recordings
  fly: 45, r: .04,                 // m/s of the hook, metres of it. Estimates
  draw: .3, ask: .35,              // seconds until it can be fired; that a press waits for a roll or for that
  near: .6, hand: 1.5, least: 2.2, // metres: it lets go so close to the hand; the hand over the feet; nothing nearer can be hooked
  steer: 2.5, hop: 1.2, lift: 4.5, // m/s: what the stick adds to the side; off the floor; up along a wall that is in the way
  stuck: .5, gains: .5, over: 4,   // in so many seconds she has to come so many metres nearer, or it lets go; metres she may have gone beyond the range meanwhile
  past: 1.5,                       // metres: an edge so far below the place where it holds is only passed, unless she hangs there
  drives: 1.2, onto: 2.5,          // after it: seconds and m/s she still goes over an edge right before her
  noise: 10,                       // metres it is heard: like a sprint
};
/* from the body to the place it holds: the hand goes there, whatever is beside the body only pulls it along */
export function pullOf(p, to) { const x = to.x - p.x, y = to.y - Math.max(p.y + .1, Math.min(p.y + SNAP.hand, to.y)), z = to.z - p.z, l = Math.hypot(x, y, z) || 1; return { x: x / l, y: y / l, z: z / l, l }; }
