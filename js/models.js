/* What people look like: the scavenger the player moves, three crews of enemies, and the four weapons. Sculpted once around the
   skeleton at rest (bones.js), in metres [right, up, forward]. The three looks of the enemies are only looks: all of them have
   the same body and fill the same hit shapes, about .3 m around the body and .15 m around the head. */
import { egg, rod, brick, disc, hoop, half, join, both, cut, grow, pair, slab, put, carve, carving, block, tube, FLOATS } from './sculpt.js';
import { ARM, LEG, BONE, HEAD, HIP, REST, SHOULDER, SLOPE, spot } from './bones.js';
import { hex } from './shapes.js';
import { clamp, smooth } from './core/util.js';

/* materials of the shader (glsl-people.js) */
export const CLOTH = 0, LEATHER = 1, PAINT = 2, STEEL = 3, TAPE = 4, VISOR = 5, LAMP = 6, RUBBER = 7, SKIN = 8;
const { pelvis, spine, chest, neck, head, arm, leg } = BONE, on = b => () => [b, b, 0];
/* bones that follow each other: 0 is the first of them, 1.5 half way between the second and the third */
const chain = (list, k) => { k = clamp(k, 0, list.length - 1.001); const i = Math.floor(k); return [list[i], list[i + 1], k - i]; };
const steps = (v, ...at) => { for (let i = 0; i + 1 < at.length; i++) if (v < at[i + 1]) return i + clamp((v - at[i]) / (at[i + 1] - at[i]), 0, 1); return at.length - 1; };
const trunk = (x, y) => chain([pelvis, spine, chest], steps(y, .96, 1.12, 1.27));
/* metres along the arm from the shoulder, and away from its middle */
const alongArm = (x, y, z) => { x = Math.abs(x) - SHOULDER[0]; y -= SHOULDER[1]; const t = x * SLOPE[0] + y * SLOPE[1]; return [t, Math.hypot(x - t * SLOPE[0], y - t * SLOPE[1], z)]; };
const sleeve = (x, y, z) => { const [t, r] = alongArm(x, y, z), k = steps(t, -.05, .035, .11, ARM[0] - .06, ARM[0], ARM[0] + .06) * smooth(.115, .08, r), b = arm[+(x < 0)]; return k <= 0 ? trunk(x, y) : chain([chest, b, b + 1, b + 1, b + 2, b + 3], k); };
const trouser = (x, y) => { const b = leg[+(x < 0)], k = steps(HIP[1] - y, -.05, .03, .14, LEG[0] - .08, LEG[0], LEG[0] + .08) * (y > .8 ? smooth(.0, .05, Math.abs(x)) : 1); return chain([pelvis, b, b + 1, b + 1, b + 2, b + 3], k); };
const limbOf = (list, i) => x => { const b = list[+(x < 0)] + i; return [b, b, 0]; };

const near = 1e-9, ap = (t, e = 1, side = 0) => [e * (SHOULDER[0] + SLOPE[0] * t) + e * side * .768, SHOULDER[1] + SLOPE[1] * t + side * .64, near];   // a place on the arm, `side` metres outwards
/* folds of cloth: where a joint bends and where it is gathered */
const folds = (f, deep = 1) => (x, y, z) => {
  const [t, r] = alongArm(x, y, z), sleeve = r < .12, leg = y < .8, a = sleeve ? Math.exp(-(((t - ARM[0]) / .09) ** 2)) + .7 * Math.exp(-(((t - .49) / .05) ** 2)) : 0, w = sleeve ? 0 : Math.exp(-(((y - 1.03) / .07) ** 2)), k = leg ? .8 * Math.exp(-(((y - .485) / .12) ** 2)) + 1.1 * Math.exp(-(((y - .385) / .045) ** 2)) : 0; if (a + w + k < .02) return f(x, y, z);
  const turn = sleeve ? Math.atan2(z, r) : leg ? Math.atan2(z, Math.abs(x) - .1) : Math.atan2(z, x), some = .5 + .5 * Math.sin(turn * 2 + (x < 0 ? 1 : 0) + y * 9);   // a fold never goes all the way round
  return f(x, y, z) + deep * some * (a * .0062 * Math.sin(t * 88 + Math.sin(turn + 1) * 2.4) + (w * .006 + k * .0085) * Math.sin(y * 74 + Math.sin(turn + (x < 0 ? 2 : 0)) * 2.6));
};

const S = 1.0, TORSO = join(.05, egg(0, 1.30, -.008, .165, .205, .112), egg(0, 1.08, 0, .142, .17, .102), egg(0, .95, -.004, .155, .11, .112), pair(rod([.045, 1.468, -.016], [.160, 1.434, -.004], .058, .062)));
const ARMS = pair(join(.02, rod(ap(0), ap(ARM[0]), .066, .054), rod(ap(ARM[0]), ap(.53), .053, .044)));
const LEGS = join(.025, egg(0, .915, -.006, .160, .10, .118), pair(join(.02, rod([.094, .87, -.006], [.101, .495, .002], .094, .074), rod([.101, .495, .002], [.1, .30, -.008], .073, .060))));
const COAT = join(.03, TORSO, ARMS, both(.012, egg(0, .97, -.004, .180, .30, .134), half(0, -1, 0, -.852), half(0, 1, 0, 1.06)));
const JACKET = folds(COAT), BOX = { trunk: [-.26, .84, -.18, .26, 1.54, .18], coat: [-.60, .84, -.18, .60, 1.54, .18], legs: [-.22, .12, -.16, .22, 1.05, .16], head: [-.18, 1.46, -.2, .18, 1.92, .24] };
const both2 = (x0, y0, z0, x1, y1, z1) => [-x1, y0, z0, x1, y1, z1];
/* a piece of the arm between two places along it, `t` thicker than the sleeve */
const cuff = (from, to, t, k = .008) => both(k, grow(COAT, t), (x, y, z) => { const [l, r] = alongArm(x, y, z); return Math.max(from - l, l - to, r - .092); });   // not the side of the chest
const armBox = (a, b, r = .09) => { const p = ap(a), q = ap(b); return [-q[0] - r, q[1] - r, -r, q[0] + r, p[1] + r, r]; };

