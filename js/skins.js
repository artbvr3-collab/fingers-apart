/* What the player can wear. A skin is only a look: all of them have the same body, hands, height and lamps (models.js), and none
   comes near the red of the enemies. The names stand in core/settings.js, in the order of SKINS: a save keeps the number, so new
   ones go to the end. Notes: notes/people.md */
import { egg, rod, brick, disc, hoop, half, join, both, cut, grow, pair, slab, block, tube } from './sculpt.js';
import { BONE } from './bones.js';
import { hex } from './shapes.js';
import { smooth } from './core/util.js';
import { CLOTH, LEATHER, PAINT, STEEL, TAPE, RUBBER, SKIN, COLOURS, sculpt, hero, lamps, gloves, boots, knees, belt, cuff, folds, sleeve, trouser, trunk, chain, steps, alongArm, limbOf, armBox, both2, on, COAT, LEGS, WHOLE, PACK, BOX, H } from './models.js';

const { pelvis, chest, neck, head, arm, leg } = BONE, { PI, abs, atan2, hypot, max, min, sin } = Math, TOP = H[1], FRONT = H[2];
const collar = (a, b, c) => (x, y) => chain([chest, neck, head], steps(y, a, b, c)), HEADS = BOX.head;
/* `f` with little waves on its surface, `w` metres high; bound to a place */
const wavy = (f, w) => (x, y, z) => { const d = f(x, y, z); return abs(d) > .05 ? d : d + w(x, y, z); };
/* an upright round thing before or behind the middle: half widths [x, z] at the height y */
const barrel = (cz, wide) => (x, y, z) => { const [a, b] = wide(y); return (hypot(x / a, (z - cz) / b) - 1) * min(a, b); };
const across = (y, z, x, r) => rod([-x, y, z], [x, y, z], r), straps = (over, t, colour, y0 = 1.12) => ({ f: both(.006, grow(over, t), pair(slab(0, .072, .110)), slab(1, y0, 1.6)), box: [-.13, y0 - .02, -.17, .13, 1.56, .17], cell: .0096, colour, stuff: LEATHER, bones: trunk, under: over });
/* two round glasses in rims, as wide as the eyes stand apart */
const goggles = (rim, glass, y = TOP - .002, z = FRONT + .088) => [{ f: pair(cut(.003, disc([.036, y, z], [.30, .03, .95], .033, .016, .006), disc([.036, y, z + .012], [.30, .03, .95], .024, .012, .002))), box: [-.1, y - .05, z - .05, .1, y + .05, z + .05], cell: .0060, colour: rim, stuff: STEEL, bones: on(head) }, { f: pair(disc([.036, y, z], [.30, .03, .95], .026, .010, .004)), box: [-.1, y - .05, z - .05, .1, y + .05, z + .05], cell: .0068, colour: glass, stuff: PAINT, bones: on(head) }];

/* The keeper of a lighthouse: a long coat of worn yellow oilskin with its hood up and a cape over the shoulders, a dry bag with a
   rolled tarpaulin across its top, a lantern on one side and a coil of rope on the other */
