/* What tools/holes.mjs, walkby.mjs and blind.mjs share: a big level in a page, by the id of its plan.
     const { p } = await enter(chrome, 'freight', { w, h }); await hold(p);      the level stands still, its light is traced, nobody is in it
   What a level says about itself for these tools stands in tools/levels/ID.mjs (all of it optional): way, states, boss, after, views, harmless; tools/levels/freight.mjs is the example. */
import fs from 'node:fs';
import os from 'node:os';
import { sleep, until } from './chrome.mjs';
export const about = async id => { const at = new URL(`./levels/${id}.mjs`, import.meta.url); return fs.existsSync(at) ? (await import(at)).default : {}; };
/* Somebody may be working on this computer: with --slow the tool and the Chrome it starts take what is left over (nice 15), and stop for a moment between two batches */
export function gentle(slow) { if (!slow) return () => {}; try { os.setPriority(0, 15); } catch { /* as it is, then */ } let last = Date.now(); return async (ms = 30, after = 150) => { if (Date.now() - last < after) return; await sleep(ms); last = Date.now(); }; }
/* --name value or --name=value, the rest in order */
export function options(argv, flags = []) { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (!a.startsWith('--')) { o._.push(a); continue; } const [k, v] = a.slice(2).split(/=(.*)/s); o[k] = v ?? (flags.includes(k) || argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]); } return o; }

/* A page on the level, just started. The settings are those of somebody who has never changed any */
export async function enter(c, id, { w = 1280, h = 720, detail = 2, settings = {} } = {}) {
  const p = await c.page({ w, h }); await p.go(); await p.eval(`__pad.on = true; Object.assign(trainer.settings, ${JSON.stringify({ detail, full: false, volume: 0, music: 0, ...settings })}); 0`); await sleep(200); await p.eval(`trainer.start('rooms', ${JSON.stringify(id)}); 0`);
  const bad = () => { if (p.errors.length) throw new Error(p.errors.join('\n').slice(0, 1500)); }; await until(async () => { bad(); return p.eval(`(() => { const w = trainer.scene.sites[${JSON.stringify(id)}]?.done; if (!w || !trainer.scene.r.people.done) return false; if (!w.trace.done) w.trace.step(900, true); return w.trace.done && trainer.lit; })()`); }, 120000, 'light'); bad(); return p;
}
/* From here on time belongs to us: the clock of the page stands still, its loop runs only when __tick is called, by so many milliseconds. After the light has been traced: that watches the clock */
export const FREEZE = `(() => { if (window.__tick) return 0; let now = performance.now(), next = null; const own = performance.now.bind(performance), raf = window.requestAnimationFrame; window.__own = own; performance.now = () => now; window.requestAnimationFrame = f => { next = f; return 1; };
  window.__clock = ms => { now += ms; }; window.__tick = ms => { now += ms; const f = next; next = null; f?.(now); }; window.__thaw = () => { performance.now = own; window.requestAnimationFrame = raf; const f = next; next = null; if (f) raf(f); delete window.__tick; }; return 0; })()`;