/* a closed hand in a glove, holding something as thick as a grip that runs from the thumb side down */
const fist = e => { const X = (p, y, z) => [e * p, y, z], f = [.030, .010, -.010, -.030].map((z, i) => { const l = [0, .004, .002, -.006][i], r = [.0125, .013, .0125, .0115][i]; return join(.006, rod(X(-.004, .062, z), X(.006, .110 + l, z), r), rod(X(.006, .110 + l, z), X(.044, .112 + l, z), r, r - .001), rod(X(.044, .112 + l, z), X(.052, .080, z), r - .001, r - .002)); }); return join(.012, brick(X(-.004)[0], .048, -.001, .017, .046, .041, .015), join(.004, ...f), rod(X(.006, .028, .030), X(.026, .066, .046), .0155, .013), rod(X(.026, .066, .046), X(.050, .088, .036), .013, .011), rod([0, -.02, 0], [0, .02, 0], .031, .027)); };
/* the open hand that lies on an edge: fingers ahead, bent a little at the first joint, the thumb beside them */
const flat = e => { const X = (p, y, z) => [e * p, y, z], f = [.031, .010, -.011, -.032].map((z, i) => { const l = [0, .006, .003, -.010][i], r = [.0125, .013, .0125, .0115][i]; return join(.005, rod(X(-.004, .062, z), X(-.002, .106 + l, z * 1.08), r), rod(X(-.002, .106 + l, z * 1.08), X(.020, .142 + l, z * 1.12), r - .001, r - .003)); }); return join(.012, brick(X(-.004)[0], .048, -.001, .017, .046, .041, .015), join(.004, ...f), rod(X(.004, .026, .030), X(.012, .062, .056), .0155, .013), rod(X(.012, .062, .056), X(.020, .092, .062), .013, .010), rod([0, -.02, 0], [0, .02, 0], .031, .027)); };
const gloves = (colour, stuff) => [[fist, BONE.fist], [flat, BONE.palm]].flatMap(([hand, bone]) => [0, 1].map(i => ({ f: put(REST.limbs[i].arm[2], hand(i ? -1 : 1)), box: i ? [-.68, .84, -.1, -.46, 1.1, .1] : [.46, .84, -.1, .68, 1.1, .1], cell: hand === flat ? .0072 : .0058, colour, stuff, bones: on(bone[i]) })));
/* boots with a sole of their own; the foot turns against the shaft */
const FOOT = pair(both(.012, join(.03, rod([.1, .042, -.022], [.102, .026, .118], .049, .043), egg(.1, .05, .0, .05, .06, .06)), half(0, -1, 0, .015)));
const boots = (colour, sole, stuff = LEATHER) => [
  { f: pair(join(.02, both(.012, rod([.1, .37, -.008], [.1, .08, -.004], .073, .054), half(0, 1, 0, .345)), both(.004, rod([.1, .37, -.008], [.1, .08, -.004], .080, .060), slab(1, .300, .328)), both(.004, rod([.1, .37, -.008], [.1, .08, -.004], .079, .060), slab(1, .135, .158)))), box: both2(0, .01, -.1, .19, .37, .09), cell: .0095, colour, stuff, bones: limbOf(leg, 3) },
  { f: FOOT, box: both2(0, -.03, -.1, .17, .13, .18), cell: .0095, colour, stuff, bones: limbOf(leg, 4) },
  { f: both(.005, grow(FOOT, .007), slab(1, -.017, .012)), box: both2(0, -.03, -.1, .17, .03, .19), cell: .0085, colour: sole, stuff: RUBBER, bones: limbOf(leg, 4), under: grow(FOOT, -.004), small: true }];
const plated = (t, y0, y1, ...more) => both(.008, grow(LEGS, t), slab(1, y0, y1), ...more);   // a plate that follows the leg
const knees = (colour, stuff) => ({ f: pair(join(.008, plated(.014, .42, .59, half(0, 0, -1, -.022), half(1, 0, -.4, .148)), plated(.026, .46, .55, half(0, 0, -1, -.040), half(1, 0, 0, .142), half(-1, 0, 0, -.062)))), box: both2(.01, .37, 0, .2, .6, .13), cell: .0085, colour, stuff, bones: limbOf(leg, 2) });
const belt = (colour, buckle) => [{ f: both(.006, grow(COAT, .013), slab(1, .955, .998)), box: [-.2, .93, -.16, .2, 1.02, .16], cell: .0088, colour, stuff: LEATHER, bones: trunk, under: COAT }, { hard: block([-.026, .952, .118], [.026, 1.0, .136], buckle, STEEL, pelvis) }];

const LID = brick(0, 1.435, -.200, .155, .050, .092, .036), PACK = join(.014, brick(0, 1.17, -.205, .150, .235, .086, .045), LID);
/* the scavenger: work jacket, chest rig, a tall pack with reflecting stripes, a knitted cap, a lamp on each shoulder strap.
   Head and pack as large as those of the figure in ARC Raiders (notes/people.md) */
