/* A headless Chrome with a pretend gamepad: node only, nothing to install.
     const c = await open(); const p = await c.page(); await p.go(); await p.eval('...'); await p.shot('a.png'); await c.close();
   p.key('ArrowDown') is a real press of a key: the browser lets the page do what needs one.
   In the page: __pad.on = true connects the pad, __pad.b[i] / __pad.a[i] are its buttons and axes,
   __bot(options) lets tests/bot.mjs play through that pad, __walker(tasks) tests/walker.mjs, __times collects frame times. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'].find(p => fs.existsSync(p));
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function until(f, ms, what) { for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) { const v = await f(); if (v) return v; } throw new Error(`no ${what} after ${ms} ms`); }

const PAD = `(() => {
  const P = window.__pad = { on: false, id: 'Pretend pad (STANDARD GAMEPAD Vendor: 0000 Product: 0000)', mapping: 'standard', b: Array(17).fill(0), a: [0, 0, 0, 0], bot: null };
  let last = performance.now(); const until = {};
  navigator.getGamepads = () => {
    if (!P.on) return [null, null, null, null]; const now = performance.now(), dt = (now - last) / 1000; last = now; const app = window.trainer;
    if (P.bot && app?.state === 'play' && app.eng?.cam && !(app.wait > 0)) { const i = P.bot.input(app.eng, dt), map = app.input.profile?.actions; if (map) { P.a = [i.lx, i.ly, i.rx, i.ry]; for (const a of i.pressed) if (a !== 'fire' && map[a]) until[map[a].i] = now + 90; for (const [k, t] of Object.entries(until)) P.b[k] = now < t ? 1 : 0; if (P.bot.holds) for (const a in map) if (map[a] && a !== 'aim' && a !== 'fire' && !(until[map[a].i] > now)) P.b[map[a].i] = i.held[a] ? 1 : 0; P.b[map.aim.i] = i.held.aim ? 1 : 0; if (!(until[map.fire.i] > now)) P.b[map.fire.i] = i.held.fire || i.pressed.includes('fire') ? 1 : 0; } }
    return [{ id: P.id, index: 0, connected: true, mapping: P.mapping, timestamp: now, axes: [...P.a], buttons: P.b.map(v => ({ value: v, pressed: v > .5, touched: v > 0 })) }, null, null, null];
  };
  window.__bot = async o => { const { Bot } = await import('/tests/bot.mjs'); P.bot = new Bot(o); };
  window.__walker = async (tasks, o) => { const { Walker } = await import('/tests/walker.mjs'); P.bot = new Walker(tasks, o); };
  window.__tap = async (i, ms = 90) => { P.b[i] = 1; await new Promise(r => setTimeout(r, ms)); P.b[i] = 0; await new Promise(r => setTimeout(r, 90)); };
  window.__times = []; window.__work = []; let t0 = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => { if (t0) __times.push(t - t0); t0 = t; const a = performance.now(); f(t); __work.push(performance.now() - a); });
  let draws = 0; for (const k of ['drawArrays']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { draws++; return f.apply(this, a); }; } Object.defineProperty(window, '__draws', { get: () => draws });
})()`;

/* Stops these processes and removes the folder when this node process is gone, however it went: Ctrl+C, a timeout, even kill -9.
   A small shell waits on a pipe that only we hold; the system closes it for us. After a normal end call the returned function. */
export function guard(children, dir = '') {
  const sh = spawn('/bin/sh', ['-c', 'd=$1; shift; cat >/dev/null; kill "$@"; for i in 1 2 3 4 5 6; do sleep .5; kill -0 "$@" || break; done; kill -9 "$@"; sleep .5; [ -z "$d" ] || rm -rf "$d"', 'guard', dir, ...children.map(c => c.pid).filter(Boolean)], { stdio: ['pipe', 'ignore', 'ignore'], detached: true });
  sh.unref(); sh.stdin.unref?.(); sh.stdin.on('error', () => { }); return () => sh.kill('SIGKILL');
}

export async function open({ show = false, flags = [] } = {}) {
  if (!chrome) throw new Error('no Chrome found'); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trainer-chrome-'));
  const web = spawn('python3', ['serve.py', '--port', '0'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] });
  const app = spawn(chrome, [...(show ? [] : ['--headless=new']), '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars', '--enable-unsafe-swiftshader', ...flags, 'about:blank'], { stdio: 'ignore' }); let ws = null; const release = guard([web, app], dir);
  const close = async () => { try { ws?.close(); } catch { /* gone */ } const gone = new Promise(r => app.exitCode !== null ? r() : app.once('exit', r)); app.kill(); web.kill(); await Promise.race([gone, sleep(3000)]); if (app.exitCode === null && app.signalCode === null) { app.kill('SIGKILL'); await Promise.race([gone, sleep(1000)]); }   // a busy Chrome may ignore the polite signal and would keep the graphics card busy
    for (let i = 0; i < 10; i++) try { fs.rmSync(dir, { recursive: true, force: true }); break; } catch { await sleep(300); } release(); };
  try {
    const port = await new Promise((ok, no) => { web.stdout.once('data', d => ok(+String(d).match(/:(\d+)\//)[1])); web.once('exit', () => no(new Error('serve.py did not start'))); });
    const at = await until(() => { try { const l = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').trim().split('\n'); return l.length > 1 && l; } catch { return null; } }, 15000, 'Chrome');
    ws = new WebSocket(`ws://127.0.0.1:${at[0]}${at[1]}`); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }); let id = 0; const wait = new Map(), hear = new Set();
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } else for (const f of hear) f(d); };
    const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
    async function page({ w = 1440, h = 900, dpr = 1 } = {}) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), cmd = (m, p) => send(m, p, sessionId), errors = []; let loaded = null;
      hear.add(d => { if (d.sessionId !== sessionId) return; if (d.method === 'Page.loadEventFired') loaded?.(); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) errors.push(d.params.args.map(a => a.value ?? a.description).join(' ')); if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push(d.params.entry.text); });
      for (const x of ['Page', 'Runtime', 'Log']) await cmd(x + '.enable'); const size = (w, h, dpr = 1) => cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false }); await size(w, h, dpr); await cmd('Emulation.setFocusEmulationEnabled', { enabled: true }); await cmd('Page.addScriptToEvaluateOnNewDocument', { source: PAD });
      const evaluate = async code => { const r = await cmd('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
      return { errors, size, eval: evaluate, async key(key) { for (const type of ['keyDown', 'keyUp']) await cmd('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: { ArrowDown: 40, Escape: 27 }[key] || 0 }); }, async go(q = '') { const done = new Promise(r => { loaded = r; }); await cmd('Page.navigate', { url: `http://127.0.0.1:${port}/${q}` }); await done; await until(() => evaluate('!!window.trainer'), 10000, 'page').catch(e => { throw new Error(`${e.message}: ${errors.join('\n')}`); }); await sleep(200); },
        async shot(file) { const { data } = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(data, 'base64')); } };
    }
    return { page, close, dir, pids: [web.pid, app.pid] };
  } catch (e) { await close(); throw e; }
}
