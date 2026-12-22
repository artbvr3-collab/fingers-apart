/* Screens around the game. Every screen is a function that fills #ui; nothing here knows the engine. */
import { store } from './store.js';
import { SETTINGS, defaultSettings } from './core/settings.js';
import { ACTIONS, ACTION_NAME, bindingName, buttonName, pressure, assign, Capture, pushedAxis } from './core/bindings.js';
import { deadzone, curve } from './core/stick.js';
import { taxTable, MIN_PRESSES } from './core/tax.js';
import { audible } from './audio.js';

export const MODE_NAME = { track: 'Цель и команды', duel: 'Дуэль на ходу', hold: 'Чистый трекинг', precise: 'Точный выстрел', dodge: 'Уклонение' };
const TAXED = new Set(['track', 'duel', 'dodge']);   // where presses are part of the job
const root = document.getElementById('ui');
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return e;
}
const NS = 'http://www.w3.org/2000/svg', svg = (t, a = {}, ...kids) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); e.append(...kids); return e; };
const plural = (n, a, b, c) => { const d = n % 100, u = n % 10; return `${n} ${d > 10 && d < 15 ? c : u === 1 ? a : u > 1 && u < 5 ? b : c}`; };
export const dec = v => v.toFixed(1).replace('.', ',');
const btn = (text, onclick, plain) => h(plain ? 'button.btn.plain' : 'button.btn', { type: 'button', onclick }, text);

export class UI {
  constructor(app) { this.app = app; this.tick = null; this.back = null; this.name = ''; }
  show(name, el, { tick = null, back = null, lock = false, focus } = {}) { this.name = name; this.tick = tick; this.back = back; this.lock = lock; root.replaceChildren(el); (focus || el.querySelector('button, input'))?.focus({ preventScroll: true }); if (name === 'check') tick(0); }
  /* a run ends or breaks off with sticks tilted and buttons being hammered: 
     presses are ignored for a moment, and what is held counts only after it was let go */
  settle() { this.calm = .7; this.stale = new Set(['up', 'down', 'left', 'right', 'ok', 'back', 'menu']); }
  hide() { this.name = ''; this.tick = this.back = null; this.lock = false; root.replaceChildren(); }

  /* the pad walks through whatever can be focused */
  nav(keys, dt, held) {
    if (this.calm > 0) { this.calm -= dt; return; }
    if (this.stale?.size) { for (const k of this.stale) if (!held[k]) this.stale.delete(k); keys = keys.filter(k => !this.stale.has(k)); }
    if (this.lock || !keys.length) return; const all = [...root.querySelectorAll('button, input')].filter(e => !e.disabled && e.offsetParent), at = all.indexOf(document.activeElement);
    for (const k of keys) {
      const e = document.activeElement, range = e?.type === 'range';
      if (k === 'ok') { if (at >= 0 && !range) { e.click(); return; } } else if (k === 'back') { this.back?.(); return; }
      else if ((k === 'left' || k === 'right') && range) { k === 'left' ? e.stepDown() : e.stepUp(); e.dispatchEvent(new Event('input')); }
      else if (k !== 'menu') { const to = all[at < 0 ? 0 : Math.max(0, Math.min(all.length - 1, at + (k === 'up' || k === 'left' ? -1 : 1)))]; to?.focus(); to?.scrollIntoView({ block: 'nearest' }); }
    }
  }
  padLine() { const el = h('p.pad', { role: 'status' }); let was; const tick = () => { const i = this.app.input, now = i.raw ? i.raw.id : ''; if (now === was) return; was = now; el.classList.toggle('on', !!now); el.textContent = now ? `Геймпад виден: ${now.replace(/\s*\(.*$/, '') || now}` : 'Геймпад не виден. Подключи его и нажми на нём любую кнопку'; }; tick(); return { el, tick }; }