const H = [HEAD[0], HEAD[1] + .02, HEAD[2]];
export const COLOURS = { jacket: hex('#3f6f78'), trousers: hex('#4a4438'), rig: hex('#2a2621'), pack: hex('#c4571d'), lid: hex('#8d3d17'), roll: hex('#7c7a52'), helmet: hex('#d9971c'), fold: hex('#b87614'), skin: hex('#a9775a'), hair: hex('#2c211b'), muffs: hex('#23272a'), glove: hex('#a9743c'), boot: hex('#4b3222'), sole: hex('#17181a'), pad: hex('#26292c'), tape: hex('#dfe8da'), scarf: hex('#a63a22'), hood: hex('#33383a'), cargo: hex('#3b372c'), steel: hex('#8f989c') };
/* the two lamps on the shoulder straps: the flashlight comes from the lit one (figure.js), so they are the same with every skin */
const lamps = (c = COLOURS) => [1, -1].flatMap(e => [{ hard: tube(e * .15, 1.520, [[-.032, .018], [-.026, .023], [.034, .023], [.044, .030], [.076, .030], [.078, .027]], c.muffs, PAINT, chest) }, { hard: tube(e * .15, 1.520, [[.0765, .0262], [.0795, .0262]], c.tape, LAMP, chest) }, { hard: tube(e * .15, 1.520, [[.046, .0312], [.051, .0312]], c.tape, LAMP, chest) }, { hard: block([e * .15 - .010, 1.478, .0], [e * .15 + .010, 1.502, .04], c.rig, STEEL, chest) }]);
function hero() {
  const c = COLOURS, strap = (f, x0, x1, t) => both(.006, grow(f, t), pair(slab(0, x0, x1))), face = egg(0, H[1] - .025, H[2], .072, .112, .090), cap = join(.03, egg(0, H[1] - .006, H[2] - .006, .081, .104, .100), egg(0, H[1] + .052, H[2] - .040, .060, .050, .062)), brim = y => (H[1] + y) * .985 - H[2] * .17;   // brim: a plane through the cap, lower at the back
  return [
    { f: JACKET, box: BOX.coat, cell: .0112, colour: c.jacket, stuff: CLOTH, bones: sleeve }, { f: folds(LEGS, 1.2), box: BOX.legs, cell: .0118, colour: c.trousers, stuff: CLOTH, bones: trouser },
    { f: join(.02, hoop([0, 1.520, -.008], [0, 1, .24], .068, .037), egg(0, 1.475, .055, .07, .05, .05), egg(.0, 1.505, -.070, .088, .050, .045)), box: [-.13, 1.4, -.14, .13, 1.59, .13], cell: .0098, colour: c.scarf, stuff: CLOTH, bones: (x, y) => chain([chest, neck, head], steps(y, 1.47, 1.54, 1.64)) },
    { f: join(.02, strap(COAT, .072, .112, .012), both(.008, grow(COAT, .011), slab(1, 1.13, 1.30), half(0, 0, -1, -.015), slab(0, -.187, .187))), box: [-.2, 1.05, -.16, .2, 1.56, .16], cell: .0092, colour: c.rig, stuff: LEATHER, bones: trunk, under: COAT },
    { f: pair(join(.004, brick(.052, 1.165, .125, .041, .056, .025, .012), brick(.052, 1.205, .130, .044, .022, .026, .010))), box: [-.12, 1.09, .06, .12, 1.25, .18], cell: .0085, colour: hex('#3a342b'), stuff: CLOTH, bones: on(chest) },
    ...belt(c.rig, c.steel), { f: join(.008, brick(-.165, .955, .05, .026, .042, .036, .012), brick(.155, .945, -.055, .028, .046, .04, .012), brick(-.10, .955, -.125, .04, .042, .022, .012)), box: [-.21, .89, -.17, .21, 1.02, .11], cell: .0088, colour: hex('#3a342b'), stuff: CLOTH, bones: on(pelvis) },
    { f: PACK, box: [-.19, .91, -.33, .19, 1.51, -.09], cell: .0112, colour: c.pack, stuff: CLOTH, bones: on(chest) }, { f: both(.008, grow(LID, .006), half(0, -1, 0, -1.402)), box: [-.19, 1.37, -.32, .19, 1.52, -.08], cell: .0105, colour: c.lid, stuff: CLOTH, bones: on(chest) },
    { f: join(.006, brick(0, 1.075, -.298, .092, .100, .020, .015), pair(brick(.162, 1.085, -.200, .024, .105, .054, .017))), box: [-.21, .95, -.34, .21, 1.21, -.12], cell: .0095, colour: c.lid, stuff: CLOTH, bones: on(chest) },
    { f: both(.004, grow(PACK, .006), pair(slab(0, .104, .124)), half(0, 0, 1, -.17)), box: [-.14, .91, -.33, .14, 1.52, -.14], cell: .0088, colour: c.rig, stuff: LEATHER, bones: on(chest), under: PACK, small: true },
    { hard: block([-.092, 1.262, -.2985], [.092, 1.292, -.286], c.tape, TAPE, chest, { bevel: .002 }) }, { hard: block([-.068, 1.088, -.3245], [.068, 1.112, -.312], c.tape, TAPE, chest, { bevel: .002 }) },
    { f: join(.006, rod([-.14, .885, -.195], [.14, .885, -.195], .050), disc([.142, .885, -.195], [1, 0, 0], .043, .046, .02), disc([-.142, .885, -.195], [1, 0, 0], .043, .046, .02)), box: [-.2, .82, -.26, .2, .95, -.13], cell: .0100, colour: c.roll, stuff: CLOTH, bones: on(chest) }, { f: pair(disc([.09, .885, -.195], [1, 0, 0], .0535, .010)), box: [-.11, .82, -.26, .11, .95, -.13], cell: .0078, colour: c.rig, stuff: LEATHER, bones: on(chest), under: pair(disc([.09, .885, -.195], [1, 0, 0], .047, .05)), small: true },
    { f: cuff(.154, .184, .0055, .005), box: armBox(.155, .183), cell: .0065, colour: c.tape, stuff: TAPE, bones: sleeve, under: COAT, small: true }, { f: cuff(.485, .53, .009, .012), box: armBox(.485, .53), cell: .0070, colour: c.rig, stuff: LEATHER, bones: sleeve, small: true }, { f: join(.010, both(.020, cuff(ARM[0] - .066, ARM[0] + .066, .013, .020), half(0, 0, 1, -.002)), both(.014, cuff(ARM[0] - .036, ARM[0] + .036, .020, .014), half(0, 0, 1, -.024))), box: armBox(ARM[0] - .06, ARM[0] + .06), cell: .0068, colour: c.pad, stuff: RUBBER, bones: limbOf(arm, 2) }, ...gloves(c.glove, LEATHER), ...boots(c.boot, c.sole), knees(c.pad, RUBBER), { f: pair(join(.005, brick(.186, .665, -.006, .020, .076, .056, .012), brick(.189, .722, -.006, .022, .018, .058, .008))), box: both2(.14, .56, -.09, .24, .77, .08), cell: .0092, colour: c.cargo, stuff: CLOTH, bones: limbOf(leg, 1) },
    { f: join(.02, face, rod([0, 1.50, -.014], [0, 1.63, .004], .058, .056), pair(egg(.077, H[1] - .030, H[2] - .006, .011, .031, .019))), box: BOX.head, cell: .0092, colour: c.skin, stuff: SKIN, bones: (x, y) => chain([chest, neck, head], steps(y, 1.48, 1.55, 1.62)) },
    { f: both(.006, join(.02, grow(face, .007), egg(0, H[1] - .062, H[2] - .056, .060, .050, .040)), half(0, 0, 1, H[2] + .002), half(0, -1, 0, -(H[1] - .098)), (x, y, z) => .024 - Math.hypot(Math.abs(x) - .077, (y - H[1] + .030) * .7, z - H[2] + .006)), box: BOX.head, cell: .0085, colour: c.hair, stuff: CLOTH, bones: on(head) },
    { f: join(.008, brick(0, H[1] - .066, H[2] + .070, .046, .034, .032, .022), pair(disc([.042, H[1] - .076, H[2] + .082], [.75, -.1, .65], .023, .016, .006))), box: [-.12, 1.55, .04, .12, 1.7, .2], cell: .0078, colour: c.muffs, stuff: RUBBER, bones: on(head) },
    { f: pair(brick(.034, H[1] - .004, H[2] + .082, .032, .022, .016, .012)), box: [-.1, 1.62, .06, .1, 1.76, .18], cell: .0068, colour: hex('#1c2f36'), stuff: PAINT, bones: on(head) },
    { f: both(.010, (x, y, z) => cap(x, y, z) + .0014 * Math.sin(Math.atan2(x, z) * 34), half(0, -.985, .17, -brim(-.014))), box: BOX.head, cell: .0072, colour: c.helmet, stuff: CLOTH, bones: on(head) },
    { f: both(.005, grow(cap, .0055), half(0, -.985, .17, -brim(-.020)), half(0, .985, -.17, brim(.030))), box: BOX.head, cell: .0078, colour: c.fold, stuff: CLOTH, bones: on(head) }, { f: both(.003, grow(cap, .0075), half(0, -.985, .17, -brim(.000)), half(0, .985, -.17, brim(.010))), box: BOX.head, cell: .0066, colour: c.tape, stuff: TAPE, bones: on(head), under: grow(cap, .004), small: true },
    ...lamps(), { hard: tube(-.128, 0, [[-.001, .0035], [.001, .0035]], c.muffs, STEEL, chest, 6) } ].filter(Boolean);
}

