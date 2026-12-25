/* What a bullet does in the rooms: one table of weapons and one rule of damage, for the player and for the enemies.
   The numbers are those of ARC Raiders: Stitcher, Anvil, Il Toro and Ferro at level I, 100 health and a medium shield; only the magazine
   of the Stitcher (there 20), its reload (there 3 s) and its wide cone are the owner's (2026-12-24), and since 2026-12-25 a narrower
   cone of the Stitcher and of Il Toro (twice) and a faster reload of the Ferro (there 2.88 s). They never
   depend on the difficulty; a harder fight comes from how the enemies shoot and move (foeTune in foe.js). */
import { HIP } from './player.js';
import { clamp } from './util.js';

export const STITCHER = 0, ANVIL = 1, TORO = 2, FERRO = 3;
/* damage: to the body; head: times that for a head; every: seconds between shots; reload: from empty (QUICK with rounds left).
   Kick, side and reload of the Anvil are measured in the owner's video (notes/anvil.md): the view jumps 5.9 degrees up and hardly
   aside and does not come back by itself (`stay`); it loads round by round, `rounds`: seconds to the first, each further one, and the cylinder shut after the last. The rest is
   ours: aimed, heat (how much a shot opens the cone) and calm (how much of that is lost in a second).
   pellets: so many leave at once, `damage` is that of one; fade: all of it up to `full` metres, the share `least` from `far` on; toss: how
   much of the picture of the recoil (recoil.js) a long gun gets; pump: it is racked by hand after a shot; speed: metres a second of the bullet
   under the open sky, beyond FREE (engine.js). Sources: notes/weapons.md */
export const GUNS = [
  { name: 'Stitcher', mag: 30, every: 60 / 680, auto: true, damage: 6.5, head: 1.75, reload: 2.2, kick: .0062, side: .0035, hip: .029, aimed: .0093, heat: .38, speed: 140 },
  { name: 'Anvil', mag: 6, every: 60 / 40, auto: false, damage: 40, head: 2.5, reload: 5.63, rounds: { first: 1.93, each: .7, shut: .2 }, kick: .103, side: .003, stay: true, jolt: true, hip: HIP.pistol, aimed: .001, heat: 1, calm: 1, speed: 160 },
  { name: 'Il Toro', mag: 5, every: 60 / 38, auto: false, damage: 7, pellets: 9, head: 1, fade: { full: 6, far: 20, least: .5 }, reload: 5.02, rounds: { first: 1.7, each: .7, shut: .52 }, kick: .07, side: .006, stay: true, jolt: true, toss: .34, pump: true, hip: .049, aimed: .034, heat: 0, speed: 110 },
  { name: 'Ferro', mag: 1, every: 1.4, auto: false, damage: 40, head: 2.5, reload: 2.2, kick: .08, side: .004, stay: true, jolt: true, toss: .28, hip: .045, aimed: .0006, heat: 0, speed: 260 },
];
/* the two guns somebody carries, out of the settings */
export const slotsOf = s => { const one = (v, or) => Number.isInteger(v) && GUNS[v] ? v : or, a = one(s?.gun1, STITCHER), b = one(s?.gun2, ANVIL); return a === b ? [a, a === ANVIL ? STITCHER : ANVIL] : [a, b]; };
export const HEALTH = 100, SHIELD = 70, SOAK = .425;
/* far: metres to the target, only a gun with `fade` cares */
export const damageOf = (weapon, head, far = 0) => { const { damage, head: more, fade: f } = GUNS[weapon]; return damage * (head ? more : 1) * (f ? 1 - (1 - f.least) * clamp((far - f.full) / (f.far - f.full), 0, 1) : 1); };
/* The charge of the shield is spent one for one. What it covers costs that much less health, the rest of the bullet all of it.
   sort 1, piercing: past the shield, all of it costs health; 2, shock: the charge is spent twice as fast (pack.js) */
export function wound(body, n, sort = 0) {
  if (sort === 1) { body.hp -= n; return { lost: n, broke: false }; } if (sort === 2) { const drain = Math.min(n * 2, body.shield), lost = drain / 2 * (1 - SOAK) + n - drain / 2; body.shield -= drain; body.hp -= lost; return { lost, broke: drain > 0 && body.shield <= 0 }; }
  const held = Math.min(n, body.shield), lost = held * (1 - SOAK) + n - held; body.shield -= held; body.hp -= lost;
  return { lost, broke: held > 0 && body.shield <= 0 };
}
/* The blast of a frag, a Heavy Fuze: all of the damage up to `full` metres, none from `far` on. It never kills anybody who is unhurt.
   Whoever threw it gets the share `own` of it and always keeps 1 health: a bounce back is a lesson, not a death. */
export const BLAST = { damage: 80, full: 2, far: 7.5, own: .5 };
export const blastAt = d => BLAST.damage * clamp((BLAST.far - d) / (BLAST.far - BLAST.full), 0, 1);
/* not more than leaves `keep` health to this body */
export const spare = (body, n, keep = 1) => { const room = Math.max(0, body.hp - keep), soft = body.shield * (1 - SOAK); return Math.min(n, soft > room ? room / (1 - SOAK) : body.shield + room - soft); };
