/* What a bullet does in the rooms: one table of weapons and one rule of damage, for the player and for the enemies.
   The numbers are those of ARC Raiders: Stitcher and Anvil at level I, 100 health and a medium shield; only the magazine of the
   Stitcher (there 20) and its reload (there 3 s) are the owner's (2026-12-24). They never
   depend on the difficulty; a harder fight comes from how the enemies shoot and move (foeTune in foe.js). */
import { HIP } from './player.js';
import { clamp } from './util.js';

export const STITCHER = 0, ANVIL = 1;
/* damage: to the body; head: times that for a head; every: seconds between shots; reload: from empty (QUICK with rounds left).
   Kick, side and reload of the Anvil are measured in the owner's video (notes/anvil.md): the view jumps 5.9 degrees up and hardly
   aside and does not come back by itself (`stay`); it loads round by round, `rounds`: seconds to the first, each further one, and the cylinder shut after the last. The rest is
   ours: aimed, heat (how much a shot opens the cone) and calm (how much of that is lost in a second) */
export const GUNS = [
  { name: 'Stitcher', mag: 30, every: 60 / 680, auto: true, damage: 6.5, head: 1.75, reload: 2.2, kick: .0062, side: .0035, hip: HIP.smg, aimed: .0015, heat: .38 },
  { name: 'Anvil', mag: 6, every: 60 / 40, auto: false, damage: 40, head: 2.5, reload: 5.63, rounds: { first: 1.93, each: .7, shut: .2 }, kick: .103, side: .003, stay: true, jolt: true, hip: HIP.pistol, aimed: .001, heat: 1, calm: 1 },
];
export const HEALTH = 100, SHIELD = 70, SOAK = .425;
export const damageOf = (weapon, head) => GUNS[weapon].damage * (head ? GUNS[weapon].head : 1);
/* The charge of the shield is spent one for one. What it covers costs that much less health, the rest of the bullet all of it. */
export function wound(body, n) {
  const held = Math.min(n, body.shield), lost = held * (1 - SOAK) + n - held; body.shield -= held; body.hp -= lost;
  return { lost, broke: held > 0 && body.shield <= 0 };
}
/* The blast of a frag, a Heavy Fuze: all of the damage up to `full` metres, none from `far` on. It never kills anybody who is unhurt.
   Whoever threw it gets the share `own` of it and always keeps 1 health: a bounce back is a lesson, not a death. */
export const BLAST = { damage: 80, full: 2, far: 7.5, own: .5 };
export const blastAt = d => BLAST.damage * clamp((BLAST.far - d) / (BLAST.far - BLAST.full), 0, 1);
/* not more than leaves `keep` health to this body */
export const spare = (body, n, keep = 1) => { const room = Math.max(0, body.hp - keep), soft = body.shield * (1 - SOAK); return Math.min(n, soft > room ? room / (1 - SOAK) : body.shield + room - soft); };
