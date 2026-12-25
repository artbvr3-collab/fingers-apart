/* How the grey test map looks: the machines of the factory between plain grey walls, concrete under the open sky. Nothing here is meant to be pretty. */
import { hex } from './shapes.js';
import { factoryDress } from './dress-factory.js';

const grey = v => hex(`#${v.toString(16).padStart(2, '0').repeat(3)}`), inside = { wall: [grey(0x9a), 5], floor: [grey(0x78), 6] };
export const greyDress = { ...factoryDress, look: Object.fromEntries(['grey-gate', 'grey-north', 'grey-store', 'grey-pipes'].map(id => [id, inside])), plain: { wall: [grey(0x8c), 5], floor: [grey(0x84), 6] }, out: { dawn: true, floor: [grey(0x70), 6] }, top: [grey(0x70), 6], crown: undefined, extras() {}, shine: [] };