/* what all enemies share: a dark suit under worn red plates */
export const FOES = { suit: hex('#69342b'), red: hex('#a02a1b'), deep: hex('#6e2118'), iron: hex('#566068'), dark: hex('#2b3034'), bone: hex('#9d937c'), hood: hex('#7c2a1c'), sole: hex('#141517'), visor: [2.4, .92, .17], ember: [.088, .012, .006] };
const PLATE = grow(TORSO, .020), arch = join(.02, egg(0, 1.52, 0, .098, .085, .12), pair(rod([.215, 1.40, 0], [.215, 1.2, 0], .062, .07)));   // room for the neck and the arms
const guard = (from, to, t, out) => both(.008, cuff(from, to, t), (x, y, z) => -((Math.abs(x) - SHOULDER[0]) * .768 + (y - SHOULDER[1]) * .64) * out - z * .6 * 0 - .012);
/* heads of a person's size: the masks are sculpted a little larger and drawn together towards the neck */
const SLIM = .9, LOW = 1.59, slim = f => f && ((x, y, z) => f(x / SLIM, LOW + (y - LOW) / SLIM, mid + (z - mid) / SLIM) * SLIM), masked = on(head), ofHead = p => p.bones === masked || p.mask ? { ...p, f: slim(p.f), under: slim(p.under) } : p;
function foe(o) {
  const c = FOES, plates = o.plates;
  return [
    { f: JACKET, box: BOX.coat, cell: .0122, colour: o.suit || c.suit, stuff: CLOTH, bones: sleeve }, { f: folds(LEGS, 1), box: BOX.legs, cell: .0128, colour: o.suit || c.suit, stuff: CLOTH, bones: trouser },
    { f: cut(.012, both(.012, PLATE, slab(1, 1.215, 1.47)), arch, slab(2, -.022, .012)), box: [-.22, 1.18, -.18, .22, 1.52, .18], cell: .0095, colour: plates, stuff: PAINT, bones: on(chest), under: TORSO },
    { f: cut(.006, both(.010, grow(TORSO, .013), slab(1, 1.035, 1.205), pair(half(.92, .39, 0, .5225))), slab(1, 1.087, 1.094), slab(1, 1.142, 1.149), slab(2, -.03, .03)), box: [-.2, 1.0, -.17, .2, 1.24, .17], cell: .0088, colour: c.iron, stuff: PAINT, bones: trunk, under: TORSO },
    ...belt(c.dark, c.iron), { f: pair(join(.004, brick(.075, 1.10, .118, .030, .044, .022, .010), brick(.145, .945, .055, .028, .046, .034, .012))), box: [-.2, .87, .02, .2, 1.17, .17], cell: .0088, colour: c.dark, stuff: LEATHER, bones: trunk },
    { f: pair(both(.010, grow(join(.05, LEGS, COAT), .024), slab(1, .745, .950), half(-.9, 0, -.43, -.118), half(.5, -.866, .2, -.575 + .0), half(0, 0, -1, .075))), box: both2(.0, .72, -.12, .25, .97, .18), cell: .0095, colour: o.skirt || plates, stuff: PAINT, bones: limbOf(leg, 0), under: grow(LEGS, -.02) },
    { f: guard(.33, .50, .015, 1), box: armBox(.33, .50), cell: .0092, colour: plates, stuff: PAINT, bones: limbOf(arm, 3) }, { f: pair(both(.008, rod([.1, .40, -.006], [.1, .10, .0], .086, .068), slab(1, .165, .405), half(0, 0, -1, -.008))), box: both2(.0, .14, -.02, .2, .44, .1), cell: .0098, colour: o.shin || c.iron, stuff: PAINT, bones: limbOf(leg, 3) },
    ...gloves(c.dark, RUBBER), ...boots(c.dark, c.sole, RUBBER), knees(plates, PAINT), { f: brick(0, 1.29, -.150, .034, .115, .026, .014), box: [-.06, 1.15, -.2, .06, 1.43, -.1], cell: .0085, colour: c.dark, stuff: RUBBER, bones: on(chest) }, ...o.parts.map(ofHead) ];
}
const shoulders = (f, colour, stuff = PAINT, cell = .0095) => ({ f: pair(f), box: both2(.04, 1.28, -.14, .33, 1.58, .14), cell, colour, stuff, bones: limbOf(arm, 0) });
const top = HEAD[1] + .02, mid = HEAD[2], glow = (f, box, cell = .006) => ({ f, box, cell, colour: [1, 1, 1], stuff: VISOR, bones: masked, bare: true });
const NECKS = { f: rod([0, 1.46, -.008], [0, 1.62, .005], .080, .070), box: [-.1, 1.4, -.1, .09, 1.7, .1], cell: .0112, colour: FOES.dark, stuff: CLOTH, bones: (x, y) => chain([chest, neck, head], steps(y, 1.47, 1.54, 1.60)) };

