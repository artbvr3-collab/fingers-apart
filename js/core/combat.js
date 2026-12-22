/* What a bullet does in the rooms: one table of weapons and one rule of damage, for the player and for the enemies.
   The numbers are those of ARC Raiders: Stitcher and Anvil at level I, 100 health and a medium shield. They never
   depend on the difficulty; a harder fight comes from how the enemies shoot and move (foeTune in foe.js). */
import { HIP } from './player.js';

export const STITCHER = 0, ANVIL = 1;
/* damage: to the body; head: times that for a head; every: seconds between shots; reload: from empty (QUICK with rounds left).
   The sources disagree about the reload of the Anvil, 2.5 or 5.5 s. The rest is ours: kick and side (recoil), aimed,
   heat (how much a shot opens the cone) and calm (how much of that is lost in a second) */
export const GUNS = [
  { name: 'Stitcher', mag: 20, every: 60 / 680, auto: true, damage: 6.5, head: 1.75, reload: 3, kick: .0062, side: .0035, hip: HIP.smg, aimed: .0015, heat: .38 },
  { name: 'Anvil', mag: 6, every: 60 / 40, auto: false, damage: 40, head: 2.5, reload: 2.5, kick: .021, side: .006, jolt: true, hip: HIP.pistol, aimed: .001, heat: 1, calm: 1 },
];
export const HEALTH = 100, SHIELD = 70, SOAK = .425;
export const damageOf = (weapon, head) => GUNS[weapon].damage * (head ? GUNS[weapon].head : 1);
/* The charge of the shield is spent one for one. What it covers costs that much less health, the rest of the bullet all of it. */
export function wound(body, n) {
  const held = Math.min(n, body.shield), lost = held * (1 - SOAK) + n - held; body.shield -= held; body.hp -= lost;
  return { lost, broke: held > 0 && body.shield <= 0 };
}
