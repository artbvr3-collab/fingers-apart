/* Two pages of one Chrome in the Freight Yard, for the tests: const y = await yard(); y.a is the host, y.b the guest; y.close() */
import { open, sleep, until } from '../tools/chrome.mjs';
export const type = (p, line) => p.eval(`trainer.console.run(${JSON.stringify(line)}); 0`), click = (p, t) => p.eval(`{ const b = [...document.querySelectorAll('#ui button')].find(b => b.innerText.startsWith(${JSON.stringify(t)})); if (!b) throw new Error('no button ' + ${JSON.stringify(t)} + ' in ' + document.getElementById('ui').innerText); b.click(); } 0`);
export const pad = async p => { await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 3000, 'gamepad'); }, playing = p => until(() => p.eval('trainer.state === "play" && trainer.eng.mode.t > 0'), 15000, 'run');
export const log = p => p.eval('trainer.eng.mode.log'), same = (a, b, ms = 4000) => until(async () => JSON.stringify(await log(a)) === JSON.stringify(await log(b)), ms, 'the same record for both');
export async function yard() {
  const c = await open({ flags: ['--autoplay-policy=no-user-gesture-required'] }); try {
    const a = await c.page({ w: 900, h: 560 }), b = await c.page({ w: 900, h: 560 }); await a.go(); await a.eval('localStorage.clear(); 0'); await a.go(); await pad(a); await click(a, 'Play with a friend'); await click(a, 'Open a lobby'); const pass = await until(() => a.eval('trainer.mates.pass'), 5000, 'password');
    await b.go(); await pad(b); await click(b, 'Play with a friend'); await b.eval('document.querySelector(".digit").focus(); 0'); for (const k of pass) await b.eval(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true })); 0`); await until(() => b.eval('!!trainer.mates?.met'), 20000, 'line');
    await click(b, 'Freight Yard'); await sleep(300); await click(a, 'Start'); await playing(a); await playing(b); return { a, b, close: () => c.close() };
  } catch (e) { await c.close(); throw e; }
}