/* a wedge of a welding mask with one long slit, square shoulders */
function welder() {
  const c = FOES, skull = egg(0, top + .012, mid - .022, .112, .138, .122), wedge = both(.014, egg(0, top - .018, mid + .0, .138, .178, .152), half(.45, 0, .893, .142), half(-.45, 0, .893, .142), half(0, .50, .866, (top + .062) * .5 + (mid + .118) * .866), half(0, -.42, .907, -(top - .045) * .42 + (mid + .118) * .907), half(0, 0, -1, -(mid + .012)), half(0, -1, 0, -1.545)), slit = brick(0, top + .022, mid + .118, .088, .016, .08, .006);
  return foe({ plates: c.red, parts: [NECKS, { f: skull, box: BOX.head, cell: .0105, colour: c.dark, stuff: LEATHER, bones: masked }, { f: cut(.004, wedge, slit), box: BOX.head, cell: .0078, colour: c.red, stuff: PAINT, bones: masked },
    { f: join(.006, both(.006, grow(skull, .010), slab(0, -.016, .016), half(0, -1, 0, -top)), pair(disc([.122, top + .012, mid + .008], [1, 0, 0], .030, .014, .006))), box: BOX.head, cell: .0078, colour: c.iron, stuff: STEEL, bones: masked }, glow(both(.003, grow(wedge, -.010), grow(slit, .004)), [-.12, top - .02, mid, .12, top + .07, mid + .16], .0055),
    { f: cut(.008, both(.010, join(.02, hoop([0, 1.520, -.006], [0, 1, .14], .086, .034), hoop([0, 1.485, -.006], [0, 1, .14], .105, .030)), half(0, .985, .17, 1.548)), rod([0, 1.4, -.006], [0, 1.7, .0], .076)), box: [-.16, 1.43, -.16, .16, 1.59, .16], cell: .0092, colour: c.iron, stuff: PAINT, bones: on(chest) }, shoulders(cut(.008, brick(.222, 1.452, -.002, .068, .052, .078, .020), grow(rod(ap(-.02), ap(.2), .064, .06), 0)), c.red), shoulders(brick(.236, 1.502, -.002, .050, .010, .058, .006), c.bone, PAINT, .0085)] });
}
/* a hood over a gas mask with two round glasses, a ragged collar over the shoulders */
function hooded() {
  const c = FOES, out = join(.05, egg(0, top + .004, mid - .024, .132, .150, .138), rod([0, top + .07, mid - .05], [0, top + .115, mid - .125], .060, .022), rod([0, 1.57, -.03], [0, 1.48, -.03], .10, .12)), hood = cut(.022, out, egg(0, top - .014, mid + .125, .080, .118, .118)), glass = pair(disc([.043, top + .018, mid + .094], [.36, .05, .93], .030, .016, .004)), rag = (x, y, z) => 1.335 + .028 * Math.sin(Math.atan2(z, Math.abs(x)) * 9 + (x < 0 ? 2 : 0)) - y;
  return foe({ plates: c.iron, skirt: c.hood, shin: c.deep, parts: [{ f: join(.018, egg(0, top - .012, mid + .012, .084, .115, .092), rod([0, top - .058, mid + .07], [0, top - .066, mid + .100], .040, .034)), box: BOX.head, cell: .0088, colour: c.dark, stuff: RUBBER, bones: masked }, { f: hood, box: BOX.head, cell: .0092, colour: c.hood, stuff: CLOTH, bones: (x, y) => chain([chest, neck, head], steps(y, 1.49, 1.55, 1.60)), mask: true },
    { f: ((f, w) => (x, y, z) => f(x, y, z) + w(x, y, z))(both(.012, grow(join(.05, COAT, egg(0, 1.46, -.01, .15, .07, .11)), .020), rag, pair(half(.64, -.768, 0, SHOULDER[0] * .64 - SHOULDER[1] * .768 + .095))), (x, y, z) => .0065 * Math.sin(Math.atan2(z, x) * 11 + y * 16) * smooth(1.52, 1.38, y)), box: [-.32, 1.24, -.2, .32, 1.6, .2], cell: .0105, colour: c.hood, stuff: CLOTH, bones: sleeve, under: COAT },
    { f: pair(cut(.003, disc([.043, top + .018, mid + .096], [.36, .05, .93], .038, .018, .006), disc([.043, top + .018, mid + .096], [.36, .05, .93], .0285, .05, .002))), box: [-.12, top - .04, mid + .04, .12, top + .08, mid + .15], cell: .0058, colour: c.iron, stuff: STEEL, bones: masked }, glow(glass, [-.1, top - .03, mid + .05, .1, top + .07, mid + .14]),
    { f: join(.004, disc([0, top - .072, mid + .128], [0, -.18, .98], .037, .024, .006), disc([0, top - .076, mid + .154], [0, -.18, .98], .028, .008, .004)), box: [-.06, top - .13, mid + .08, .06, top - .02, mid + .18], cell: .0068, colour: c.bone, stuff: PAINT, bones: masked }] });
}
/* a round helmet with a band of glass from side to side, a thick ring around the neck */
function diver() {
  const c = FOES, dome = egg(0, top + .004, mid - .010, .134, .148, .142), window = both(.010, slab(1, top - .004, top + .048), half(0, 0, -1, -(mid + .020)));
  return foe({ plates: c.red, shin: c.red, skirt: c.iron, parts: [NECKS, { f: both(.012, dome, half(0, -1, 0, -1.565)), box: BOX.head, cell: .0098, colour: c.bone, stuff: PAINT, bones: masked }, { f: both(.006, grow(dome, .008), grow(window, .014)), box: BOX.head, cell: .0078, colour: c.dark, stuff: RUBBER, bones: masked, under: dome }, glow(both(.004, grow(dome, .0115), window), BOX.head, .0068),
    { f: both(.006, grow(dome, .011), slab(0, -.017, .017), half(0, -1, 0, -(top + .062))), box: BOX.head, cell: .0078, colour: c.red, stuff: PAINT, bones: masked, under: dome }, { f: join(.006, pair(disc([.132, top - .006, mid - .022], [1, 0, 0], .038, .018, .008)), rod([.142, top + .02, mid - .03], [.146, top + .14, mid - .055], .007, .005)), box: [-.17, 1.62, -.08, .17, 1.90, .08], cell: .0072, colour: c.iron, stuff: STEEL, bones: masked },
    { f: join(.01, hoop([0, 1.548, -.004], [0, 1, .10], .100, .027), hoop([0, 1.506, -.004], [0, 1, .10], .118, .026)), box: [-.17, 1.45, -.17, .17, 1.6, .17], cell: .0092, colour: c.iron, stuff: PAINT, bones: on(chest) },
    shoulders(both(.012, egg(.205, 1.438, -.002, .092, .086, .096), half(-.70, -.72, 0, -(.205 * .70 + 1.438 * .72) + .012)), c.red), shoulders(both(.006, egg(.205, 1.438, -.002, .096, .090, .100), half(-.70, -.72, 0, -(.205 * .70 + 1.438 * .72) + .010), slab(2, -.016, .012)), c.bone, PAINT, .008)] });
}