const OIL = { coat: hex('#b5851c'), deep: hex('#8f6715'), trousers: hex('#2e383d'), wool: hex('#6d7a7c'), bag: hex('#33454b'), tarp: hex('#5d6f5c'), rope: hex('#b7a67d'), strap: hex('#2b231b'), brass: hex('#b38e4c'), light: hex('#f2dfae'), glove: hex('#4b3a2a'), boot: hex('#20272a'), sole: hex('#141618'), cuff: hex('#a9a892'), glass: hex('#1b2d33'), steel: hex('#8f989c'), tape: hex('#dfe8da') };
const BAG = join(.02, brick(0, 1.15, -.200, .138, .215, .080, .060), brick(0, 1.365, -.200, .120, .030, .040, .020)), TARP = [1.425, -.225, .165];
const BELL = barrel(-.006, y => { const k = smooth(1.02, .62, y); return [.172 + .066 * k, .136 + .056 * k]; });
/* the coat stands open in front, below 0 is cloth */
const FLAP = (x, y) => .012 + (1.0 - y) * .22 - abs(x);
function keeper() {
  const c = OIL, coat = grow(COAT, .007), bell = BELL, wave = (x, y, z) => .0075 * sin(atan2(z, abs(x)) * 7 + 1) * smooth(.95, .66, y);
  const skirt = both(.007, wavy(bell, wave), (x, y, z) => -bell(x, y, z) - .027 - wave(x, y, z), slab(1, .628, 1.0), (x, y, z) => z > 0 ? FLAP(x, y) : .003 + max(0, .93 - y) * .10 - abs(x));
  const cape = both(.010, grow(join(.05, COAT, egg(0, 1.44, -.01, .15, .09, .11)), .0165), (x, y, z) => 1.318 + .008 * sin(atan2(z, abs(x)) * 5) - y, pair((x, y, z) => (alongArm(x, y, z)[0] - .125) * .9)), hood = join(.045, egg(0, TOP - .018, FRONT - .022, .116, .118, .122), rod([0, TOP + .035, FRONT - .05], [0, TOP + .025, FRONT - .115], .055, .030), rod([0, 1.565, -.022], [0, 1.50, -.026], .096, .112)), open = egg(0, TOP - .022, FRONT + .118, .072, .102, .110), face = egg(0, TOP - .025, FRONT, .072, .108, .090);
  return [
    { f: folds(coat, .8), box: BOX.coat, cell: .0136, colour: c.coat, stuff: LEATHER, bones: sleeve, under: (x, y) => y - .92 }, { f: folds(LEGS, 1.1), box: BOX.legs, cell: .0128, colour: c.trousers, stuff: CLOTH, bones: trouser },
    { f: skirt, box: [-.27, .60, -.22, .27, 1.02, .22], cell: .0116, colour: c.coat, stuff: LEATHER, bones: (x, y) => { const b = leg[+(x < 0)]; return chain([pelvis, b, b + 1], steps(-y, -.99, -.90, -.77)); } },
    { f: cape, box: [-.32, 1.28, -.2, .32, 1.58, .2], cell: .0112, colour: c.deep, stuff: LEATHER, bones: sleeve, under: coat },
    { f: both(.006, grow(COAT, .020), slab(1, .958, 1.002)), box: [-.21, .93, -.17, .21, 1.03, .17], cell: .0088, colour: c.strap, stuff: LEATHER, bones: trunk, under: COAT }, { hard: block([-.028, .954, .125], [.028, 1.006, .144], c.brass, STEEL, pelvis) },
    { f: pair(both(.004, brick(.090, 1.155, .124, .048, .046, .014, .008))), box: [-.15, 1.09, .08, .15, 1.22, .16], cell: .0085, colour: c.deep, stuff: LEATHER, bones: on(chest) }, ...[1.06, 1.14, 1.22].map(y => ({ hard: tube(0, y, [[.118, .009], [.1275, .009], [.129, .006]], c.brass, STEEL, y > 1.2 ? chest : BONE.spine, 10) })),
    { f: join(.02, hoop([0, 1.530, .004], [0, .98, .2], .062, .034), egg(0, TOP - .092, FRONT + .052, .056, .050, .046)), box: [-.12, 1.45, -.12, .12, 1.68, .16], cell: .0092, colour: c.wool, stuff: CLOTH, bones: collar(1.48, 1.55, 1.61) },
    { f: face, box: HEADS, cell: .0105, colour: COLOURS.skin, stuff: SKIN, bones: on(head), under: half(0, 0, 1, FRONT) }, ...goggles(c.brass, c.glass),
    { f: cut(.016, wavy(hood, (x, y, z) => .0035 * sin(y * 95 + abs(x) * 20) * smooth(1.62, 1.54, y)), open), box: [-.17, 1.40, -.2, .17, 1.84, .2], cell: .0090, colour: c.coat, stuff: LEATHER, bones: collar(1.49, 1.55, 1.61) },
    { f: both(.004, cut(.010, grow(hood, .005), open), pair(slab(0, -.008, .008)), half(0, -1, 0, -1.53)), box: [-.03, 1.5, -.2, .03, 1.84, .2], cell: .0070, colour: c.deep, stuff: LEATHER, bones: collar(1.49, 1.55, 1.61), under: hood, small: true },
    straps(join(.012, coat, cape), .012, c.strap, .985),
    { f: BAG, box: [-.17, .91, -.31, .17, 1.42, -.09], cell: .0122, colour: c.bag, stuff: RUBBER, bones: on(chest) }, { f: both(.004, grow(BAG, .006), join(.001, slab(1, 1.055, 1.079), slab(1, 1.235, 1.259)), half(0, 0, 1, -.15)), box: [-.17, 1.03, -.31, .17, 1.28, -.13], cell: .0082, colour: c.strap, stuff: LEATHER, bones: on(chest), under: BAG, small: true },
    { hard: block([-.050, 1.135, -.2895], [.050, 1.160, -.276], c.tape, TAPE, chest, { bevel: .002 }) },
    { f: wavy(join(.006, across(TARP[0], TARP[1], TARP[2], .052), pair(disc([TARP[2] + .035, TARP[0], TARP[1]], [1, 0, 0], .044, .018, .010))), (x, y, z) => .0022 * sin(atan2(y - TARP[0], z - TARP[1]) * 3 + abs(x) * 60)), box: [-.24, 1.35, -.30, .24, 1.50, -.15], cell: .0100, colour: c.tarp, stuff: CLOTH, bones: on(chest) },
    { f: pair(disc([.100, TARP[0], TARP[1]], [1, 0, 0], .0565, .011)), box: [-.13, 1.35, -.30, .13, 1.50, -.15], cell: .0075, colour: c.strap, stuff: LEATHER, bones: on(chest), under: across(TARP[0], TARP[1], .2, .048), small: true },
    /* the lantern hangs from the bag on the left, the rope on the right */
    { f: join(.004, disc([-.178, 1.030, -.200], [0, 1, 0], .036, .012, .005), disc([-.178, 1.135, -.200], [0, 1, 0], .034, .011, .005), rod([-.178, 1.145, -.2], [-.178, 1.165, -.2], .017, .012), pair(rod([.178, 1.03, -.168], [.178, 1.13, -.168], .0045)), rod([-.178, 1.03, -.232], [-.178, 1.13, -.232], .0045), rod([-.210, 1.03, -.2], [-.210, 1.13, -.2], .0045), hoop([-.178, 1.182, -.200], [0, 0, 1], .022, .0045)), box: [-.225, 1.0, -.25, -.13, 1.22, -.15], cell: .0062, colour: c.brass, stuff: STEEL, bones: on(chest) },
    { f: rod([-.178, 1.045, -.2], [-.178, 1.122, -.2], .024, .021), box: [-.21, 1.02, -.23, -.145, 1.15, -.17], cell: .0080, colour: c.light, stuff: TAPE, bones: on(chest) },
    { f: join(.003, ...[0, 1, 2].map(i => hoop([.150 + i * .017, 1.085 - i * .004, -.200], [1, 0, 0], .062 - i * .003, .0095)), rod([.160, 1.14, -.2], [.160, 1.19, -.2], .012)), box: [.13, .99, -.29, .21, 1.21, -.11], cell: .0072, colour: c.rope, stuff: CLOTH, bones: on(chest) },
    { f: cuff(.480, .525, .016, .010), box: armBox(.48, .525, .1), cell: .0082, colour: c.deep, stuff: LEATHER, bones: sleeve, small: true }, ...gloves(c.glove, LEATHER), ...boots(c.boot, c.sole, RUBBER), { f: pair(both(.006, rod([.1, .37, -.008], [.1, .08, -.004], .085, .064), slab(1, .318, .352))), box: both2(0, .30, -.11, .2, .37, .1), cell: .0085, colour: c.cuff, stuff: RUBBER, bones: limbOf(leg, 3) },
    ...lamps() ];
}

