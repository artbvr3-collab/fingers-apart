/* node --test tests/cleanup.test.mjs   a check that is cut off halfway leaves no server, no Chrome and no folder behind */
import { test } from 'node:test'; import assert from 'node:assert'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { chrome, open, until } from '../tools/chrome.mjs';
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
const gone = (pids, dir) => until(() => !pids.some(alive) && !fs.existsSync(dir), 10000, 'clean end');
for (const signal of ['SIGINT', 'SIGTERM', 'SIGKILL']) test(`a check stopped with ${signal} cleans up`, { skip: !chrome }, async () => {
  const code = `import { open } from './tools/chrome.mjs'; const c = await open(); const p = await c.page(); await p.go(); console.log(JSON.stringify({ pids: c.pids, dir: c.dir })); setInterval(() => { }, 1000);`;
  const run = spawn(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const { pids, dir } = JSON.parse(await new Promise((ok, no) => { run.stdout.once('data', ok); run.once('exit', () => no(new Error('the check did not start'))); }));
    assert.ok(pids.length === 2 && pids.every(alive) && fs.existsSync(dir), 'server, Chrome and folder are there'); run.kill(signal); await gone(pids, dir);
  } finally { run.kill('SIGKILL'); }
});
test('a check that ends by itself cleans up too', { skip: !chrome }, async () => { const c = await open(); await c.close(); await gone(c.pids, c.dir); });