/* the weapons lie with the top of the grip in the middle, looking along the third axis */
const METAL = { body: hex('#2b3034'), dark: hex('#15181a'), steel: hex('#8a9398'), wood: hex('#7a4a28'), mark: hex('#c98a1e'), shell: hex('#a33a26') };
function smg() {
  const { body, dark, steel, mark } = METAL, g = BONE.gun, m = BONE.mag, b = (p, q, c, s = PAINT, o) => block(p, q, c, s, g, o);
  return [b([-.021, -.034, -.07], [.021, .030, .25], body), b([-.0175, .026, -.055], [.0175, .040, .245], dark, STEEL), ...[0, 1, 2, 3, 4, 5].map(i => b([-.0125, .038, -.03 + i * .045], [.0125, .046, -.008 + i * .045], dark, STEEL, { bevel: .002 })), b([-.0225, -.006, .08], [.0225, .018, .15], steel, STEEL, { bevel: .002 }), b([-.034, .008, .165], [-.018, .020, .19], steel, STEEL),
    b([-.019, -.026, .245], [.019, .026, .39], body), ...[0, 1, 2].map(i => b([-.0205, -.008, .265 + i * .04], [.0205, .010, .29 + i * .04], dark, STEEL, { bevel: .002 })), tube(0, .004, [[.385, .011], [.43, .011]], steel, STEEL, g), tube(0, .004, [[.425, .017], [.430, .020], [.505, .020], [.52, .016], [.519, .009]], dark, STEEL, g),
    b([-.0135, -.142, -.034], [.0135, -.028, .012], dark, RUBBER, { lean: -.022, bevel: .006 }), b([-.006, -.076, .012], [.006, -.070, .062], dark, STEEL, { bevel: .002 }), b([-.006, -.074, .058], [.006, -.032, .064], dark, STEEL, { bevel: .002 }), b([-.003, -.060, .026], [.003, -.034, .034], steel, STEEL, { bevel: .001 }), b([-.0145, -.128, .232], [.0145, -.022, .268], dark, RUBBER, { bevel: .007, lean: .006 }),
    b([-.017, -.052, .080], [.017, -.030, .126], body), b([-.008, .002, -.215], [.008, .020, -.065], body), b([-.006, -.044, -.20], [.006, -.030, -.06], body, PAINT, { lean: 0 }), b([-.016, -.076, -.232], [.016, .030, -.208], dark, RUBBER, { bevel: .006 }), b([-.010, .044, .20], [.010, .064, .212], dark, STEEL, { bevel: .002 }), b([-.010, .044, -.045], [.010, .062, -.032], dark, STEEL, { bevel: .002 }),
    block([-.012, -.205, .084], [.012, -.034, .122], body, PAINT, m, { lean: .020 }), block([-.0135, -.212, .104], [.0135, -.196, .1425], mark, PAINT, m, { bevel: .003 })];
}
/* as long as the one in ARC Raiders: from the grip to the muzzle about .33 m, measured against the head beside it */
function anvil() {
  const { body, dark, steel, wood, mark } = METAL, g = BONE.gun, m = BONE.mag, b = (p, q, c, s = STEEL, o) => block(p, q, c, s, g, o);
  return [b([-.015, -.026, -.036], [.015, .034, .102], body, PAINT), tube(0, .004, [[.018, .026], [.022, .0285], [.080, .0285], [.086, .026]], steel, STEEL, g, 12), b([-.0145, -.004, .098], [.0145, .037, .322], body, PAINT), b([-.011, -.023, .098], [.011, .000, .285], dark), tube(0, .016, [[.318, .0145], [.331, .0145], [.3305, .009]], steel, STEEL, g), b([-.005, .034, .0], [.005, .044, .300], dark, STEEL, { bevel: .002 }), b([-.003, .042, .300], [.003, .055, .315], mark, PAINT, { bevel: .001 }), b([-.006, .020, -.058], [.006, .046, -.034], steel, STEEL, { bevel: .002 }),
    b([-.0155, -.130, -.038], [.0155, -.018, .006], wood, LEATHER, { lean: -.030, bevel: .007 }), b([-.005, -.064, .006], [.005, -.058, .050], dark, STEEL, { bevel: .002 }), b([-.005, -.062, .046], [.005, -.024, .052], dark, STEEL, { bevel: .002 }), b([-.003, -.052, .018], [.003, -.024, .026], steel, STEEL, { bevel: .001 }), tube(0, .004, [[.030, .024], [.076, .024]], mark, STEEL, m, 12).data.length ? { ...tube(0, .004, [[.032, .022], [.074, .022]], mark, STEEL, m, 12) } : null].filter(Boolean);
}
/* A pump shotgun and a rifle with one round, after Il Toro and Ferro of ARC Raiders: worn paint, wood and tape. What moves hangs on the bone of the
   magazine: the pump, and the barrel that is broken open (figure.js) */