/* A diver who works at night: matt black rubber with panels of deep teal, a sealed helmet with one big glass, two slim bottles
   joined by a bridge, a belt of lead, a knife on the calf. Thin bands that throw light back keep the shape in the dark */
const SEA = { suit: hex('#22292d'), teal: hex('#0f6468'), deep: hex('#0b4347'), rubber: hex('#15191b'), lead: hex('#59646a'), steel: hex('#98a4a8'), glass: hex('#101c22'), tape: hex('#a9e6dc'), sole: hex('#0d4a4d'), rig: hex('#1a1e20') };
const BOTTLE = [.060, -.190, .051], BOTTLES = pair(rod([BOTTLE[0], 1.025, BOTTLE[1]], [BOTTLE[0], 1.335, BOTTLE[1]], BOTTLE[2]));
function diver() {
  const c = SEA, dome = join(.02, egg(0, TOP - .017, FRONT - .012, .107, .117, .122), egg(0, TOP - .055, FRONT + .020, .082, .080, .098)), shell = both(.010, dome, half(0, -1, 0, -1.572)), pane = both(.012, slab(1, TOP - .062, TOP + .046), half(0, 0, -1, -(FRONT + .030))), bottles = (y0, y1, t) => both(.003, grow(BOTTLES, t), slab(1, y0, y1)), bend = (...p) => join(.004, ...p.slice(1).map((q, i) => rod(p[i], q, .0095)));
  return [
    { f: folds(COAT, .55), box: BOX.coat, cell: .0138, colour: c.suit, stuff: RUBBER, bones: sleeve }, { f: folds(LEGS, .6), box: BOX.legs, cell: .0142, colour: c.suit, stuff: RUBBER, bones: trouser },
    { f: both(.005, grow(COAT, .0075), (x, y, z) => 1.375 - abs(x) * .30 - y, (x, y, z) => alongArm(x, y, z)[0] - .205), box: [-.36, 1.2, -.18, .36, 1.56, .18], cell: .0116, colour: c.teal, stuff: RUBBER, bones: sleeve, under: COAT },
    { f: pair(both(.005, grow(LEGS, .0075), half(-1, 0, 0, -.142), slab(1, .40, .93))), box: both2(.12, .38, -.14, .22, .96, .14), cell: .0112, colour: c.teal, stuff: RUBBER, bones: trouser, under: LEGS },
    straps(COAT, .012, c.rig, .985), { f: both(.006, grow(COAT, .012), slab(1, 1.215, 1.250), half(0, 0, -1, -.02)), box: [-.2, 1.19, 0, .2, 1.27, .16], cell: .0088, colour: c.rig, stuff: LEATHER, bones: trunk, under: COAT }, { hard: block([-.024, 1.210, .112], [.024, 1.255, .134], c.steel, STEEL, chest) },
    ...belt(c.rig, c.steel), { f: join(.002, ...[[-.142, .070], [-.168, -.002], [-.142, -.072], [.142, .070], [.168, -.002], [.142, -.072], [.062, .118], [-.062, .118]].map(([x, z]) => brick(x, .976, z, .024, .030, .024, .008))), box: [-.21, .93, -.12, .21, 1.02, .16], cell: .0090, colour: c.lead, stuff: PAINT, bones: on(pelvis) },
    { f: brick(0, 1.20, -.128, .105, .175, .022, .014), box: [-.12, 1.0, -.16, .12, 1.4, -.09], cell: .0110, colour: c.rig, stuff: RUBBER, bones: on(chest) },
    { f: BOTTLES, box: [-.13, .95, -.26, .13, 1.41, -.12], cell: .0104, colour: c.deep, stuff: PAINT, bones: on(chest) }, { f: bottles(.965, 1.040, .005), box: [-.13, .95, -.26, .13, 1.06, -.12], cell: .0092, colour: c.rubber, stuff: RUBBER, bones: on(chest), under: BOTTLES }, { f: bottles(1.292, 1.312, .0025), box: [-.13, 1.27, -.26, .13, 1.33, -.12], cell: .0070, colour: c.tape, stuff: TAPE, bones: on(chest), under: BOTTLES, small: true },
    { f: join(.004, brick(0, 1.235, -.192, .118, .013, .058, .008), brick(0, 1.095, -.192, .118, .013, .058, .008)), box: [-.14, 1.07, -.27, .14, 1.26, -.12], cell: .0098, colour: c.rubber, stuff: RUBBER, bones: on(chest), small: true },
    { f: join(.008, pair(rod([BOTTLE[0], 1.375, BOTTLE[1]], [BOTTLE[0], 1.432, BOTTLE[1]], .020, .017)), across(1.420, BOTTLE[1], .060, .0115), pair(disc([.103, 1.420, BOTTLE[1]], [1, 0, 0], .022, .013, .005)), brick(0, 1.420, BOTTLE[1], .020, .022, .020, .006)), box: [-.13, 1.35, -.23, .13, 1.46, -.15], cell: .0070, colour: c.steel, stuff: STEEL, bones: on(chest) },
    { f: pair(bend([.060, 1.440, -.185], [.075, 1.505, -.165], [.100, 1.560, -.105], [.106, 1.610, -.030], [.100, 1.625, .030])), box: [-.13, 1.41, -.21, .13, 1.65, .06], cell: .0066, colour: c.rubber, stuff: RUBBER, bones: collar(1.45, 1.53, 1.60) },
    { f: rod([0, 1.46, -.008], [0, 1.60, .010], .078, .072), box: [-.1, 1.4, -.1, .1, 1.7, .11], cell: .0110, colour: c.suit, stuff: RUBBER, bones: collar(1.47, 1.54, 1.60) }, { f: join(.008, hoop([0, 1.578, .006], [0, .985, .17], .078, .018), hoop([0, 1.546, .001], [0, .985, .17], .078, .015)), box: [-.12, 1.51, -.12, .12, 1.63, .13], cell: .0092, colour: c.steel, stuff: PAINT, bones: collar(1.47, 1.54, 1.60) },
    { f: shell, box: HEADS, cell: .0096, colour: c.teal, stuff: PAINT, bones: on(head) }, { f: both(.005, grow(dome, .0065), grow(pane, .012)), box: HEADS, cell: .0076, colour: c.rubber, stuff: RUBBER, bones: on(head), under: dome }, { f: both(.004, grow(dome, .0085), pane), box: HEADS, cell: .0074, colour: c.glass, stuff: PAINT, bones: on(head), under: dome },
    { f: both(.005, grow(dome, .010), slab(0, -.011, .011), half(0, 0, 1, FRONT + .035), half(0, -1, 0, -(TOP - .05))), box: HEADS, cell: .0070, colour: c.rubber, stuff: RUBBER, bones: on(head), under: dome, small: true }, { f: both(.003, grow(dome, .003), slab(1, TOP - .052, TOP - .036), half(0, 0, 1, FRONT + .01)), box: HEADS, cell: .0066, colour: c.tape, stuff: TAPE, bones: on(head), under: dome, small: true },
    { f: pair(disc([.100, 1.632, .034], [.94, -.1, .3], .024, .014, .005)), box: [-.13, 1.59, 0, .13, 1.67, .07], cell: .0070, colour: c.steel, stuff: STEEL, bones: on(head) },
    { f: cuff(.206, .222, .0095, .005), box: armBox(.206, .222), cell: .0066, colour: c.tape, stuff: TAPE, bones: sleeve, under: COAT, small: true }, { f: cuff(.470, .53, .008, .010), box: armBox(.47, .53), cell: .0074, colour: c.teal, stuff: RUBBER, bones: sleeve, small: true },
    ...gloves(c.rubber, RUBBER), ...boots(c.rubber, c.sole, RUBBER), knees(c.rubber, RUBBER), { f: join(.004, brick(.180, .235, -.006, .013, .072, .018, .006), rod([.181, .31, -.006], [.181, .365, -.006], .0115)), box: [.15, .15, -.04, .21, .39, .03], cell: .0072, colour: c.lead, stuff: RUBBER, bones: on(leg[0] + 3) },
    ...lamps() ];
}