  menu() {
    const { app } = this, pad = this.padLine(), item = (title, text, go, note, small) => h(small ? 'button.go.small' : 'button.go', { type: 'button', onclick: go }, h('b', {}, title), note && h('em', {}, note), text && h('span', {}, text));
    const lvl = m => store.last(m, 1).length ? `сложность ${dec(store.levels[m] || 0)}` : '';
    const test = item('Проверка геймпада', store.checked ? 'Стики, кнопки, назначение' : 'Начни отсюда: видно ли геймпад и всё ли нажимается', () => this.check()), track = item(MODE_NAME.track, 'Держи буй в прицеле и выполняй команды, полторы минуты', () => app.start('track'), lvl('track'));
    this.show('menu', h('section.sign.side', {}, h('h1', {}, 'Пальцы врозь'), h('p.lead', {}, 'Кнопки не должны сбивать прицел и останавливать бег. После забега видно, сколько точности стоит каждая.'), pad.el,
      h('.list', {}, test, track, item(MODE_NAME.duel, 'Буй стреляет в ответ, две минуты', () => app.start('duel'), lvl('duel'))),
      h('.list', {}, h('h3', {}, 'По отдельности, по минуте'), ...[['hold', 'Только вести буй'], ['precise', 'Один выстрел на мяч'], ['dodge', 'Только уворачивайся']].map(([m, t]) => h('button.go.small.one', { type: 'button', onclick: () => app.start(m) }, h('b', {}, MODE_NAME[m]), h('span', {}, t), h('em', {}, lvl(m))))),
      h('.list.across', {}, item('Настройки', '', () => this.settings(), '', true), item('Разминка', '', () => app.start('free'), '', true), store.runs.length ? item('Прошлые результаты', '', () => this.history(), '', true) : null)), { tick: pad.tick, focus: store.checked ? track : test });
  }

