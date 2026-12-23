/* node items/gamepad-trainer/tools/look.mjs DIR|'' [names,…|all] [WxH] [dpr] [detail] [seconds]
   The factory from fixed places in all nine areas, with enemies near and far: a screenshot of each into DIR, and how long a
   frame takes there without waiting for the screen (mean, 99%). The same places every time, to compare before and after. */
import fs from 'node:fs';
import { open, sleep, until } from './chrome.mjs';
/* name: [x, v, y, yaw in degrees (0 looks inwards, 90 east), pitch, enemies [x, v, y]…] */
export const VIEWS = {
  start: [0, -1.2, 0, 0, 0, [0, 9.5, 0]], dock: [3.6, 2.2, 0, -25, 2, [-2.9, 9.8, 0], [1.2, 5.6, 0]], dockBack: [-9.6, 10.6, 0, 140, 3, [-3, 3.4, 0], [9.2, 1.4, 0]], balcony: [-5.4, 9.6, 3.4, 125, -14, [-9.8, 2.6, 0], [3.4, 9.6, 0]],
  stores: [-12.2, 1.1, 0, -62, 0, [-17, 3.9, 0], [-13, 4.2, 0]], storesFar: [-20.9, 10.6, 0, 100, 0, [-15.6, 9.4, 0], [-12.4, 11, 0]],
  office: [-12.4, 8.8, 3.4, -130, 0, [-15.6, 4.4, 3.4], [-20.9, 4.6, 3.4]], control: [-12.2, 12.9, 3.4, -48, 0, [-16.4, 17, 3.4], [-20.9, 19.6, 3.4]],
  boiler: [-12.2, 20, 0, -30, 2, [-16.8, 25, 0], [-18.2, 31.8, 0]], boilerIn: [-21, 13.2, 0, 60, 0, [-16.3, 14.2, 0], [-12.1, 19.4, 0]],
  hall: [0, 13, 0, 0, 5, [-5, 18.4, 0], [5, 21.6, 0]], hallNorth: [5, 32.8, 0, 205, 4, [-1, 28.6, 0], [-5, 25.2, 0]], hallSide: [-10, 13.2, 0, 14, 2, [-9.8, 19, 0], [-6.9, 24, 0]],
  catwalk: [-9.8, 13, 3.4, 12, 0, [-9.8, 23, 3.4], [-9.9, 31, 3.4]], bridge: [-8, 23.1, 3.4, 90, -4, [2.6, 23.1, 3.4], [9.6, 27, 3.4]], catwalkDown: [9.8, 30.6, 3.4, 215, -16, [-1.2, 28.4, 0], [-5, 18, 0]],
  tunnelW: [-16.6, 24.4, -3.4, 90, 0, [-12.2, 24.5, -3.4], [-5.4, 24.3, -3.4]], pit: [-3.4, 26.4, -3.4, 25, 5, [1, 19.6, -3.4], [1.2, 24.4, -3.4]], tunnelE: [13.9, 25.8, -3.4, -90, 0, [9.8, 25.2, -3.4], [5.4, 25.7, -3.4]],
  packing: [12.4, 1.2, 0, 22, 2, [18, 5.6, 0], [15.2, 13.4, 0]], packingMid: [20.9, 21.4, 0, 205, 2, [18.6, 19.2, 0], [15.2, 10.2, 0]], gallery: [20.8, 33, 3.4, 215, -12, [16.2, 30.2, 3.4], [15.8, 24.4, 0]],
  foundry: [-13.2, 35.4, 0, 48, 3, [-9.8, 41, 0], [-4.4, 41.4, 0]], foundryE: [13.2, 44.8, 0, -140, 4, [9.8, 41.4, 0], [6.8, 36, 0]], foundryDeck: [-5.6, 35.4, 3.4, 60, -8, [2.6, 36.4, 3.4], [8, 41, 0]], exit: [10, 45.2, 0, 180, 2, [10, 38, 0]],
};
if (process.argv[1]?.endsWith('look.mjs')) {
  const [dir = '', names = 'all', size = '1920x1080', dpr = '1', detail = '2', sec = '0'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await open({ flags: +sec ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [] }); if (dir) fs.mkdirSync(dir, { recursive: true });
  try {
    const p = await c.page({ w, h, dpr: +dpr }); await p.go(); await p.eval(`__pad.on = true; trainer.settings.detail = ${+detail}; 0`); await sleep(200);
    await p.eval(`trainer.start('rooms', 'factory'); (async () => { const { Foe } = await import('/items/gamepad-trainer/js/core/foe.js'), { close } = await import('/items/gamepad-trainer/js/core/factory.js'), e = trainer.eng, m = e.mode, l = e.level; m.t = 1; m.step = () => {}; trainer.pace.play = () => null; trainer.pace.sharp = 1; for (const g of l.gates) if (!['start', 'exit'].includes(g.id)) { g.open = true; g.k = 1; } close(l);
      window.__look = ([x, v, y, yaw, pitch, ...foes]) => { const P = e.player; Object.assign(P.p, { x, y, z: -v }); P.v = { x: 0, y: 0, z: 0 }; e.prev.p = { ...P.p }; e.prev.ref = null; P.hp = 100; e.face(yaw * Math.PI / 180); P.pitch = pitch * Math.PI / 180; e.foes = foes.map(([a, b, h], i) => { const at = { x: a, y: h, z: -b }, f = new Foe('camper', { ...at, out: at }, Math.random, P.p, i % 2); f.zone = l.zones[0]; f.step = () => {}; return f; }); }; })()`);
    await sleep(500); await until(() => p.eval('trainer.lit !== false'), 90000, 'light'); const all = [];
    for (const n of names === 'all' ? Object.keys(VIEWS) : names.split(',')) {
      await p.eval(`__look(${JSON.stringify(VIEWS[n])}); 0`); await sleep(+sec ? 250 : 450); let t = ''; if (+sec) { await p.eval('__times.length = 0'); await sleep(sec * 1000); const r = await p.eval('(() => { const s = [...__times].sort((a, b) => a - b); return [s.reduce((a, b) => a + b, 0) / s.length, s[Math.floor(s.length * .99)]]; })()'); all.push([r[0], n]); t = r.map(v => v.toFixed(2)).join('  '); console.log(n.padEnd(12), t); }
      if (dir) await p.shot(`${dir}/${n}.png`);
    }
    if (all.length) { all.sort((a, b) => a[0] - b[0]); console.log(`median ${all[all.length >> 1][0].toFixed(2)} ms, worst ${all.at(-1)[0].toFixed(2)} ms in ${all.at(-1)[1]}; picture`, await p.eval('[trainer.pace.sharp, document.getElementById("view").width, document.getElementById("view").height].join(" ")')); } if (p.errors.length) { console.log('ERRORS', p.errors); process.exitCode = 1; }
  } finally { await c.close(); }
}