function toro() {
  const { body, dark, steel, wood, mark } = METAL, g = BONE.gun, m = BONE.mag, b = (p, q, c, s = PAINT, o) => block(p, q, c, s, g, o);
  return [b([-.021, -.034, -.075], [.021, .040, .130], body), b([-.0215, -.004, .040], [.0215, .022, .108], dark, STEEL, { bevel: .003 }), b([-.012, -.0365, .060], [.012, -.030, .122], dark, STEEL, { bevel: .002 }), b([-.0225, -.026, -.050], [.0225, -.014, .020], mark, PAINT, { bevel: .002 }),
    tube(0, .022, [[.125, .0165], [.640, .0165], [.644, .0195], [.660, .0195], [.6595, .0125]], steel, STEEL, g), tube(0, -.014, [[.125, .0145], [.535, .0145], [.540, .0165], [.560, .0165]], dark, STEEL, g), b([-.012, -.020, .515], [.012, .032, .535], dark, STEEL, { bevel: .003 }), b([-.003, .037, .628], [.003, .052, .642], mark, PAINT, { bevel: .001 }), b([-.007, .039, .02], [.007, .049, .15], dark, STEEL, { bevel: .002 }),
    b([-.0135, -.138, -.040], [.0135, -.028, .008], wood, LEATHER, { lean: -.034, bevel: .007 }), b([-.005, -.074, .008], [.005, -.068, .058], dark, STEEL, { bevel: .002 }), b([-.005, -.072, .054], [.005, -.030, .060], dark, STEEL, { bevel: .002 }), b([-.003, -.058, .024], [.003, -.032, .032], steel, STEEL, { bevel: .001 }),
    b([-.0145, -.052, -.262], [.0145, .022, -.070], wood, LEATHER, { bevel: .008, lean: -.012 }), b([-.0165, -.074, -.282], [.0165, .026, -.258], dark, RUBBER, { bevel: .006 }), b([-.0158, -.056, -.170], [.0158, .025, -.135], dark, RUBBER, { bevel: .006, lean: -.004 }),
    ...[0, 1, 2].map(i => tube(-.029, -.018 + i * .021, [[.030, .0092], [.084, .0092], [.085, .0102], [.092, .0102]], i % 2 ? METAL.shell : mark, PAINT, g, 10)),
    block([-.024, -.044, .200], [.024, .004, .335], wood, LEATHER, m, { bevel: .010 }), ...[0, 1, 2, 3, 4].map(i => block([-.0252, -.040, .214 + i * .025], [.0252, -.004, .223 + i * .025], dark, RUBBER, m, { bevel: .002 }))];
}
function ferro() {
  const { body, dark, steel, wood, mark } = METAL, g = BONE.gun, m = BONE.mag, b = (p, q, c, s = PAINT, o) => block(p, q, c, s, g, o), k = (p, q, c, s = PAINT, o) => block(p, q, c, s, m, o);
  return [b([-.020, -.036, -.080], [.020, .040, .050], body), b([-.0185, -.036, .045], [.0185, -.012, .165], body), b([-.0215, -.010, -.060], [.0215, .014, .020], steel, STEEL, { bevel: .003 }), b([-.006, .034, -.066], [.006, .054, -.044], dark, STEEL, { bevel: .002 }),
    tube(0, .020, [[.052, .0215], [.150, .0215], [.158, .0165], [.690, .0145], [.694, .0205], [.768, .0205], [.780, .0175], [.7795, .008]], steel, STEEL, m), ...[0, 1, 2].map(i => k([-.0215, .012, .706 + i * .021], [.0215, .028, .714 + i * .021], dark, STEEL, { bevel: .001 })), k([-.0215, -.022, .170], [.0215, .024, .400], wood, LEATHER, { bevel: .010 }), k([-.0225, -.024, .235], [.0225, .026, .262], dark, RUBBER, { bevel: .006 }), k([-.0225, -.024, .345], [.0225, .026, .372], dark, RUBBER, { bevel: .006 }),
    k([-.0035, .034, .655], [.0035, .060, .672], mark, PAINT, { bevel: .001 }), k([-.012, .038, .095], [.012, .058, .112], dark, STEEL, { bevel: .003 }), k([-.013, -.016, .060], [.013, .000, .150], dark, STEEL, { bevel: .003 }),
    b([-.0135, -.138, -.040], [.0135, -.028, .008], wood, LEATHER, { lean: -.036, bevel: .007 }), b([-.005, -.074, .008], [.005, -.068, .054], dark, STEEL, { bevel: .002 }), b([-.005, -.072, .050], [.005, -.030, .056], dark, STEEL, { bevel: .002 }), b([-.003, -.058, .022], [.003, -.032, .030], steel, STEEL, { bevel: .001 }),
    b([-.0145, -.050, -.262], [.0145, .022, -.075], wood, LEATHER, { bevel: .008, lean: -.012 }), b([-.0165, -.076, -.284], [.0165, .028, -.258], dark, RUBBER, { bevel: .006 }), b([-.0152, .020, -.225], [.0152, .036, -.110], dark, LEATHER, { bevel: .005 })];
}
/* names of the looks, one of LOOKS for every enemy; those of the player are in skins.js */
export const LOOKS = ['welder', 'hooded', 'diver'], ALL = { welder, hooded, diver };
const WHOLE = join(.10, COAT, LEGS, egg(0, HEAD[1] + .01, HEAD[2] - .01, .115, .15, .12), pair(rod([.1, .3, 0], [.1, .05, 0], .06)), pair(rod([.1, .03, 0], [.1, .02, .1], .045)));
/* one of them, ready for the card: fine for the picture, `far` for the picture some metres away, coarse for shadows. Enemies are never as near as the player, so they
   need fewer corners. Made in small steps, see `carving` */
export function* sculpt(all, whole, own = false) { const parts = k => all.map(p => p.cell > .0071 ? { ...p, cell: p.cell * k * (p.stuff === CLOTH ? 1.2 : 1) } : p), fine = yield* carving(parts(own ? 1.2 : 1.4), 0, whole); return { fine, far: own ? fine : yield* carving(parts(2.2), 0, whole), coarse: yield* carving(parts(1.2), .026) }; }
export const model = id => sculpt(ALL[id](), WHOLE);
export const guns = () => [smg(), anvil(), toro(), ferro()].map(list => { const q = carve(list.map(hard => ({ hard }))); return { fine: q, far: q, coarse: q }; });
/* what the player can wear is put together in skins.js */
export { hero, gloves, WHOLE, PACK };
