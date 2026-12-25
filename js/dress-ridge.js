/* How Hallam Ridge looks. For now only grey: every area plain concrete, machines from the factory, plain boxes for what is made for this level. */
import { box, hex } from './shapes.js';
import { DRAW } from './house.js';
import { factoryDress } from './dress-factory.js';
import { quayDress } from './dress-quay.js';

const grey = v => hex(`#${v.toString(16).padStart(2, '0').repeat(3)}`), rail = hex('#6a7076');
/* a plain box of one colour */
const block = (col, m = 5) => (o, b) => box(o, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, col, m);
const made = { ...DRAW, ...factoryDress.made, mirror: block(hex('#59626a'), 8), leaf: block(grey(0x70), 5), crucible: block(hex('#3a3d42'), 8), rock: block(hex('#8a7f6c'), 5), salt: block(hex('#c8d4da'), 5), vat: block(hex('#a89a96'), 5), mould: block(hex('#6b6154'), 5), post: block(hex('#b59a3a'), 3), frame: block(hex('#7f8a94'), 8), fin: block(hex('#7d6a5c'), 8) };
export const ridgeDress = { ...factoryDress, look: {}, plain: { wall: [grey(0x96), 5], floor: [grey(0x80), 6] }, made, glass: quayDress.glass, paint: { ...factoryDress.paint, hand: rail, sill: rail }, out: { dawn: true, floor: [grey(0x86), 6] }, top: [grey(0x78), 6], crown: undefined, extras() {}, shine: [] };
