/* node --test tests/serve.test.mjs   the server gives out the page and nothing else of the project */
import { test } from 'node:test'; import assert from 'node:assert'; import { spawn } from 'node:child_process'; import { request } from 'node:http'; import { guard } from '../tools/chrome.mjs';
test('the page is served, the project around it is not', async () => {
  const web = spawn('python3', ['serve.py', '--port', '0'], { cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'] }), release = guard([web]);
  try {
    const port = await new Promise((ok, no) => { web.stdout.once('data', d => ok(+String(d).match(/:(\d+)\//)[1])); web.once('exit', () => no(new Error('serve.py did not start'))); });
    const get = path => new Promise((ok, no) => request({ port, host: '127.0.0.1', path }, r => { r.resume(); ok(r.statusCode); }).on('error', no).end());
    for (const p of ['/', '/?fps', '/healthz', '/style.css', '/js/main.js', '/js/core/engine.js', '/sounds/hall-1.flac', '/people/detective.bin', '/people/detective.0.jpg', '/people/astronaut.2.jpg', '/people/andromeda.bin', '/backs/factory.jpg', '/icon.png', '/app.webmanifest']) assert.equal(await get(p), 200, p);
    for (const p of ['/serve.py', '/SOUL.md', '/.git/config', '/js/../serve.py', '/js/%2e%2e/.git/config', '/js', '/nothing']) assert.equal(await get(p), 404, p);
  } finally { web.kill(); release(); }
});
