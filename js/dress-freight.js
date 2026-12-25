/* How the freight yard looks: grey like the test map (dress-greyfield.js), only the floors and walls of its places are told apart by how bright they are. Nothing here is meant to be pretty yet. */
import { hex } from './shapes.js';
import { greyDress } from './dress-greyfield.js';
import { quayDress } from './dress-quay.js';

const grey = v => hex(`#${v.toString(16).padStart(2, '0').repeat(3)}`), look = (wall, floor, w = 5, f = 6) => ({ wall: [grey(wall), w], floor: [grey(floor), f] });
export const freightDress = { ...greyDress, glass: quayDress.glass, look: {
  'yard-gate': look(0xa2, 0x80), 'yard-ware': look(0x92, 0x74), 'yard-sub': look(0xa8, 0x6a), 'yard-depot': look(0x88, 0x70), 'yard-store': look(0xb0, 0x88), 'yard-tunnel': look(0x6c, 0x58), 'yard-stairs': look(0x9e, 0x7a), 'yard-control': look(0xb4, 0x8c),
}, plain: look(0x8a, 0x7c), out: { dawn: true, floor: [grey(0x72), 6] }, top: [grey(0x76), 6] };
