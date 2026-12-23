/* node items/gamepad-trainer/tools/measure.mjs [track|duel|rooms/factory|rooms/depot…] [seconds] [WxH] [dpr] [shot.png|''] [free]
   free: without waiting for the screen, to see how much time a frame really needs
   Plays a run with the bot and prints frame times. No seconds: the whole run, up to the results. */
import { open, sleep, until } from './chrome.mjs';
const [mode = 'track', sec = '0', size = '1920x1080', dpr = '1', shot, free] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await open({ flags: free ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [] });
try {
  const p = await c.page({ w, h, dpr: +dpr }); await p.go('?old'); await p.eval('__pad.on = true; __bot({})'); await sleep(200); await p.eval(`trainer.start(...${JSON.stringify(mode.split('/'))}); __times.length = __work.length = 0; 0`);
  if (+sec) await sleep(sec * 1000); else await until(() => p.eval('trainer.state === "results"'), 200000, 'results');
  const r = await p.eval(`(() => { const q = (a, k) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2); }; return { frames: __times.length, frame: { median: q(__times, .5), p99: q(__times, .99), worst: q(__times, 1), late: __times.filter(t => t > trainer.pace.turn * 1.5).length, screen: +trainer.pace.turn.toFixed(1) }, script: { median: q(__work, .5), p99: q(__work, .99), worst: q(__work, 1) }, sharp: trainer.pace.sharp }; })()`);
  console.log(mode, size, 'dpr', dpr, JSON.stringify(r)); if (!+sec) console.log(await p.eval('document.getElementById("ui").innerText')); if (shot) await p.shot(shot); if (p.errors.length) { console.log('ERRORS', p.errors); process.exitCode = 1; }
} finally { await c.close(); }
