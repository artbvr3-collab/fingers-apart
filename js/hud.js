/* Numbers and signs over the arena. Touches the page only when something has changed. */
import { CALL_NAME, pressName } from './core/bindings.js';
import { ITEMS, FRAG, SMOKE, HOOK, sectors } from './core/heal.js';
import { SHIELD } from './core/combat.js';
import { spreadOf, loadOf } from './core/player.js';
import { recoilOf } from './core/recoil.js';
import { makeReticle, drawReticle, conePixels } from './reticle.js';
import { MAX } from './core/difficulty.js';
import { STUFF, SLOTS, LASTS, FEEDS, PIERCE } from './core/pack.js';
import { label } from './modes/field.js';
import { dec } from './ui.js';
const SLIP = { far: 'Too far for the hook', near: 'Too close for the hook', slips: 'The hook slips off here', empty: 'The hook is still charging' };
const $ = q => document.querySelector(q);
const VERDICT = { ok: 'Good', aim: 'Lost the target', wrong: 'Wrong button', late: 'Too late' }, WARN = { low: 'Low yellow wave: jump', high: 'High blue wave: crouch, slide or roll', bomb: 'Shell: get out of the circle' };
const GOAL = { track: 'Track the buoy and keep moving. A command counts only if your aim stays on the buoy', duel: 'Keep moving: stand still and you get hit. Stay on the buoy and shoot', hold: 'Keep your aim on the buoy and don’t stop moving', precise: 'One ball, one shot. Misses count', balls: 'Striped balls: pistol. Yellow balls: SMG. Reload before you run dry, it’s quicker', turn: 'Clear one side, turn around, clear the other. The arrow says what waits there: striped takes the pistol, yellow the SMG. Swap and reload while you turn', circuit: 'Run from circle to circle, each one sends up balls. Pop them on the move: they go much faster while you stand. Striped: pistol, yellow: SMG', range: 'The big yellow ball circles you: hold the SMG on it. Then small striped ones far across the pool: pistol', rooms: 'Eight rooms, some of them empty. Everyone has the same health and shield, and heads count for more. Nothing comes back by itself: heal, recharge', dodge: 'The buoy can’t be sunk. Dodge, and keep your aim on it' };

