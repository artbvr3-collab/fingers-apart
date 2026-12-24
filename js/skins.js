/* What the player can wear: the Scavenger, sculpted in models.js, and the Detective, a finished figure from a file. A skin is only a look:
   the hands and the height are the same, and none comes near the red of the enemies. The names stand in core/settings.js, in the order
   of SKINS. Notes: notes/people.md */
import { rod, join } from './sculpt.js';
import { hex } from './shapes.js';
import { TROT } from './moves.js';
import { RUBBER, COLOURS, sculpt, hero, gloves, WHOLE, PACK } from './models.js';

/* parts: the figure; back: what stands out from the body, for its outline; manner: how somebody runs, if not as everybody (moves.js); sling: metres from the middle of the chest back to a gun that is put away; tint: its colours for the capsules that stand for it in the mirrors on the floor */
const tints = (suit, plate, pack, head, eyes, legs, boots) => ({ suit, plate, pack, head, eyes, legs, boots });
export const SKINS = [
  { id: 'hero', parts: hero, back: [PACK, rod([-.18, 1.035, -.160], [.18, 1.035, -.160], .047)], tint: tints(COLOURS.jacket, COLOURS.rig, COLOURS.pack, COLOURS.helmet, COLOURS.muffs, COLOURS.trousers, COLOURS.boot) },
  /* a figure from outside: `file` holds all of it but the hands, which have to close around our guns. No lamps: her shoulders are narrower than the place they hang at */
  { id: 'detective', file: 'people/detective', manner: TROT, sling: .165, parts: () => gloves(hex('#20262c'), RUBBER), back: [], tint: tints(hex('#b9b2a4'), hex('#b9b2a4'), hex('#2a323a'), hex('#c9a86a'), hex('#c8a390'), hex('#2a323a'), hex('#20262c')) },
];
/* the player is always near the camera and needs all corners; made in small steps like the others */
export const wear = s => sculpt(s.parts(), join(.03, WHOLE, ...s.back), true);