/* the level without anybody and without anything that moves by itself; a camera that goes where it is put */
export async function hold(p) {
  await p.eval(FREEZE); await p.eval('new Promise(r => setTimeout(r, 120))');
  await p.eval(`(async () => { const { setLevel } = await import('/js/core/world.js'), { close } = await import('/js/core/site.js'), e = trainer.eng, m = e.mode, s = trainer.scene; e.foes = []; e.enemy = null; m.t = Math.max(m.t, 1); m.__step = m.step; m.step = () => {}; trainer.pace.play = () => null; trainer.pace.sharp = 1; const view = e.view.bind(e); let eye = null, before = performance.now();
    window.__eye = q => { eye = q; const P = e.player; Object.assign(P.p, { x: q.x, y: q.y - 1.7, z: q.z }); P.v = { x: 0, y: 0, z: 0 }; P.yaw = P.body = q.yaw; P.pitch = q.pitch; P.down = 0; P.hp = 100; s.hand = null; };
    e.view = () => { setLevel(e.level); const v = view(); if (!eye) return v; const c = Math.cos(eye.pitch); return { ...v, p: { x: eye.x, y: eye.y - 1.7, z: eye.z }, cam: { x: eye.x, y: eye.y, z: eye.z, f: { x: Math.sin(eye.yaw) * c, y: Math.sin(eye.pitch), z: -Math.cos(eye.yaw) * c }, far: 3 } }; };
    window.__draw = (n = 1) => { for (let i = 0; i < n; i++) { __clock(100); e.events.length = 0; s.draw(e, .1, { torch: trainer.torch }); } };
    /* the level as a record says; and some seconds of its own life, with nobody whom anything could hurt */
    window.__set = async f => { e.foes = []; await f(m, e); if (m.follow) m.follow(true); close(e.level); e.foes = e.foes.filter(q => q.boss); }; window.__live = sec => { const P = e.player, p = { ...P.p }; for (let i = 0; i < sec * 240; i++) { P.hp = 100; P.down = 0; Object.assign(P.p, p); setLevel(e.level); m.__step(1 / 240, []); e.events.length = 0; } e.foes = e.foes.filter(q => q.boss); m.shots = []; };
    /* the triangles: every mesh once, and what stands where in the picture from this eye */
    const known = new Map(), list = [], g = s.r.gl; window.__mesh = (i, from, n) => { const m = list[i], o = new Float32Array(Math.min(n, m.n * 10 - from)); g.bindBuffer(g.ARRAY_BUFFER, m.buf); g.getBufferSubData(g.ARRAY_BUFFER, from * 4, o); g.bindBuffer(g.ARRAY_BUFFER, null); const b = new Uint8Array(o.buffer); let t = ''; for (let k = 0; k < b.length; k += 32768) t += String.fromCharCode(...b.subarray(k, k + 32768)); return btoa(t); };
    window.__things = q => { __eye(q); const real = s.r.frame; let items = []; s.r.frame = a => { items = a.items; }; try { __draw(2); } finally { s.r.frame = real; } const w = s.works; return items.filter(i => (i.alpha ?? 1) > .6 || i.mesh === w.glass?.mesh).map(i => { if (i.a) return { stick: [i.a, i.b, i.r] }; let k = known.get(i.mesh); if (k === undefined) { known.set(i.mesh, k = list.length); list.push(i.mesh); } return { mesh: k, n: i.mesh.n, m: i.m && [...i.m], tint: i.tint && [...i.tint], what: i.mesh === w.house.mesh ? 'house' : i.mesh === w.ink.mesh ? 'ink' : i.mesh === w.glass?.mesh ? 'glass' : i.mesh === s.loose ? 'loose' : 'moving' }; }); };
    window.__level = () => { const l = e.level, box = b => ({ x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.z0, z1: b.z1, kind: b.kind, thin: b.thin, step: b.step, loose: b.loose }); return { solid: l.solid.map(box), shut: l.shut.map(box), chests: l.chests.length }; };
    return 0; })()`);
}
/* sets a state of tools/levels/ID.mjs: { set: function (mode, engine) in the page, live: seconds it needs } */
export const put = async (p, { set, live = 0 }) => { await p.eval(`(async () => { await __set(${set}); ${live ? `__live(${live});` : ''} __draw(3); })()`); };
export const degrees = ([x, v, y, yaw, pitch]) => `{ x: ${x}, y: ${y}, z: ${-v}, yaw: ${yaw * Math.PI / 180}, pitch: ${pitch * Math.PI / 180} }`;

/* What goes by itself as states where a level says nothing: the steps of the console (`step`), as many as it lists */
export async function states(p, plan, own) { if (own) return own; const spots = await p.eval(`trainer.eng.mode.book?.STEPS.map(s => s.at) || []`), at = n => spots[n] && [0, 90, 180, 270].map(a => [spots[n][0], spots[n][1], spots[n][2] + 1.7, a, 0]), list = await p.eval(`String(trainer.eng.mode.deed?.('step', '') || '')`).catch(() => ''); return list.split('\n').filter(l => /^\d+: /.test(l)).map(l => ({ name: `step ${parseInt(l)}`, set: `m => m.leap(${parseInt(l)})`, live: 2, at: at(parseInt(l)) })); }