  /* ---- what the browser sees ---- */
  check() {
    const { app } = this, { input } = app; let shape = '', live = null, hold = { a: 0, b: 0 }, armed = false; const seen = new Set();
    const body = h('.', {}), toBind = btn('Назначить кнопки', () => this.bind()), out = btn('В меню', () => this.menu(), true), barA = h('i'), barB = h('i'); toBind.append(barA); out.append(barB);
    const tip = h('p.lead', {}), el = h('section.sign.wide', {}, h('h2', {}, 'Проверка геймпада'), body, tip, h('.bar', {}, toBind, out));
    const none = () => h('.', {}, h('p.pad', {}, 'Браузер пока не видит геймпад'), h('ol.lead', { style: 'padding-left:1.2em;margin-top:1rem;display:grid;gap:.4rem' }, h('li', {}, 'Нажми любую кнопку на геймпаде: до первого нажатия браузер его скрывает.'), h('li', {}, 'Смени способ подключения: провод, приёмник или Bluetooth. На Mac часть геймпадов видна только одним из них.'), h('li', {}, 'Попробуй другой режим геймпада (Xbox, Switch, Android) и другой браузер: Chrome, Firefox, Safari.'), h('li', {}, 'Не помогло — открой эту страницу на компьютере с Windows.')));
    const build = pad => {
      const st = input.standard, ring = k => { const raw = svg('circle', { r: 5, fill: '#cf2f1b' }), use = svg('circle', { r: 9, fill: 'none', stroke: '#12345b', 'stroke-width': 3 }), dead = svg('circle', { r: 0, fill: '#b9d3d2' }); return { k, raw, use, dead, el: h('figure', {}, svg('svg', { viewBox: '-112 -112 224 224' }, svg('circle', { r: 104, fill: '#dcebea' }), dead, svg('path', { d: 'M-104 0H104M0-104V104', stroke: '#b9d3d2' }), use, raw), h('figcaption')) }; };
      const L = ring('l'), R = ring('r'), trig = ['aim', 'fire'].map(a => ({ a, bar: h('u'), num: h('span'), name: ACTION_NAME[a] })), cells = pad.buttons.map((_, i) => h('span', {}, buttonName(i, st))), axes = pad.axes.map(() => ({ bar: h('u'), num: h('span') })), does = ACTIONS.map(a => ({ a: a.id, el: h('li', {}, h('span', {}, a.name), h('b', {}, bindingName(input.profile.actions[a.id], st))) }));
      body.replaceChildren(h('.check', {}, h('.', { style: 'display:grid;gap:1.4rem;align-content:start' }, h('p.pad.on', {}, pad.id || 'Геймпад без имени'), !st && h('p.lead', {}, 'Браузер не узнал раскладку этого геймпада. Назови ему стики и кнопки на следующем экране.'), h('.sticks', {}, L.el, R.el), h('.trig', {}, trig.flatMap(t => [h('span', {}, t.name), h('.gauge', {}, t.bar), t.num]))),
        h('.', { style: 'display:grid;gap:1.4rem;align-content:start' }, h('.', {}, h('h3', { style: 'margin-bottom:.5rem' }, 'Всё, что сообщает браузер'), h('.cells', {}, cells)), !st && h('.trig', {}, axes.flatMap((a, i) => [h('span', {}, `Ось ${i}`), h('.gauge', {}, a.bar), a.num])), h('.', {}, h('h3', { style: 'margin-bottom:.3rem' }, 'Что это делает в игре'), h('ul.does', {}, does.map(d => d.el))))));
      live = p => { const s = app.settings; for (const [q, x, y, dz, name] of [[L, input.sticks.lx, input.sticks.ly, s.deadLeft, 'Левый, ходьба'], [R, input.sticks.rx, input.sticks.ry, s.deadRight, 'Правый, прицел']]) { q.dead.setAttribute('r', dz * 100); q.raw.setAttribute('cx', x * 100); q.raw.setAttribute('cy', y * 100); const d = deadzone(x, y, dz); q.use.setAttribute('cx', d.x * 100); q.use.setAttribute('cy', d.y * 100); q.el.lastChild.textContent = `${name}: ${Math.round(Math.hypot(x, y) * 100)}%`; }
        for (const t of trig) { const v = pressure(p, input.profile.actions[t.a]); t.bar.style.width = v * 100 + '%'; t.num.textContent = Math.round(v * 100) + '%'; }
        p.buttons.forEach((b, i) => { const on = b.pressed || b.value > .35; if (on) seen.add(i); cells[i]?.classList.toggle('on', on); cells[i]?.classList.toggle('was', seen.has(i)); }); axes.forEach((a, i) => { a.bar.style.width = (p.axes[i] + 1) * 50 + '%'; a.num.textContent = dec(p.axes[i]); }); for (const d of does) d.el.classList.toggle('on', !!input.held[d.a]); };
    };
    this.show('check', el, { lock: true, focus: toBind, back: () => this.menu(), tick: dt => {
      const p = input.raw, now = p ? `${p.id}/${p.buttons.length}/${p.axes.length}` : 'none'; if (now !== shape) { shape = now; live = null; seen.clear(); if (p) { build(p); store.checked = true; store.save(); } else body.replaceChildren(none()); tip.textContent = p ? 'Нажми по очереди всё, включая лепестки и дополнительные бамперы: они засветятся как те кнопки, которые повторяют. Подчёркнутые уже проверены.' : ''; const st = input.standard, a = input.profile?.actions; toBind.firstChild.textContent = p ? `Назначить кнопки: удерживай ${st ? buttonName(0, st) : bindingName(a.jump)}` : 'Назначить кнопки'; toBind.hidden = !p; out.firstChild.textContent = p ? `В меню: удерживай ${st ? buttonName(1, st) : bindingName(a.slide)}` : 'В меню'; (p ? toBind : out).focus(); }
      if (!p) return; live(p); const { ok, back } = input.navHeld; if (!ok && !back) armed = true;   // the press that opened the screen does not count
      hold.a = armed && ok ? hold.a + dt : 0; hold.b = armed && back ? hold.b + dt : 0; barA.style.width = Math.min(1, hold.a / .8) * 100 + '%'; barB.style.width = Math.min(1, hold.b / .8) * 100 + '%'; if (hold.a > .8) this.bind(); else if (hold.b > .8) this.menu();
    } });
  }
  bind(focusId, note = '') {
    const { input } = this.app; if (!input.raw) return this.check(); const st = input.standard, { actions, sticks } = input.profile, status = h('p.lead', { role: 'status' }, note || 'Лепестки и дополнительные бамперы настраивай на самом геймпаде: игра увидит кнопку, которую они повторяют.');
    const rows = ACTIONS.map(a => { const b = h('button.go.small', { type: 'button', onclick: () => this.capture(a) }, h('b', {}, a.name), h('em', {}, bindingName(actions[a.id], st))); if (a.id === focusId) b.dataset.focus = '1'; return b; });
    const el = h('section.sign.side', {}, h('h2', {}, 'Назначение кнопок'), status, h('.list', {}, rows), h('.list', {}, h('button.go.small', { type: 'button', onclick: () => this.sticks() }, h('b', {}, 'Определить стики'), h('em', {}, `оси ${sticks.lx.i}, ${sticks.ly.i}, ${sticks.rx.i}, ${sticks.ry.i}`))), h('.bar', {}, btn('Готово', () => this.check()), btn('Вернуть исходные', () => { store.resetProfile(input.id); input.reload(); this.bind(null, 'Вернул исходную раскладку.'); }, true)));
    this.show('bind', el, { back: () => this.check(), focus: el.querySelector('[data-focus]') || rows[0], tick: () => { if (!input.raw) this.check(); } });
  }
  ask(title, text, { tick, cancel }) { const count = h('p'), el = h('.ask', {}, h('h2', {}, title), h('p', {}, text), count, btn('Отмена', cancel, true)); let left = 10; this.show('ask', el, { lock: true, back: cancel, tick: dt => { left -= dt; count.textContent = `Жду ещё ${Math.max(0, Math.ceil(left))} с`; if (left <= 0) cancel(); else tick(); } }); }
  capture(a) {
    const { input } = this.app, s = input.profile.sticks, cap = new Capture(input.raw, Object.values(s).map(x => x.i)), done = () => this.bind(a.id);
    this.ask(a.name, 'Нажми и отпусти кнопку для этого действия', { cancel: done, tick: () => { if (!input.raw) return this.check(); const got = cap.read(input.raw, performance.now() / 1000); if (!got) return;
      const { actions, swapped } = assign(input.profile.actions, a.id, got); store.setProfile(input.id, { sticks: s, actions }); input.reload(); input.buttons.held[a.id] = true; if (swapped) input.buttons.held[swapped] = true; input.navHeld = { ...input.navHeld, ok: true, back: true };
      this.bind(a.id, `${a.name}: ${bindingName(got, input.standard)}.` + (swapped ? ` ${ACTION_NAME[swapped]} теперь на «${bindingName(actions[swapped], input.standard)}».` : '')); } });
  }
  sticks() {
    const { input } = this.app, steps = [['lx', 'Левый стик вправо'], ['ly', 'Левый стик вниз'], ['rx', 'Правый стик вправо'], ['ry', 'Правый стик вниз']], got = {}, end = () => this.bind();
    const next = i => { if (i === steps.length) { store.setProfile(input.id, { sticks: got, actions: input.profile.actions }); input.reload(); return this.bind(null, 'Стики определены.'); }
      let start = null, calm = 0, axis = null; const [k, text] = steps[i]; this.ask(text, 'Наклони до упора и отпусти', { cancel: end, tick: () => { const p = input.raw; if (!p) return this.check();
        if (!start) { this.prev ??= [...p.axes]; calm = p.axes.every((v, j) => Math.abs(v - this.prev[j]) < .03) ? calm + 1 : 0; this.prev = [...p.axes]; if (calm > 10) { start = [...p.axes]; this.prev = null; } return; }   // wait until the previous stick is back
        axis ||= pushedAxis(start, p.axes, Object.values(got).map(a => a.i)); if (axis && Math.abs(p.axes[axis.i] - start[axis.i]) < .25) { got[k] = axis; next(i + 1); } } }); };
    this.prev = null; next(0);
  }