/* A courier of the dunes: a pale scarf wound around the head, a short poncho with woven bands that comes to a point before and
   behind, a basket on the back with parcels tied onto its lid */
const DUNE = { poncho: hex('#a88b58'), band: hex('#23425e'), pale: hex('#d9cba6'), scarf: hex('#cdbf9d'), shirt: hex('#5d6a66'), trousers: hex('#6e6048'), wrap: hex('#a89773'), wicker: hex('#a27a40'), rim: hex('#6d4a22'), paper: hex('#b89a68'), cord: hex('#e2d6b4'), strap: hex('#3b2818'), brass: hex('#a98a4e'), glass: hex('#1c2f36'), glove: hex('#6a4a2c'), boot: hex('#5a3c22'), sole: hex('#1b1714'), tape: hex('#dfe8da'), rig: hex('#3b2818') };
const CREEL = barrel(-.200, y => { const k = smooth(.94, 1.36, y); return [.118 + .034 * k, .074 + .020 * k]; }), BASKET = both(.016, CREEL, slab(1, .945, 1.365));
const DRAPE = grow(join(.13, COAT, egg(0, 1.30, -.004, .185, .17, .118), pair(rod([.13, 1.195, 0], [.29, 1.290, 0], .056, .050))), .0125), PARCEL = brick(-.028, 1.440, -.205, .092, .034, .058, .010);
function courier() {
  const c = DUNE, hem = (x, y) => .85 * (y - 1.075) - .53 * abs(x), wave = (x, y, z) => .0070 * sin(atan2(z, x) * 9 + y * 6) * smooth(1.44, 1.22, y), drape = DRAPE, poncho = both(.008, wavy(drape, wave), (x, y) => -hem(x, y)), band = (a, b) => both(.002, grow(wavy(drape, wave), .0050), (x, y) => a - hem(x, y), (x, y) => hem(x, y) - b);
  /* the cloth follows the arm further away from it than a sleeve does */
  const hang = (x, y, z) => { const [t, r] = alongArm(x, y, z), k = steps(t, -.05, .04, .13, .26, .31) * smooth(.25, .09, r), b = arm[+(x < 0)]; return k <= 0 ? trunk(x, y) : chain([chest, b, b + 1, b + 1, b + 2], k); }, cloak = { box: [-.42, 1.03, -.21, .42, 1.58, .21], stuff: CLOTH, bones: hang, under: COAT }, trim = { under: grow(wavy(drape, wave), .0040), small: true };
  const weave = (x, y, z) => .0042 * sin(atan2(x / .15, (z + .2) / .09) * 14) * sin(y * 2 * PI / .052) , skull = join(.03, egg(0, TOP - .010, FRONT - .008, .093, .114, .110), egg(0, TOP - .070, FRONT + .030, .074, .066, .078)), wound = wavy(skull, (x, y, z) => .0042 * sin((y + x * .42 - z * .25) * 118)), slit = both(.012, slab(1, TOP - .034, TOP + .034), half(0, 0, -1, -(FRONT + .050)));
  return [
    { f: folds(COAT), box: BOX.coat, cell: .0122, colour: c.shirt, stuff: CLOTH, bones: sleeve, under: (x, y) => min(y - .982, max(.10 - hem(x, y), abs(x) - .10)) }, { f: folds(grow(LEGS, .006), 1.5), box: BOX.legs, cell: .0118, colour: c.trousers, stuff: CLOTH, bones: trouser }, ...belt(c.strap, c.brass), { f: join(.008, brick(-.165, .955, .05, .026, .046, .040, .012), brick(.160, .950, .02, .026, .050, .046, .012)), box: [-.21, .88, -.05, .21, 1.02, .11], cell: .0088, colour: c.strap, stuff: LEATHER, bones: on(pelvis) },
    { ...cloak, f: poncho, cell: .0102, colour: c.poncho }, { ...cloak, ...trim, f: band(.022, .060), cell: .0078, colour: c.band }, { ...cloak, ...trim, f: band(.074, .086), cell: .0071, colour: c.pale },
    straps(drape, .008, c.strap, 1.14),
    { f: wavy(BASKET, weave), box: [-.18, .92, -.32, .18, 1.39, -.09], cell: .0092, colour: c.wicker, stuff: LEATHER, bones: on(chest) }, { f: both(.004, grow(CREEL, .008), join(.002, slab(1, .940, .966), slab(1, 1.338, 1.368))), box: [-.18, .92, -.32, .18, 1.39, -.08], cell: .0085, colour: c.rim, stuff: LEATHER, bones: on(chest), under: CREEL },
    { f: wavy(both(.014, join(.02, egg(0, 1.362, -.200, .160, .052, .102)), half(0, -1, 0, -1.366)), (x, y, z) => .0030 * sin(hypot(x / .15, (z + .2) / .095) * 26)), box: [-.18, 1.34, -.32, .18, 1.44, -.08], cell: .0085, colour: c.wicker, stuff: LEATHER, bones: on(chest) },
    { f: PARCEL, box: [-.14, 1.39, -.28, .08, 1.49, -.13], cell: .0095, colour: c.paper, stuff: CLOTH, bones: on(chest) }, { f: brick(.095, 1.424, -.195, .032, .026, .048, .010), box: [.05, 1.38, -.26, .14, 1.46, -.13], cell: .0088, colour: c.band, stuff: CLOTH, bones: on(chest) },
    { f: join(.002, both(.003, brick(-.028, 1.440, -.205, .096, .038, .062, .010), slab(0, -.034, -.022)), both(.003, brick(-.028, 1.440, -.205, .096, .038, .062, .010), slab(2, -.211, -.199))), box: [-.14, 1.39, -.28, .08, 1.49, -.13], cell: .0068, colour: c.cord, stuff: CLOTH, bones: on(chest), under: PARCEL, small: true },
    { f: pair(both(.004, grow(CREEL, .012), slab(0, .070, .090), slab(1, .945, 1.40), half(0, 0, 1, -.2))), box: [-.11, .92, -.33, .11, 1.42, -.18], cell: .0082, colour: c.strap, stuff: LEATHER, bones: on(chest), under: grow(CREEL, .002), small: true }, { hard: block([-.046, 1.140, -.3035], [.046, 1.165, -.290], c.tape, TAPE, chest, { bevel: .002 }) },
    { f: join(.010, egg(.172, 1.080, -.190, .036, .050, .036), egg(.172, 1.150, -.190, .023, .030, .023), rod([.172, 1.17, -.19], [.172, 1.20, -.19], .011)), box: [.12, 1.01, -.24, .22, 1.23, -.14], cell: .0080, colour: c.rim, stuff: LEATHER, bones: on(chest) },
    { f: wavy(join(.02, hoop([0, 1.520, -.004], [0, .97, .24], .070, .040), egg(0, 1.47, .060, .078, .055, .050), egg(0, 1.505, -.068, .088, .046, .042)), (x, y, z) => .0035 * sin((y * 1.1 + x * .35) * 125)), box: [-.14, 1.39, -.14, .14, 1.60, .14], cell: .0088, colour: c.scarf, stuff: CLOTH, bones: collar(1.47, 1.54, 1.64) },
    { f: cut(.008, wound, slit), box: HEADS, cell: .0076, colour: c.scarf, stuff: CLOTH, bones: on(head) }, { f: egg(0, TOP - .012, FRONT + .002, .074, .098, .088), box: HEADS, cell: .0105, colour: COLOURS.skin, stuff: SKIN, bones: on(head), under: half(0, 0, 1, FRONT + .03) }, ...goggles(c.brass, c.glass),
    /* the end of the scarf lies over the basket, so it needs no bones of its own */
    { f: join(.014, rod([-.012, 1.525, -.080], [-.022, 1.494, -.150], .024, .020), brick(-.028, 1.484, -.222, .031, .0085, .086, .008), brick(-.030, 1.345, -.300, .031, .140, .0085, .008, .045), rod([-.050, 1.479, -.299], [-.008, 1.479, -.299], .0115)), box: [-.09, 1.18, -.35, .04, 1.56, -.05], cell: .0082, colour: c.scarf, stuff: CLOTH, bones: on(chest) }, { f: brick(-.030, 1.250, -.2957, .0325, .012, .0115, .006, .045), box: [-.08, 1.22, -.34, .02, 1.28, -.26], cell: .0070, colour: c.band, stuff: CLOTH, bones: on(chest), small: true },
    { f: wavy(cuff(.40, .53, .008, .008), (x, y, z) => .0028 * sin(alongArm(x, y, z)[0] * 230 + x * 20)), box: armBox(.40, .53), cell: .0078, colour: c.wrap, stuff: CLOTH, bones: sleeve }, ...gloves(c.glove, LEATHER), ...boots(c.boot, c.sole), { f: wavy(pair(both(.006, rod([.1, .45, -.004], [.1, .20, -.006], .083, .074), slab(1, .215, .400))), (x, y, z) => .0032 * sin(y * 200 + abs(x) * 26 + z * 20)), box: both2(0, .19, -.11, .2, .42, .1), cell: .0088, colour: c.wrap, stuff: CLOTH, bones: limbOf(leg, 3) },
    ...lamps() ];
}

