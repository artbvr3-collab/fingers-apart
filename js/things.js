/* What can be carried in the big levels, one shape each, in metres around 0: the numbers are those of STUFF (core/pack.js). The inventory draws its
   pictures from these (pictures.js), and guns and shields that lie on the floor are these (scene.js). Ten numbers per corner, as in shapes.js. */
import { lathe, box, hex, C } from './shapes.js';
import { frag, can } from './thrown.js';
import { launcher, lying } from './snap.js';
import { guns } from './models.js';
import { FLOATS } from './sculpt.js';
import { LIGHT, HEAVY, SHELLS, PIERCE, SHOCK, ARMS, VEST } from './core/pack.js';

const BRASS = hex('#c9973a'), COPPER = hex('#a5532c'), DARK = hex('#23282c'), GREY = hex('#59646b'), OLIVE = hex('#5b6b46'), BROWN = hex('#6b4a2c'), CLOTH = hex('#e6e2d4'), GLOW = hex('#7fe6ee');
const make = f => { const o = []; f(o); return o; }, moved = (o, x, y, z) => { const q = [...o]; for (let i = 0; i < q.length; i += 10) { q[i] += x; q[i + 1] += y; q[i + 2] += z; } return q; };
/* a cartridge that stands: [radius of the case, its height, radius and height of the bullet, colours] */
const round = (r, h, b, l, shell, tip) => lathe([[0, 0, shell], [r * 1.08, 0, shell], [r * 1.08, h * .05, shell], [r, h * .08, shell], [r, h * .82, shell], [b, h, shell], [b, h, tip], [b * .9, h + l * .45, tip], [b * .5, h + l * .82, tip], [0, h + l, tip]], 16);
const row = (o, list, y = 0) => list.forEach(([x, z, q]) => o.push(...moved(q, x, y, z)));
/* an open box with rounds standing in it */
const tray = (o, w, h, d, body, band) => { box(o, -w, 0, -d, w, h, d, body); box(o, -w - .001, h * .32, -d - .001, w + .001, h * .62, d + .001, band); };
const special = (o, tip, band) => { const q = round(.011, .05, .0085, .03, DARK, tip); row(o, [-.036, -.012, .012, .036].flatMap(x => [[x, -.012, q], [x, .014, q]]), .022); tray(o, .052, .042, .030, DARK, band); };
/* a plate for the chest with its charge behind glass: more of it, the more it holds */
const vest = (o, n, w, h, body) => { box(o, -w, -h, -.022, w, h, .012, body); box(o, -w * .82, h, -.018, -w * .38, h + .055, .008, DARK); box(o, w * .38, h, -.018, w * .82, h + .055, .008, DARK); if (n > 1) for (const s of [-1, 1]) box(o, s > 0 ? w : -w - .030, -h * .78, -.018, s > 0 ? w + .030 : -w, h * .55, .006, GREY); if (n > 2) box(o, -w * .8, -h - .050, -.018, w * .8, -h, .006, GREY); box(o, -w * .62, -h * .62, .012, w * .62, h * .62, .024, DARK); for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * .046; box(o, -w * .48, y - .015, .024, w * .48, y + .015, .030, GLOW); } };
/* the sculpted guns, without the bones */
const plain = ({ data, index }) => { const o = []; for (const i of index) o.push(...data.slice(i * FLOATS, i * FLOATS + 9), 0); return o; };

const MADE = [
  () => make(o => { box(o, -.13, -.09, -.05, .13, .09, .05, C.red); box(o, -.05, .09, -.012, .05, .108, .012, DARK); box(o, -.050, -.016, .05, .050, .016, .054, C.white); box(o, -.016, -.050, .05, .016, .050, .054, C.white); box(o, -.132, -.004, -.052, .132, .004, .051, DARK); }),
  () => lying(lathe([[0, -.12, DARK], [.030, -.12, DARK], [.030, -.095, DARK], [.024, -.095, C.sun], [.024, .055, C.sun], [.018, .070, C.white], [.018, .088, C.white], [.004, .092, C.steel], [.003, .135, C.steel], [0, .135, C.steel]], 18), 'x'),
  () => make(o => { o.push(...lying(lathe([[0, -.045, CLOTH], [.018, -.045, DARK], [.018, -.047, CLOTH], [.062, -.047, CLOTH], [.066, -.040, CLOTH], [.066, .040, CLOTH], [.062, .047, CLOTH], [.018, .047, CLOTH], [.018, .044, DARK], [0, .044, DARK]], 26), 'z')); box(o, -.010, .052, -.048, .040, .070, .048, C.red); }),
  () => make(o => { o.push(...lathe([[0, -.10, DARK], [.050, -.10, DARK], [.052, -.075, DARK], [.045, -.075, C.aqua], [.045, .060, C.aqua], [.052, .060, DARK], [.050, .085, DARK], [.020, .090, C.steel], [.020, .110, C.steel], [0, .110, C.steel]], 22)); for (const y of [-.045, -.010, .025]) o.push(...lathe([[.046, y, GLOW], [.047, y + .004, GLOW], [.047, y + .016, GLOW], [.046, y + .020, GLOW]], 22)); }),
  frag, can, launcher,
];
MADE[LIGHT] = () => make(o => { const q = round(.0095, .052, .0065, .022, BRASS, COPPER); row(o, [-.042, -.021, 0, .021, .042].flatMap(x => [[x, -.012, q], [x, .012, q]]), .016); tray(o, .056, .046, .028, OLIVE, C.sun); });
MADE[HEAVY] = () => make(o => { const q = round(.014, .062, .012, .030, BRASS, C.steel); row(o, [-.036, 0, .036].flatMap(x => [[x, -.017, q], [x, .017, q]]), .012); tray(o, .058, .040, .038, BROWN, CLOTH); });
MADE[SHELLS] = () => make(o => { const q = lathe([[0, 0, BRASS], [.0195, 0, BRASS], [.0195, .004, BRASS], [.018, .005, BRASS], [.018, .024, BRASS], [.018, .024, C.red], [.018, .084, C.red], [.013, .090, C.red], [0, .087, C.red]], 18); row(o, [[-.044, 0, q], [0, 0, q], [.044, 0, q]]); });
MADE[PIERCE] = () => make(o => special(o, hex('#eef3f5'), C.white)); MADE[SHOCK] = () => make(o => special(o, GLOW, C.aqua));
guns().forEach((g, i) => { MADE[ARMS + i] = () => plain(g.fine); });
[[1, .085, .095, hex('#8d9aa0')], [2, .100, .110, hex('#3f7f86')], [3, .112, .125, hex('#b5672a')]].forEach(([n, w, h, c], i) => { MADE[VEST + i] = () => make(o => vest(o, n, w, h, c)); });
const kept = []; export const thing = k => kept[k] ||= MADE[k]();