export class Hud {
  constructor() { this.el = $('#hud'); this.seen = new Map(); this.note = 0; this.pain = 0; this.side = 0; this.from = null; this.mark = 0; this.big = 0; this.dot = makeReticle($('#reticle')); this.wheel = null; }
  set(q, prop, v) { const k = q + prop; if (this.seen.get(k) === v) return; this.seen.set(k, v); const e = $(q); if (prop === 'text') e.textContent = v; else if (prop === 'scale') e.style.transform = `scaleX(${v})`; else if (prop === 'grow') e.style.transform = `scale(${v})`; else if (prop === 'turn') e.style.transform = `rotate(${v}deg)`; else if (prop === 'hidden') e.hidden = v; else if (prop === 'opacity') e.style.opacity = v; else e.classList.toggle(prop, v); }
  say(text, kind, time = .8) { const n = $('#note'); n.textContent = text; n.className = kind; this.note = time; }
  event(e, mode) {
    if (e.name === 'verdict') this.say(VERDICT[e.kind], e.kind === 'ok' ? 'ok' : 'bad', e.kind === 'ok' ? .55 : .9);
    if (e.name === 'warn' && WARN[e.kind] && mode.diff.level < 4) this.say(WARN[e.kind], 'info', 1.6);
    if (e.name === 'shot' && e.dud) this.say(e.weapon ? 'Yellow needs the SMG' : 'Striped needs the pistol', 'bad', .7);
    if (e.name === 'empty') { const none = mode.pack && !mode.pack.left(mode.eng.player.weapon); this.say(none ? `No ${STUFF[FEEDS[mode.eng.player.weapon]].name.toLowerCase()} left` : 'Empty: reload', 'bad', .8); } if (e.name === 'loaded' && e.quick && (mode.kit || mode.id === 'rooms')) this.say('Quick reload', 'ok', .45);
    if (e.name === 'ball' && e.kind !== 'set' && mode.diff.level < 4 && (e.shoulder || e.kind === 'corner' || e.swap)) this.say(e.shoulder ? 'Stay behind the pillar, switch shoulders' : e.kind === 'corner' ? 'Stay behind the pillar' : e.kind === 'near' ? 'Yellow: SMG' : 'Striped: pistol', 'info', 1.1);
    if (e.name === 'shot' && e.hit && !e.dud) { this.mark = e.head ? 1.4 : 1; this.big = 0; this.skull = !!e.head; } if (e.name === 'zap') { this.mark = 1.3; this.big = 0; this.skull = false; } if (e.name === 'blast' && e.hits) { this.mark = 1.4; this.big = 0; this.skull = false; } if (e.name === 'kill' && !e.theirs) { this.mark = 1.7; this.big = 1; } if (e.name === 'lost') this.say(e.why === 'spotted' ? 'Spotted: you left the cover' : 'Got away', 'bad', e.why ? .9 : .4);
    if (e.name === 'stung') { this.mark = 1.4; this.big = 0; this.skull = false; } if (e.name === 'kill' && mode.versus && !e.theirs) this.say(e.head ? 'Down, a head shot' : 'Down', 'ok', 1.2); if (e.name === 'matchEnd') this.say(e.won ? 'You win' : 'You lose', e.won ? 'ok' : 'bad', 2);
    if (e.name === 'pickup') this.say(gain({ n: 1, ...e }), 'ok', .8);
    if (e.name === 'chest') this.say(`${e.got.map(gain).join(', ') || 'Nothing fits'}${e.left ? '. The backpack is full' : ''}`, e.got.length ? 'ok' : 'bad', 2.2); if (e.name === 'packFull') this.say('The backpack is full', 'bad', 1); if (e.name === 'loadNo') this.say(e.why === 'none' ? 'No special load' : e.why === 'in' ? `${STUFF[e.item].name} is in already` : 'Reload puts these in', 'bad', .9);
    if (e.name === 'healNo') this.say(e.why === 'full' ? ITEMS[e.item].charge ? 'Shield is full' : 'Health is full' : `No ${ITEMS[e.item].name.toLowerCase()} left`, 'bad', .8); if (e.name === 'healStop') this.say('Stopped, nothing used', 'bad', .8); if (e.name === 'crack') this.say(e.own ? 'Your shield is gone' : 'Shield broken', e.own ? 'bad' : 'info', .6);
    if (e.name === 'hookNo') this.say(SLIP[e.why], 'bad', .8); if (e.name === 'open') this.say(e.area ? `${e.area}: clear` : 'Room clear', 'ok', e.area ? 1.3 : .9); if (e.name === 'gate') this.say('All clear. The far gate is open, somebody is coming in', 'info', 3);
    if (e.name === 'hurt') { this.pain = mode.id === 'rooms' ? Math.max(this.pain, Math.min(1, .4 + e.n / 30)) : 1; if (mode.id === 'rooms') { this.from = e.from; this.side = 1; this.set('#from', 'head', !!e.head); } } if (e.name === 'down') this.say(mode.versus ? 'They got you' : mode.id === 'rooms' ? mode.way !== undefined ? 'Knocked down. Back a little' : 'Knocked down. Same room again' : 'Knocked down, get up', 'bad', 1.5);
  }
  /* the chosen item by the health bar, the one in use, the wheel */
  heal(H, input, nade, hook) {
    this.set('#item', 'hidden', !H); this.set('#use', 'hidden', !H?.use); $('#wheel').toggleAttribute('hidden', !H?.open); const armed = !!H && H.n > FRAG; this.set('#nades', 'hidden', !armed); this.set('#hold', 'hidden', !nade); this.set('#snap', 'hidden', !H?.hook || !hook); if (!H) return;
    if (armed) { this.set('#nades kbd', 'text', this.key('grenade', input)); for (const [q, i] of [['frag', FRAG], ['smoke', SMOKE]]) { this.set(`#nades span.${q}`, 'text', ITEMS[i].name); this.set(`#nades b.${q}`, 'text', `${H.stock[i]}`); for (const t of ['span', 'b']) { this.set(`#nades ${t}.${q}`, 'none', !H.stock[i]); this.set(`#nades ${t}.${q}`, 'on', nade?.i === i); } } }
    this.snap(H.hook, hook, input); if (nade) { this.set('#hold kbd.throw', 'text', this.key('fire', input)); this.set('#hold kbd.stow', 'text', this.key('swap', input)); }
    this.set('#item kbd', 'text', this.key('heal', input)); this.set('#item span', 'text', ITEMS[H.last].name); this.set('#item b', 'text', `${H.stock[H.last]}`); this.set('#item', 'none', !H.stock[H.last]);
    if (H.use) { this.set('#use span', 'text', ITEMS[H.use.i].name); this.set('#use u', 'scale', H.part.toFixed(3)); }
    if (H.open && this.wheel?.n !== H.n) this.wheel = wheel($('#wheel'), H.n);
    if (H.open) this.wheel.parts.forEach((p, i) => { p.g.classList.toggle('on', H.pick === i); p.g.classList.toggle('none', !H.stock[i]); p.n.textContent = i === HOOK ? `${percent(H.hook)}%` : `× ${H.stock[i]}`; });
  }
  /* the big levels: what is in the backpack for this gun, the special load in it, what the hands could reach, and the pack itself */
  field(m, P, input) {
    const { pack, bag } = m, on = !!pack; this.set('#ammo i', 'hidden', !on); this.set('#hot', 'hidden', !on); this.set('#reach', 'hidden', !on || !m.target || !!bag || m.t < 0); this.set('#bag', 'hidden', !bag); if (!on) return;
    const hot = pack.hot[P.weapon], next = hot?.k ?? pack.next; this.set('#ammo i', 'text', P.nade || P.hook ? '' : ` / ${pack.left(P.weapon)}`); this.set('#ammo i', 'none', !pack.left(P.weapon)); this.set('#hot', 'on', !!hot); this.set('#hot', 'none', next === null); this.set('#hot kbd', 'text', this.key('rounds', input)); this.set('#hot span', 'text', next === null ? 'No special load' : STUFF[next].name); this.set('#hot b', 'text', hot ? `${hot.n}` : next === null ? '' : `× ${pack.count(next)}`);
    if (m.target) { this.set('#reach kbd', 'text', this.key('reload', input)); this.set('#reach span', 'text', `Hold: ${label(m.target).toLowerCase()}`); this.set('#reach u', 'scale', (m.part || 0).toFixed(3)); this.set('#reach', 'busy', m.part !== null); }
    if (!bag) { this.bagKey = null; return; } const { stacks } = pack, i = Math.min(bag.i, Math.max(0, stacks.length - 1)), key = JSON.stringify([stacks, i]); if (key === this.bagKey) return; this.bagKey = key; const cells = $('#bag ol'); while (cells.children.length < SLOTS) { const li = document.createElement('li'); li.append(document.createElement('span'), document.createElement('b')); cells.append(li); }
    [...cells.children].forEach((li, k) => { const q = stacks[k]; li.className = `${k === i && q ? 'on' : ''}${q ? q.k >= PIERCE ? ' special' : q.k > HOOK ? ' rounds' : '' : ' free'}`; li.children[0].textContent = q ? STUFF[q.k].short : ''; li.children[1].textContent = q ? `${q.n}` : ''; });
    const q = stacks[i]; this.set('#bag h2 b', 'text', `${stacks.length} of ${SLOTS}`); this.set('#bag p.what', 'text', q ? `${STUFF[q.k].name}. ${STUFF[q.k].text}${q.k >= PIERCE ? `, ${LASTS[P.weapon]} shots of the ${P.arms[P.weapon].name}` : ''}` : 'Nothing in it'); this.set('#bag p.keys', 'text', `${this.key('jump', input)} Use   ${this.key('reload', input)} Put down   ${this.key('pack', input)} Close`);
  }
  /* the hook in the hand: its charge, and what the buttons do now */
  snap(own, n, input) {
    this.holds = !!n && !n.line && own.ready && !own.aim().why; if (!n) return; this.set('#snap u', 'scale', own.charge.toFixed(3)); this.set('#snap', 'low', !own.ready); for (const [q, a] of [['fire', 'fire'], ['let', 'aim'], ['stow', 'swap']]) this.set(`#snap kbd.${q}`, 'text', this.key(a, input));
    this.set('#snap span.let', 'text', n.line ? 'Let go' : 'Aim'); for (const t of ['kbd', 'span']) this.set(`#snap ${t}.fire`, 'none', !this.holds);
  }
  key(action, input) { return pressName(input.profile?.actions, action, input.standard); }
  draw(eng, dt, input, wait) {
    const m = eng.mode, P = eng.player, free = m.id === 'free', left = m.clock ?? m.length - Math.max(0, m.t), count = m.t < 0 && !free ? Math.ceil(-m.t) : wait > 0 ? Math.ceil(wait) : 0;
    this.set('#clock b', 'text', free ? 'Warm-up' : `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`); this.set('#clock span', 'text', free ? 'Settings are in the pause menu' : m.score);
    this.set('#level', 'hidden', free || !!m.duo); this.set('#level b', 'text', dec(m.diff.level)); this.set('#level u', 'scale', (m.diff.level / MAX).toFixed(3)); drawReticle(this.dot, eng.s, { radius: P.hook ? 0 : conePixels(spreadOf(P), eng.s, P.ads, innerHeight), on: P.hook ? this.holds : eng.on && m.id !== 'precise' && (m.id !== 'rooms' || eng.s.marks), recoil: recoilOf(P), height: innerHeight, grow: P.arms[P.weapon].jolt ? 0 : P.kick * .55, load: loadOf(P) }); this.set('#reticle', 'opacity', m.heal?.open ? 0 : P.healing ? .25 : P.nade || P.bare && !P.hook ? .45 : 1);
    this.mark = Math.max(0, this.mark - dt * 6); this.set('#mark', 'opacity', Math.min(1, this.mark * 1.5).toFixed(2)); this.set('#mark', 'grow', (.8 + .35 * Math.min(1, this.mark) + .25 * this.big).toFixed(2)); this.set('#mark', 'kill', !!this.big); this.set('#mark', 'head', !!this.skull);
    const c = m.t >= 0 ? m.command : null; this.set('#call', 'hidden', !c || c.left === null); if (c && c.left !== null) { this.note = 0; this.set('#call b', 'text', CALL_NAME[c.action]); this.set('#call kbd', 'hidden', m.diff.level >= 3); this.set('#call kbd', 'text', this.key(c.action, input)); this.set('#call u', 'scale', Math.max(0, c.left).toFixed(3)); }
    this.note -= dt; if (this.note <= 0) $('#note').className = '';
    const goal = count ? free || wait > 0 ? '' : m.intro || (eng.level?.plan ? `${eng.level.plan.goal}; the arrow points to the nearest one that is not clear. Same health and shield for everyone, nothing comes back by itself` : GOAL[m.id]) : ''; const key = `${count}|${goal}`; if (this.seen.get('hint') !== key) { this.seen.set('hint', key); const b = document.createElement('b'); b.textContent = count; $('#hint').replaceChildren(...(count ? [b, goal] : [])); }
    this.field(m, P, input); this.heal(m.heal, input, P.nade, P.hook); this.set('#health', 'hidden', !m.armed); this.set('#health u', 'scale', (Math.max(0, P.down > 0 ? 0 : P.hp) / 100).toFixed(2)); this.set('#health', 'low', P.hp < 35); this.set('#health b', 'text', P.down > 0 ? 0 : Math.ceil(P.hp));
    const H = m.heal, held = P.down > 0 ? 0 : P.shield; this.set('#shield', 'hidden', !H); if (H) { this.set('#shield u', 'scale', (held / SHIELD).toFixed(3)); this.set('#shield s', 'scale', Math.min(1, (held + H.charge) / SHIELD).toFixed(3)); this.set('#shield b', 'text', Math.ceil(held)); this.set('#shield', 'none', !held && !H.charge); }
    this.set('#ammo b', 'text', P.nade ? `${m.heal.stock[P.nade.i]}` : P.hook ? `${percent(m.heal.hook)}%` : P.bare ? 'Put away' : P.reload > 0 ? 'Reloading' : `${P.ammo[P.weapon]}`); this.set('#ammo', 'low', !P.nade && !P.bare && !P.reload && P.ammo[P.weapon] <= P.arms[P.weapon].mag * .34); this.set('#ammo span', 'text', P.nade ? ITEMS[P.nade.i].name : P.hook ? ITEMS[HOOK].name : P.arms[P.weapon].name); this.pain = Math.max(0, this.pain - dt * 2.5); this.set('#pain', 'opacity', (this.pain * (m.id === 'rooms' ? .35 : .7)).toFixed(2));
    /* the way: an arrow, the name of the area, how far it is and whether it is on another floor */
    const w = m.way && (m.way.to ? Number.isFinite(m.way.far) : !count) ? m.way : null; this.set('#way', 'hidden', !w); if (w) { this.set('#way b', 'text', w.name); this.set('#way span', 'text', w.to ? `${Math.max(1, Math.round(w.far))} m${w.rise > 0 ? ', up' : w.rise < 0 ? ', down' : ''}` : 'clear it'); this.set('#way svg', 'hide', !w.to); if (w.to) this.set('#way svg', 'turn', Math.round((Math.atan2(w.x - P.p.x, P.p.z - w.z) - P.yaw) * 180 / Math.PI)); }
    /* where the bullet came from: an arc around the reticle */
    this.side = Math.max(0, this.side - dt * 1.1); this.set('#from', 'opacity', Math.min(1, this.side * 2).toFixed(2)); if (this.side > 0) this.set('#from', 'turn', Math.round((Math.atan2(this.from.x - P.p.x, P.p.z - this.from.z) - P.yaw) * 180 / Math.PI));
  }
}
const gain = ({ item, n }) => `${STUFF[item].name} +${n}`;
const percent = hook => Math.floor((hook?.charge ?? 1) * 100 + .001);
/* parts of a ring, one for each of the first `n` ITEMS, where heal.js puts them */
function wheel(el, n) {
  const NS = 'http://www.w3.org/2000/svg', make = (t, a, text) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (text) e.textContent = text; return e; }, at = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  const parts = sectors(n).map((q, i) => { const item = ITEMS[i], [, from, to] = q.map(v => v * Math.PI / 180), mid = (from + to) / 2, a = from + .03, b = to - .03, r = 132, x = Math.sin(mid) * r, y = -Math.cos(mid) * r, g = make('g', {}), n = make('text', { x, y: y + 22 }); if (item.nade) g.setAttribute('class', 'nade'); g.append(make('path', { d: `M${at(a, 62)}L${at(a, 194)}A194 194 0 0 1 ${at(b, 194)}L${at(b, 62)}A62 62 0 0 0 ${at(a, 62)}Z` }), make('text', { x, y: y - 24 }, item.short || item.name), make('text', { x, y: y - 3, class: 'small' }, item.note || `+${item.charge || item.hp} in ${item.time + (item.over || 0)} s`), n); return { g, n }; });
  el.replaceChildren(...parts.map(p => p.g), make('circle', { r: 50 }), make('text', { y: -2, class: 'small' }, 'Point,'), make('text', { y: 16, class: 'small' }, 'let go')); return { n: parts.length, parts };
}
