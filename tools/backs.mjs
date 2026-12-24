/* node tools/backs.mjs   the photographs behind the menu, one of each building (backs/*.jpg): the same views as js/stage.js, without anybody
   in them. Again whenever a building, its light or its view there has changed. Also icon.png from the drawing below. */
import fs from 'node:fs';
import { open, until } from './chrome.mjs';
const ROOT = new URL('../', import.meta.url), W = 1920, H = 1080, c = await open(), ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0b1c2a"/><g fill="none" stroke="#f7c22d" stroke-width="44" stroke-linecap="round"><path d="M214 128A134 134 0 0 0 214 384"/><path d="M298 128A134 134 0 0 1 298 384"/></g><circle cx="256" cy="256" r="30" fill="#eef6f4"/></svg>`;
const keep = (name, url) => { const b = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(new URL(name, ROOT), b); console.log(name, Math.round(b.length / 1024), 'KB'); };
try {
  fs.mkdirSync(new URL('backs/', ROOT), { recursive: true }); const p = await c.page({ w: W, h: H }); await p.go(); await p.eval(`(async () => { trainer.scene.r.people.make(); window.__m = await import('/js/stage.js'); window.requestAnimationFrame = () => 0; })()`);
  for (const place of ['factory', 'institute', 'quay', 'cistern']) {
    await until(() => p.eval(`(() => { const S = trainer.scene; for (const end = performance.now() + 250; performance.now() < end && S.wants('${place}');) S.prepare('${place}'); return S.r.people.done && S.traced('${place}'); })()`), 90000, 'light');
    keep(`backs/${place}.jpg`, await p.eval(`(() => { const S = trainer.scene, eng = __m.stage('${place}', { ...trainer.settings, bright: 1, detail: 2 }), see = eng.view; eng.view = () => { const q = see(); return { ...q, p: { ...q.p, y: -90 } }; }; S.reset(); S.r.size(${W}, ${H}, 1); S.draw(eng, 1, { torch: false }); S.draw(eng, 1, { torch: false }); return S.canvas.toDataURL('image/jpeg', .82); })()`));
  }
  keep('icon.png', await p.eval(`(async () => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(${JSON.stringify(ICON)}); await i.decode(); const k = document.createElement('canvas'); k.width = k.height = 512; k.getContext('2d').drawImage(i, 0, 0, 512, 512); return k.toDataURL('image/png'); })()`)); if (p.errors.length) console.log(p.errors);
} finally { await c.close(); }