/* parts: the figure; back: what stands out from the body, for its outline; tint: its colours for the capsules that stand for it in the mirrors on the floor */
const tints = (suit, plate, pack, head, eyes, legs, boots) => ({ suit, plate, pack, head, eyes, legs, boots });
export const SKINS = [
  { id: 'hero', parts: hero, back: [PACK, rod([-.18, 1.035, -.160], [.18, 1.035, -.160], .047)], tint: tints(COLOURS.jacket, COLOURS.rig, COLOURS.pack, COLOURS.helmet, COLOURS.muffs, COLOURS.trousers, COLOURS.boot) },
  { id: 'keeper', parts: keeper, back: [both(.01, BELL, slab(1, .61, 1.0), (x, y, z) => min(z, FLAP(x, y))), BAG, across(TARP[0], TARP[1], .19, .05)], tint: tints(OIL.coat, OIL.deep, OIL.bag, OIL.coat, OIL.glass, OIL.trousers, OIL.boot) },
  { id: 'night', parts: diver, back: [BOTTLES], tint: tints(SEA.suit, SEA.teal, SEA.deep, SEA.teal, SEA.glass, SEA.suit, SEA.rubber) },
  { id: 'courier', parts: courier, back: [DRAPE, BASKET, PARCEL], tint: tints(DUNE.poncho, DUNE.poncho, DUNE.wicker, DUNE.scarf, DUNE.glass, DUNE.trousers, DUNE.boot) },
];
/* the player is always near the camera and needs all corners; made in small steps like the others */
export const wear = s => sculpt(s.parts(), join(.03, WHOLE, ...s.back), true);
