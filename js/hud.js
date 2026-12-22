/* Numbers and signs over the arena. Touches the page only when something has changed. */
import { ACTION_NAME, bindingName } from './core/bindings.js';
import { WEAPONS } from './core/player.js';
import { MAX } from './core/difficulty.js';
import { dec } from './ui.js';
import { verticalFov } from './core/settings.js';
const $ = q => document.querySelector(q);
const VERDICT = { ok: 'Есть', aim: 'Прицел сорвался', wrong: 'Не та кнопка', late: 'Поздно' }, WARN = { low: 'Жёлтая волна понизу: прыгай', high: 'Синяя волна поверху: подкат или кувырок' };

export class Hud {
  constructor() { this.el = $('#hud'); this.seen = new Map(); this.note = 0; this.pain = 0; }
  set(q, prop, v) { const k = q + prop; if (this.seen.get(k) === v) return; this.seen.set(k, v); const e = $(q); if (prop === 'text') e.textContent = v; else if (prop === 'scale') e.style.transform = `scaleX(${v})`; else if (prop === 'hidden') e.hidden = v; else if (prop === 'opacity') e.style.opacity = v; else e.classList.toggle(prop, v); }
  say(text, kind, time = .8) { const n = $('#note'); n.textContent = text; n.className = kind; this.note = time; }
  event(e, mode) {
    if (e.name === 'verdict') this.say(VERDICT[e.kind], e.kind === 'ok' ? 'ok' : 'bad', e.kind === 'ok' ? .55 : .9);
    if (e.name === 'warn' && WARN[e.kind] && mode.diff.level < 4) this.say(WARN[e.kind], 'info', 1.6);
    if (e.name === 'hurt') this.pain = 1; if (e.name === 'down') this.say('Сбит, поднимайся', 'bad', 1.5);
  }
  /* the ring is as wide as the forgiveness: once it touches the buoy, the aim counts */
  ring(eng) {
    const e = eng.enemy, c = eng.cam; if (!e || !c) return; const far = Math.hypot(e.p.x - c.x, e.p.y + 1 - c.y, e.p.z - c.z), r = Math.round(Math.min(90, Math.max(7, eng.tolerance / far * innerHeight / 2 / Math.tan(verticalFov(eng.s.fov, eng.player.ads) / 2))));
    if (this.seen.get('ring') !== r) { this.seen.set('ring', r); for (const q of document.querySelectorAll('#reticle .ring, #reticle .under')) q.setAttribute('r', r); }
  }
  draw(eng, dt, input, wait) {
    const m = eng.mode, P = eng.player, free = m.id === 'free', left = m.length - Math.max(0, m.t), count = m.t < 0 && !free ? Math.ceil(-m.t) : wait > 0 ? Math.ceil(wait) : 0;
    this.set('#clock b', 'text', free ? 'Разминка' : `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`); this.set('#clock span', 'text', free ? 'Настройки в паузе' : m.id === 'duel' ? `Сбито: ${m.kills}` : `Зачтено: ${m.judge.counts.ok}`);
    this.set('#level', 'hidden', free); this.set('#level b', 'text', dec(m.diff.level)); this.set('#level u', 'scale', (m.diff.level / MAX).toFixed(3)); this.set('#reticle', 'on', eng.on); this.ring(eng);
    const c = m.t >= 0 ? m.command : null; this.set('#call', 'hidden', !c || c.left === null); if (c && c.left !== null) { this.note = 0; this.set('#call b', 'text', ACTION_NAME[c.action]); this.set('#call kbd', 'hidden', m.diff.level >= 3); this.set('#call kbd', 'text', bindingName(input.profile?.actions[c.action], input.standard)); this.set('#call u', 'scale', Math.max(0, c.left).toFixed(3)); }
    this.note -= dt; if (this.note <= 0) $('#note').className = '';
    const goal = count ? free || wait > 0 ? '' : m.id === 'track' ? 'Веди буй прицелом и не стой на месте. Команда зачтётся, если кольцо не потеряет буй' : 'Двигайся: по стоящему попадают. Держи буй в прицеле и стреляй' : ''; const key = `${count}|${goal}`; if (this.seen.get('hint') !== key) { this.seen.set('hint', key); const b = document.createElement('b'); b.textContent = count; $('#hint').replaceChildren(...(count ? [b, goal] : [])); }
    this.set('#health', 'hidden', m.id !== 'duel'); this.set('#health u', 'scale', (Math.max(0, P.down > 0 ? 0 : P.hp) / 100).toFixed(2)); this.set('#health', 'low', P.hp < 35); this.set('#health b', 'text', P.down > 0 ? 0 : Math.ceil(P.hp));
    this.set('#ammo b', 'text', P.reload > 0 ? 'Перезарядка' : `${P.ammo[P.weapon]}`); this.set('#ammo span', 'text', WEAPONS[P.weapon].name); this.pain = Math.max(0, this.pain - dt * 2.5); this.set('#pain', 'opacity', (this.pain * .45).toFixed(2));
  }
}
