/* [MARKS=0] [SKIN=2] node tools/look.mjs DIR|'' [factory|institute|quay][/names,…] [WxH] [dpr] [detail] [seconds]
   MARKS=0: without the enemy highlight. SKIN: the number of the skin (js/skins.js).
   A site from fixed places in all its areas, with enemies near and far: a screenshot of each into DIR, and how long a
   frame takes there without waiting for the screen (mean, 99%). A name with ~8 has a cloud of smoke 8 m ahead, ~8~3 two, ~0 one around the player, ~b a blast 6 m ahead, again and again, ~f the trigger held. The same places every time, to compare before and after. */
import fs from 'node:fs';
import { open, sleep, until } from './chrome.mjs';
/* name: [x, v, y, yaw in degrees (0 looks inwards, 90 east), pitch, enemies [x, v, y]…] */
export const VIEWS = { factory: {
  start: [0, -1.2, 0, 0, 0, [0, 9.5, 0]], dock: [3.6, 2.2, 0, -25, 2, [-2.9, 9.8, 0], [1.2, 5.6, 0]], dockBack: [-9.6, 10.6, 0, 140, 3, [-3, 3.4, 0], [9.2, 1.4, 0]], balcony: [-5.4, 9.6, 3.4, 125, -14, [-9.8, 2.6, 0], [3.4, 9.6, 0]],
  stores: [-12.2, 1.1, 0, -62, 0, [-17, 3.9, 0], [-13, 4.2, 0]], storesFar: [-20.9, 10.6, 0, 100, 0, [-15.6, 9.4, 0], [-12.4, 11, 0]],
  office: [-12.4, 8.8, 3.4, -130, 0, [-15.6, 4.4, 3.4], [-20.9, 4.6, 3.4]], control: [-12.2, 12.9, 3.4, -48, 0, [-16.4, 17, 3.4], [-20.9, 19.6, 3.4]],
  boiler: [-12.2, 20, 0, -30, 2, [-16.8, 25, 0], [-18.2, 31.8, 0]], boilerIn: [-21, 13.2, 0, 60, 0, [-16.3, 14.2, 0], [-12.1, 19.4, 0]],
  hall: [0, 13, 0, 0, 5, [-5, 18.4, 0], [5, 21.6, 0]], hallNorth: [5, 32.8, 0, 205, 4, [-1, 28.6, 0], [-5, 25.2, 0]], hallSide: [-10, 13.2, 0, 14, 2, [-9.8, 19, 0], [-6.9, 24, 0]],
  catwalk: [-9.8, 13, 3.4, 12, 0, [-9.8, 23, 3.4], [-9.9, 31, 3.4]], bridge: [-8, 23.1, 3.4, 90, -4, [2.6, 23.1, 3.4], [9.6, 27, 3.4]], catwalkDown: [9.8, 30.6, 3.4, 215, -16, [-1.2, 28.4, 0], [-5, 18, 0]],
  tunnelW: [-16.6, 24.4, -3.4, 90, 0, [-12.2, 24.5, -3.4], [-5.4, 24.3, -3.4]], pit: [-3.4, 26.4, -3.4, 25, 5, [1, 19.6, -3.4], [1.2, 24.4, -3.4]], tunnelE: [13.9, 25.8, -3.4, -90, 0, [9.8, 25.2, -3.4], [5.4, 25.7, -3.4]],
  packing: [12.4, 1.2, 0, 22, 2, [18, 5.6, 0], [15.2, 13.4, 0]], packingMid: [20.9, 21.4, 0, 205, 2, [18.6, 19.2, 0], [15.2, 10.2, 0]], gallery: [20.8, 33, 3.4, 215, -12, [16.2, 30.2, 3.4], [15.8, 24.4, 0]],
  foundry: [-13.2, 35.4, 0, 48, 3, [-9.8, 41, 0], [-4.4, 41.4, 0]], foundryE: [13.2, 44.8, 0, -140, 4, [9.8, 41.4, 0], [6.8, 36, 0]], foundryDeck: [-5.6, 35.4, 3.4, 60, -8, [2.6, 36.4, 3.4], [8, 41, 0]], exit: [10, 45.2, 0, 180, 2, [10, 38, 0]],
}, institute: {
  start: [0, -1.4, 0, 0, 0, [0, 8.6, 0]], cabin: [1.6, -.8, 0, 200, 0], arrivals: [4.4, 1, 0, -22, 5, [-2.8, 6.4, 0], [1, 9.6, 0]], storm: [-5.6, 7.6, 0, 118, 6, [3.2, 5.2, 0]], balcony: [-7.6, 9.8, 3.4, 125, -12, [2.4, 4.6, 0], [5.6, 9.6, 3.4]],
  clean: [-10, 1.2, 0, -28, 0, [-13.8, 7.4, 0], [-18.8, 8.6, 0]], cleanN: [-10, 11.4, 0, -50, 0, [-15.4, 15.6, 0], [-20.4, 14.4, 0]], cleanW: [-20.8, 18.6, 0, 150, 0, [-20.2, 11, 0], [-14.8, 9, 0]],
  green: [-10, 1.2, 3.4, -24, 0, [-12.8, 7, 3.4], [-16.2, 8.6, 3.4]], greenN: [-10, 18.8, 3.4, 215, 0, [-13.8, 9.2, 3.4], [-15.8, 14.6, 3.4]], greenHole: [-20.4, 11.4, 3.4, 10, -18, [-18.6, 18.6, 3.4]],
  servers: [-9.8, 20.8, 0, -42, 4, [-15.2, 26, 0], [-17.4, 28.6, 0]], serversN: [-20.8, 33.2, 0, 130, 4, [-17.6, 28, 0], [-12.6, 25.8, 0]], catwalk: [-10, 32.8, 3.4, 205, -14, [-10.2, 25.8, 3.4], [-17, 21, 3.4]],
  ring: [0, 12.4, 0, 0, 4, [-7, 18, 0], [1.8, 25, 0]], ringN: [7.4, 32.4, 0, 215, 4, [0, 28.4, -3.4], [-4.6, 21, 0]], ringUp: [-7.4, 13, 0, 30, 34], rig: [4.6, 25.3, 0, -90, 10, [-7.2, 27, 0]],
  gallery: [-7.4, 12.4, 3.4, 25, 0, [-7, 23, 3.4], [4.6, 32, 3.4]], galleryDown: [7.6, 31.4, 3.4, 215, -26, [-2, 20, -3.4], [1.8, 24, 0]], peak: [7.4, 13, 6.8, -28, -14, [-7, 26, 6.8], [-4.6, 21, 6.8]], bridge: [-4.6, 18.7, 6.8, 80, -20, [3.6, 18.6, 6.8], [7, 28, 3.4]],
  drill: [-7.4, 13.4, -3.4, 30, 6, [0, 20.4, -3.4], [3.6, 28.6, -3.4]], drillE: [7.8, 26.8, -3.4, -125, 8, [-3, 20.4, -3.4], [1.8, 23, -3.4]], tunnelW: [-16.6, 28.8, -3.4, 90, 0, [-11, 28.7, -3.4]], tunnelE: [14.4, 15.6, -3.4, -90, 0, [9.6, 15.6, -3.4]],
  archive: [10, 9.8, 0, 32, 3, [15, 14.4, 0], [11, 17.4, 0]], archiveN: [16.4, 30.6, 0, 205, 4, [17.6, 25.6, 0], [16.2, 20.4, 0]], gantry: [20.6, 32.6, 3.4, 218, -14, [15.6, 32.4, 3.4], [15.4, 24.2, 0]],
  chamber: [-12, 35.4, 0, 40, 6, [-7.4, 41.6, 0], [3.2, 37.6, 0]], chamberE: [6.4, 45.4, 0, -120, 6, [6, 38.4, 0], [-3.4, 44, 0]], booth: [-2.4, 35.2, 3.4, 28, -10, [3.4, 35.6, 3.4], [6.4, 41.6, 0]],
  deck: [-2.4, 35.2, 6.8, 20, 0, [-6.6, 41.6, 6.8], [4.8, 42.6, 6.8]], deckW: [8.6, 35.2, 6.8, -48, 0, [6, 42, 6.8], [-6, 38.8, 6.8]], view: [-4, 44.8, 6.8, -20, 4], exit: [10, 44.8, 6.8, 178, 0, [10.4, 38, 6.8]], terrace: [10, 47, 6.8, 20, 0],
}, quay: {
  start: [-16, -1.4, 0, 0, 0, [-16, 7.2, 0]], landing: [-11, 1, 0, -42, 6, [-15.8, 7, 0], [-19.6, 8.6, 0]], landingUp: [-11, 11, 3.4, 215, -14, [-16, 3.4, 0], [-18, 10.6, 3.4]],
  customs: [-10.8, 13.2, 0, -52, 0, [-15.6, 17.6, 0], [-20.4, 16.8, 0]], customsN: [-21, 21.2, 0, 125, 0, [-14.9, 17, 0], [-11.4, 15, 0]], luggage: [-10.8, 23, 0, -38, 0, [-16.2, 31.4, 0], [-12, 26.4, 0]], luggageW: [-18.55, 23.2, 0, 4, 0, [-18.55, 28.8, 0]],
  shed: [-10.8, 45.4, 0, 218, 4, [-15, 42.4, 0], [-18.8, 37.4, 0]], shedS: [-15, 35, 0, 18, 6, [-11.8, 42.6, 0], [-14.9, 42, 0]], shedUp: [-11.2, 35, 3.4, -40, -14, [-19, 35.2, 3.4], [-15, 43, 0]],
  office: [-10.8, 18.8, 3.4, 230, 0, [-14.6, 16.4, 3.4], [-20.4, 16.4, 3.4]], officeN: [-18.6, 33.3, 3.4, 150, 0, [-15.6, 28, 3.4], [-12, 28.4, 3.4]], officeMid: [-11, 20.6, 3.4, -55, 0, [-15.8, 24, 3.4], [-19, 25.4, 3.4]],
  hall: [.6, 2, 0, -4, 6, [-4.4, 9.2, 0], [3.4, 15.4, 0]], hallW: [-8.2, 13.6, 0, 40, 6, [-5.4, 24.6, 0], [3.6, 24.4, 0]], hallN: [1, 44, 0, 195, 5, [6.8, 36.8, 0], [-3.6, 35.4, 0]], hallE: [12.6, 26.4, 0, -70, 6, [3.8, 26.6, 0], [2.4, 21, 0]], ticket: [7.8, 6.6, 0, -50, 3, [3.4, 11.8, 0], [-5, 9, 0]], boat: [-7.8, 24.6, 0, 30, 5, [-3.4, 30.6, 0], [2.2, 32, 0]], well: [9.6, 30.6, 0, 215, -8, [5.4, 26, 0], [3.2, 20.6, 0]],
  balcony: [-8.2, 2, 3.4, 28, -4, [-8, 16, 3.4], [6, 21.6, 3.4]], balconyE: [12.6, 3.6, 3.4, -10, -2, [12.6, 16.4, 3.4], [4, 26, 0]], balconyN: [10.4, 44.4, 3.4, 212, -8, [12.4, 35, 3.4], [2, 36.8, 0]], bridge: [-4.8, 21.4, 3.4, 90, -3, [6, 21.4, 3.4], [12.2, 25.4, 3.4]], sea: [12.4, 26, 3.4, 90, 0],
  promenade: [15.4, 1.4, 0, 18, 2, [18.6, 7.2, 0], [21, 9.4, 0]], promenadeN: [21, 22.2, 0, 200, 2, [19.2, 14.2, 0], [15.6, 16, 0]], cafe: [15.2, 24.2, 0, 28, 0, [18.4, 31.8, 0], [18.6, 26.4, 0]], cafeS: [21, 35.4, 0, 215, 0, [18.6, 28.2, 0], [15.4, 28.4, 0]], kitchen: [15.4, 40.4, 0, 42, 0, [20.4, 42.6, 0], [17.6, 43.2, 0]],
  pumps: [-5.8, 18.4, -3.4, 38, 4, [-2.2, 24.4, -3.4], [4, 27, -3.4]], pumpsN: [7.8, 32.2, -3.4, 230, 4, [-1.6, 27.4, -3.4], [3.4, 25, -3.4]], passage: [-14.4, 31.8, -3.4, 90, 0, [-9, 31.4, -3.4], [-3.4, 31.4, -3.4]],
  exit: [4.6, 44.4, 0, 178, 0, [4.4, 37, 0]], quayside: [4.6, 47.2, 0, 40, 2],
} };
if (process.argv[1]?.endsWith('look.mjs')) {
  const [dir = '', what = 'factory', size = '1920x1080', dpr = '1', detail = '2', sec = '0'] = process.argv.slice(2), [place, names] = what.split('/'), views = VIEWS[place], [w, h] = size.split('x').map(Number), c = await open({ flags: +sec ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [] }); if (dir) fs.mkdirSync(dir, { recursive: true });
  try {
    const p = await c.page({ w, h, dpr: +dpr }); await p.go(); await p.eval(`__pad.on = true; trainer.settings.detail = ${+detail}; trainer.settings.marks = ${process.env.MARKS !== '0'}; trainer.settings.skin = ${+(process.env.SKIN || 0)}; 0`); await sleep(200);
    await p.eval(`trainer.start('rooms', '${place}'); (async () => { const { Foe } = await import('/js/core/foe.js'), { close } = await import('/js/core/site.js'), { Cloud } = await import('/js/core/smoke.js'), { support, cast, setLevel } = await import('/js/core/world.js'), e = trainer.eng, m = e.mode, l = e.level; m.t = 1; m.step = () => {}; trainer.pace.play = () => null; trainer.pace.sharp = 1; for (const g of l.gates) if (!['start', 'exit'].includes(g.id)) { g.open = true; g.k = 1; } close(l);
      window.__look = ([x, v, y, yaw, pitch, ...foes]) => { const P = e.player; Object.assign(P.p, { x, y, z: -v }); P.v = { x: 0, y: 0, z: 0 }; e.prev.p = { ...P.p }; e.prev.ref = null; P.hp = 100; e.face(yaw * Math.PI / 180); P.pitch = pitch * Math.PI / 180; e.foes = foes.map(([a, b, h], i) => { const at = { x: a, y: h, z: -b }, f = new Foe('camper', { ...at, out: at }, Math.random, P.p, i % 2); f.zone = l.zones[0]; f.step = () => {}; return f; }); };
      window.__smoke = (list, yaw) => { const { p } = e.player, a = yaw * Math.PI / 180, x = Math.sin(a), z = -Math.cos(a), at = d => { setLevel(l); d = Math.min(d, Math.max(0, cast(p.x, p.y + 1, p.z, x, 0, z, 40) - .4)); const q = { x: p.x + x * d, z: p.z + z * d }; return { ...q, y: support(q.x, q.z, p.y, .1) + .06 }; }; clearInterval(window.__again); clearInterval(window.__fire); __pad.b[7] = 0; m.nades.clouds.length = 0; for (const d of list) if (d === 'f') { __pad.b[7] = 1; window.__fire = setInterval(() => { e.player.ammo[0] = 20; }, 200); } else if (d === 'b') window.__again = setInterval(() => e.emit('blast', { at: at(6), far: 6 }), 700); else { const c = new Cloud(at(+d)); for (let i = 0; i < 500; i++) c.step(1 / 240); m.nades.clouds.push(c); } }; })()`);
    await sleep(500); await until(() => p.errors.length || p.eval('trainer.lit !== false'), 30000, 'light'); if (p.errors.length) throw new Error(p.errors.join('\n').slice(0, 1500)); const all = [];
    for (const n of names ? names.split(',') : Object.keys(views)) {
      const [view, ...smoke] = n.split('~'); await p.eval(`__look(${JSON.stringify(views[view])}); __smoke(${JSON.stringify(smoke)}, ${views[view][3]}); 0`); await sleep(+sec ? 250 : 450); let t = ''; if (+sec) { await p.eval('__times.length = 0'); await sleep(sec * 1000); const r = await p.eval('(() => { const s = [...__times].sort((a, b) => a - b); return [s.reduce((a, b) => a + b, 0) / s.length, s[Math.floor(s.length * .99)]]; })()'); all.push([r[0], n]); t = r.map(v => v.toFixed(2)).join('  '); console.log(n.padEnd(12), t); }
      if (dir) await p.shot(`${dir}/${n}.png`);
    }
    if (all.length) { all.sort((a, b) => a[0] - b[0]); console.log(`median ${all[all.length >> 1][0].toFixed(2)} ms, worst ${all.at(-1)[0].toFixed(2)} ms in ${all.at(-1)[1]}; picture`, await p.eval('[trainer.pace.sharp, document.getElementById("view").width, document.getElementById("view").height].join(" ")')); } if (p.errors.length) { console.log('ERRORS', p.errors); process.exitCode = 1; }
  } finally { await c.close(); }
}