  /* ---- settings ---- */
  settings(from = () => this.menu(), inGame = false) {
    const { app } = this, s = app.settings, plot = h('canvas', { width: 340, height: 340, role: 'img', 'aria-label': 'График: отклонение правого стика и скорость поворота' }), read = h('p.lead', {});
    const rows = SETTINGS.map(d => { const out = h('output'), show = () => { out.textContent = d.bool ? (s[d.id] ? 'да' : 'нет') : d.show(s[d.id]); }, set = v => { s[d.id] = v; app.changed(); show(); };
      const inp = d.bool ? h('input', { type: 'checkbox', checked: s[d.id], onchange: e => set(e.target.checked) }) : h('input', { type: 'range', min: d.min, max: d.max, step: d.step, value: s[d.id], oninput: e => set(+(+e.target.value).toFixed(2)) }); show(); return h('label.row', {}, h('span', {}, d.name), inp, out, d.hint && h('small', {}, d.hint)); });
    const el = h('section.sign.wide', {}, h('h2', {}, 'Настройки'), h('.tune', {}, h('.rows', {}, rows), h('.', { style: 'display:grid;gap:.8rem;position:sticky;top:0' }, h('h3', {}, 'Отклик правого стика'), plot, read)),
      h('.bar', {}, inGame ? btn('Назад', from) : btn('Попробовать на арене', () => app.start('free')), !inGame && btn('В меню', from, true), btn('Вернуть исходные', () => { Object.assign(s, defaultSettings()); app.changed(); this.settings(from, inGame); }, true)));
    const g = plot.getContext('2d'); let last = ''; this.show('settings', el, { back: from, tick: () => {
      const { rx, ry } = app.input.sticks, m = Math.min(1, Math.hypot(rx, ry)), key = [m.toFixed(3), s.curve, s.deadRight, s.sensX].join(); if (key === last) return; last = key; const W = 340, X = v => 20 + v * 300, Y = v => 320 - v * 300, f = v => curve(deadzone(v, 0, s.deadRight).m, s.curve);
      g.clearRect(0, 0, W, W); g.fillStyle = '#b9d3d2'; g.fillRect(X(0), Y(1), 300 * s.deadRight, 300); g.strokeStyle = '#b9d3d2'; g.lineWidth = 2; g.strokeRect(20, 20, 300, 300); g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(1)); g.stroke(); g.strokeStyle = '#12345b'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); for (let v = 0; v <= 1.001; v += .01) g.lineTo(X(v), Y(f(v))); g.stroke();
      g.fillStyle = '#cf2f1b'; g.beginPath(); g.arc(X(m), Y(f(m)), 10, 0, 7); g.fill(); read.textContent = `Стик ${Math.round(m * 100)}%, поворот ${Math.round(f(m) * s.sensX)}°/с`; } });
  }

  pause(mode, why) {
    const { app } = this, pad = this.padLine(), free = mode === 'free', sound = !audible() && app.settings.volume > 0;
    this.show('pause', h('section.sign.side', { style: 'margin:auto' }, h('h2', {}, 'Пауза'), why && h('p.lead', {}, why), pad.el, h('.list', {}, h('button.go', { type: 'button', onclick: () => app.resume() }, h('b', {}, 'Продолжить')), h('button.go', { type: 'button', onclick: () => this.settings(() => this.pause(mode), true) }, h('b', {}, 'Настройки')), !free && h('button.go', { type: 'button', onclick: () => app.start(mode) }, h('b', {}, 'Начать заново')), h('button.go', { type: 'button', onclick: () => app.quit() }, h('b', {}, 'В меню'), !free && h('span', {}, 'Забег не сохранится'))), sound && h('p.lead', {}, 'Звук включится после щелчка мышью по странице: по нажатию геймпада браузер может его не дать.')), { tick: pad.tick, back: () => app.resume() });
  }

  /* ---- results ---- */
  taxBlock(runs) {
    const { baseline, rows } = taxTable(runs.map(r => r.tax)), worst = rows.find(r => r.sure), top = Math.max(30, ...rows.filter(r => r.enough).map(r => r.tax)), box = h('.tax');
    for (const r of rows) {
      const name = h('span', {}, ACTION_NAME[r.id] || r.id, r.moved ? h('small', {}, r.stopped ? `бег сбился ${r.stopped} из ${r.moved}` : 'бег не сбился') : null);
      if (!r.enough) { box.append(name, h('span.none', {}, `Мало данных: ${plural(r.n, 'нажатие', 'нажатия', 'нажатий')} из ${MIN_PRESSES}`)); continue; }
      const loss = Math.round(r.tax), u = h(r.sure ? 'u' : 'u.weak'); u.style.width = Math.max(0, r.tax) / top * 100 + '%'; box.append(name, h('.line', {}, u), h('span.val', {}, h('b', {}, loss > 0 ? `−${loss} п.` : loss < 0 ? `+${-loss} п.` : '0'), ` ± ${Math.max(1, Math.round(r.error))}`, h('small', {}, plural(r.n, 'нажатие', 'нажатия', 'нажатий'))));
    }
    const text = baseline === null ? 'Времени без нажатий набралось слишком мало, сравнивать не с чем.' : worst ? `Дороже всего обходится «${ACTION_NAME[worst.id].toLowerCase()}»: минус ${plural(Math.round(worst.tax), 'пункт', 'пункта', 'пунктов')} точности.` : rows.some(r => r.enough) ? runs.length > 4 ? 'Ни одна кнопка не сбивает прицел заметно сильнее случайного разброса.' : 'Уверенного вывода пока нет: разница не больше случайного разброса. Несколько забегов покажут точнее.' : 'Нажатий пока мало для вывода. Сыграй ещё раз, данные складываются.';
    return { baseline, el: h('.', { style: 'display:grid;gap:1rem' }, h('h3', {}, text), rows.length ? box : null, rows.some(r => r.enough && !r.sure) && h('p.lead', {}, 'Полосатая полоса — потеря в пределах случайного разброса, выводов по ней делать рано.')) };
  }
  results(run, all = false) {
    const { app } = this, runs = all ? store.last(run.mode) : [run], taxed = TAXED.has(run.mode), tax = taxed && this.taxBlock(runs), prev = store.last(run.mode, 2).at(-2), c = run.counts, before = prev && prev !== run ? taxTable([prev.tax]).baseline : null, fact = (v, t) => h('div', {}, h('b', {}, v), h('span', {}, t));
    const one = taxTable([run.tax]).baseline, facts = [taxed && one !== null && fact(`${Math.round(one)}%`, before === null || before === undefined ? 'прицел на цели без нажатий' : `прицел на цели без нажатий, в прошлый раз ${Math.round(before)}%`)];
    const was = k => prev && prev !== run && Number.isFinite(prev[k]) ? prev[k] : null, times = v => v.toFixed(2).replace('.', ',') + ' с';
    if (run.mode === 'hold') facts.push(fact(`${Math.round(run.share * 100)}%`, 'времени на цели' + (was('share') !== null ? `, в прошлый раз ${Math.round(was('share') * 100)}%` : '')), fact(`${dec(run.best)} с`, 'дольше всего без срыва'));
    else if (run.mode === 'precise') facts.push(fact(`${run.hits} из ${run.fired}`, 'выстрелов попали'), fact(run.lost, 'мячей ушло'), run.pace !== null && fact(times(run.pace), 'на один мяч' + (was('pace') !== null ? `, в прошлый раз ${times(was('pace'))}` : '')));
    else if (run.mode === 'dodge') facts.push(fact(run.taken, 'попаданий в тебя' + (was('taken') !== null ? `, в прошлый раз ${was('taken')}` : '')), fact(run.dodged, 'раз увернулся'), fact(`${Math.floor(run.best)} с`, 'дольше всего без попаданий'), fact(run.falls, 'падений'));
    else if (c) { const n = c.ok + c.aim + c.wrong + c.late; facts.push(fact(`${c.ok} из ${n}`, 'команд зачтено')); if (n > c.ok) facts.push(fact(n - c.ok, 'мимо: ' + [c.aim && `прицел сорвался ${c.aim}`, c.late && `поздно ${c.late}`, c.wrong && `не та кнопка ${c.wrong}`].filter(Boolean).join(', '))); } else facts.push(fact(run.kills, 'сбито буёв'), fact(run.taken, 'попаданий в тебя'), fact(run.falls, 'падений'));
    facts.push(fact(`${Math.round(run.moved * 100)}%`, 'времени в движении'), fact(dec(run.level), `сложность в конце, пик ${dec(run.peak)}`));
    const again = btn('Ещё раз', () => app.start(run.mode)), many = store.last(run.mode).length > 1;
    this.show('results', h('section.sign.wide', {}, h('h2', {}, MODE_NAME[run.mode]), h('.facts', {}, facts), taxed && h('h2', { style: 'font-size:1.5rem' }, all ? `Цена кнопок за последние забеги: ${runs.length}` : 'Цена кнопок в этом забеге'), tax && tax.el, h('.bar', {}, again, taxed && many && btn(all ? 'Только этот забег' : 'Последние забеги вместе', () => this.results(run, !all), true), btn('В меню', () => app.quit(), true))), { back: () => app.quit(), focus: again });
  }
  history() {
    const modes = Object.keys(MODE_NAME).filter(m => store.last(m).length);
    this.show('history', h('section.sign.wide', {}, h('h2', {}, 'Прошлые результаты'), ...modes.map(m => { const runs = store.last(m), t = TAXED.has(m) && this.taxBlock(runs), value = m === 'hold' ? r => `${Math.round(r.share * 100)}%` : m === 'precise' ? r => `${r.hits} из ${r.fired}` : m === 'dodge' ? r => r.taken : r => { const v = taxTable([r.tax]).baseline; return v === null ? '—' : Math.round(v) + '%'; }, what = m === 'hold' ? 'Время на цели' : m === 'precise' ? 'Попадания' : m === 'dodge' ? 'Попаданий в тебя' : 'Прицел на цели без нажатий'; return h('.', { style: 'display:grid;gap:1rem' }, h('h2', { style: 'font-size:1.5rem' }, MODE_NAME[m]), h('p.lead', {}, `Последние забеги: ${runs.length}. ${what}, от старых к новым: ${runs.map(value).join(', ')}.`), t && t.el); }), h('.bar', {}, btn('В меню', () => this.menu()))), { back: () => this.menu() });
  }
}
