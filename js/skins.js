/* What the player can wear: the Scavenger, sculpted in models.js, and three finished figures from files (Detective, Astronaut, Andromeda). A skin is only a look:
   the hands and the height are the same, and none comes near the red of the enemies. The names stand in core/settings.js, in the order
   of SKINS. Notes: notes/people.md */
import { rod, join } from './sculpt.js';
import { hex } from './shapes.js';
import { TROT, STRIDE } from './moves.js';
import { RUBBER, COLOURS, sculpt, hero, gloves, WHOLE, PACK } from './models.js';

/* parts: the figure; back: what stands out from the body, for its outline; manner: how somebody runs, if not as everybody (moves.js); sling: metres from the middle of the chest back to a gun that is put away; hip: metres to the side to the pistol at the belt; cape: a short cape hangs from the shoulders (cape.js); tint: its colours for the capsules that stand for it in the mirrors on the floor */
const tints = (suit, plate, pack, head, eyes, legs, boots) => ({ suit, plate, pack, head, eyes, legs, boots });
export const SKINS = [
  { id: 'hero', manner: STRIDE, parts: hero, back: [PACK, rod([-.18, 1.035, -.160], [.18, 1.035, -.160], .047)], tint: tints(COLOURS.jacket, COLOURS.rig, COLOURS.pack, COLOURS.helmet, COLOURS.muffs, COLOURS.trousers, COLOURS.boot) },
  /* a figure from outside: `file` holds all of it but the hands, which have to close around our guns. No lamps: her shoulders are narrower than the place they hang at */
  { id: 'detective', file: 'people/detective', manner: TROT, sling: .15, parts: () => gloves(hex('#20262c'), RUBBER), back: [], tint: tints(hex('#b9b2a4'), hex('#b9b2a4'), hex('#2a323a'), hex('#c9a86a'), hex('#c8a390'), hex('#2a323a'), hex('#20262c')) },
  /* a dark suit with amber stripes, a mirror of a helmet and a bottle on the back, so a gun that is put away hangs further out */
  { id: 'astronaut', file: 'people/astronaut', manner: TROT, sling: .21, hip: .19, parts: () => gloves(hex('#4a2a20'), RUBBER), back: [], tint: tints(hex('#1b2c36'), hex('#1b2c36'), hex('#5a5a5c'), hex('#0c0b10'), hex('#1a1820'), hex('#1b2c36'), hex('#4a2a20')) },
  /* a robot with a short cape over one shoulder */
  { id: 'andromeda', file: 'people/andromeda', manner: STRIDE, cape: true, sling: .235, hip: .19, parts: () => gloves(hex('#33373a'), RUBBER), back: [], tint: tints(hex('#1a2a44'), hex('#1a2a44'), hex('#4c3d28'), hex('#101318'), hex('#101318'), hex('#3a3d40'), hex('#1a2a44')) },
];
/* the player is always near the camera and needs all corners; made in small steps like the others */
export const wear = s => sculpt(s.parts(), join(.03, WHOLE, ...s.back), true);
