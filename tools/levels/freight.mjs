/* What the Freight Yard says about itself to tools/holes.mjs, walkby.mjs and blind.mjs. Another big level gets a file of its own; everything in it may be left out.
     way: the two walkers, places in order: [x, v, y]; between them the tool goes as the enemies do (core/nav.js), whatever gates are shut
     states: what can be switched: { name, set: '(mode, engine) => …' in the page, may be async; live: seconds it takes to move; at: [[x, v, y of the eye, yaw, pitch]…] more pictures }
     boss: its phases, the same with around: [x, v, y] or a function of the mode that says where it stands; after: the place when it is beaten
     harmless: what tools/holes.mjs finds and nobody has to mend: { type, kind, most: metres, in: [x0, v0, x1, v1, y0, y1], why } */
const TOP = 6.8, lines = (...l) => `m => { m.leap(4); m.adopt({ ...m.log, lines: ${JSON.stringify(l)} }); }`, phase = n => `m => { m.leap(7); m.adopt({ ...m.log, boss: ${n} }); }`, DESK = [0, 70.2, TOP + 1.7, 180, -14], YARD = [-17, 27, 1.7, 40, 2], GATE = [-30, 24, 1.7, 0, 2], HIGH = [-20, 34, TOP + 1.7, 120, -14];
const wreck = goal => `async m => { m.leap(${goal}); const { Strider } = await import('/js/core/strider.js'), b = new Strider({ x: 4, z: -40, yaw: 2 }, () => 0); for (let i = 0; i < 960; i++) b.step(1 / 240, { dead: Math.min(1, i / 480), limp: [true, false, false, true] }); m.adopt({ ...m.log, wreck: b.pack() }); }`;
export default {
  way: [
    [[0, -2.2, 0], [0, 12, 0], [-13, 9, 0], [-30, 24, 0], [-42, 34, 0], [-39, 58, 0], [-44, 72, 0], [-36, 92, 0], [-24, 97, 0], [-24, 79, 0], [-12, 81, -3.4], [1.6, 74, -3.4], [1.6, 58, -3.4], [12, 52.2, -3.4], [30, 58, 0], [39, 82, 0], [44, 94, 0], [30, 90, 0], [24, 58, 0], [16.5, 58, 0], [16.5, 69, TOP], [8, 70, TOP], [0, 70, TOP], [-9.6, 74, TOP], [8, 69.4, 0], [0, 60, 0], [0, 30, 0], [0, 8, 0], [0, -2.2, 0]],
    [[9.6, 12, 0], [13, 6, 0], [27, 4, 0], [18.6, 24, 0], [47.6, 20, 0], [47.6, 40, 0], [24.6, 48, 0], [30, 58, 0], [47, 66, 0], [36, 96, 0], [24, 93, 3.4], [16, 84, TOP], [-24.6, 90, TOP], [-46, 90, TOP], [-47, 36, TOP], [-25, 72, TOP], [-13, 100, 0], [-16.5, 70, 0], [-20.6, 64, 0], [-19, 43.8, 0], [-19, 26, 0], [6.8, 34, 0], [18, 48, 0]],
  ],
  states: [
    ...[['flood', 'vent'], ['flood', 'gates'], ['flood', 'crane'], ['vent', 'gates'], ['vent', 'crane'], ['gates', 'crane']].map(l => ({ name: `lines ${l.join(' and ')}`, set: lines(...l), live: 9, at: [YARD, GATE, [-24, 82, 1.7, 180, 0], [1.6, 70, -1.7, 180, 0], [30, 50, 1.7, 0, 2], [-35, 93.6, 1.7, 0, 0], HIGH, DESK] })),
    { name: 'no power at all', set: `m => { m.leap(7); m.adopt({ ...m.log, boss: 0, cut: true, lines: [] }); m.eng.foes = []; }`, live: 0, at: [YARD, GATE, DESK, [-35, 93.6, 1.7, 0, 0]] },
    ...[0, 1, 2, 3, 4, 5, 6].map(n => ({ name: `step ${n}`, set: `m => m.leap(${n})`, live: n > 4 ? 1 : 4, at: [YARD, HIGH, DESK, [18, 60, 1.7, -130, 4], [0, 24.5, 1.7, 0, 4], [-16.5, 72, 1.7, 180, 0]] })),
  ],
  boss: [1, 2, 3].map(n => ({ name: `phase ${n}`, set: phase(n), live: 2, around: 'm => m.beast && [m.beast.p.x, -m.beast.p.z, 0]' })),
  after: [{ name: 'beaten', set: wreck(8), live: 3, at: [YARD, HIGH, [0, 24.5, 1.7, 0, 0], [10, 32, 1.7, -40, 0], [0, 58, 1.7, 180, 0], [0, 6, 1.7, 0, 0]] }, { name: 'taken', set: wreck(9), live: 3, at: [YARD, [0, 24.5, 1.7, 0, 0], [0, 6, 1.7, 0, 0], [0, 12, 1.7, 180, 0]] }],
  harmless: [
    { type: 'gap', kind: 'roof', why: 'a roof is a sheet with an open edge of 30 cm: from other roofs one sees the snow on it hang in the air by that much, never into a room' },
    { type: 'void', in: [-50, -5, 50, 104, 6, 12], why: 'over the fence of the roofs, steeply down: the haze of the sky, there is no ground outside' },
    ...[[-3.6, -4.7, 11.7, .1], [9.9, 65.8, 22.1, 88.3], [-20.1, 98.8, -13, 103.7]].map(r => ({ type: 'bare', in: r, why: 'the lift lobby, the shed of the crane and the room behind the north gate are bare concrete on purpose' })),
    { type: 'bare', kind: 'fallback look', most: 2, in: [-49.6, 32.8, -21.8, 33.2, 6.7, 6.9], why: 'the sill of a door to the roofs' },
    ...['shelf', 'stack', 'tank', 'train', 'truck', 'barrier'].map(kind => ({ type: 'see-through', kind, why: 'round or open things in a box: between their boards, wheels and feet one sees farther than one can shoot' })),
    ...[[-39.4, 96.9, -32.9, 97.5, .9, 2.2], [2.4, 76.2, 7.1, 76.8, 7.6, 9]].map(r => ({ type: 'walk through', in: r, why: 'the handles of the levers stick out of their boards' })), ...[[-39.4, 96.9, -32.9, 97.5, .9, 2.2], [2.4, 76.2, 7.1, 76.8, 7.6, 9]].map(r => ({ type: 'shoot through', in: r, why: 'the same handles' })),
  ],
};
