/* Numbers and signs over the arena. Touches the page only when something has changed. */
import { CALL_NAME, pressName } from './core/bindings.js';
import { ITEMS, FRAG, SMOKE, HOOK, sectors } from './core/heal.js';
import { spreadOf, loadOf } from './core/player.js';
import { recoilOf } from './core/recoil.js';
import { makeReticle, drawReticle, conePixels } from './reticle.js';
import { MAX } from './core/difficulty.js';
import { STUFF, FEEDS } from './core/pack.js';
import { Satchel } from './satchel.js';
import { DeskPanel } from './desk-panel.js';
import { picture } from './pictures.js';
import { label } from './modes/field.js';
import { dec } from './ui.js';
const SLIP = { far: 'Too far for the hook', near: 'Too close for the hook', slips: 'The hook slips off here', empty: 'The hook is still charging' };
const $ = q => document.querySelector(q);
const VERDICT = { ok: 'Good', aim: 'Lost the target', wrong: 'Wrong button', late: 'Too late' }, WARN = { low: 'Low yellow wave: jump', high: 'High blue wave: crouch, slide or roll', bomb: 'Shell: get out of the circle' };
const GOAL = { track: 'Track the buoy and keep moving. A command counts only if your aim stays on the buoy', duel: 'Keep moving: stand still and you get hit. Stay on the buoy and shoot', hold: 'Keep your aim on the buoy and don’t stop moving', precise: 'One ball, one shot. Misses count', balls: 'Striped balls: pistol. Yellow balls: SMG. Reload before you run dry, it’s quicker', turn: 'Clear one side, turn around, clear the other. The arrow says what waits there: striped takes the pistol, yellow the SMG. Swap and reload while you turn', circuit: 'Run from circle to circle, each one sends up balls. Pop them on the move: they go much faster while you stand. Striped: pistol, yellow: SMG', range: 'The big yellow ball circles you: hold the SMG on it. Then small striped ones far across the pool: pistol', rooms: 'Eight rooms, some of them empty. Everyone has the same health and shield, and heads count for more. Nothing comes back by itself: heal, recharge', dodge: 'The buoy can’t be sunk. Dodge, and keep your aim on it' };

/* what a level lets somebody steer: `desk` of what takes the pad (modes/desk.js) is the name of its panel, a class made with an element, with draw(it, input) */
const PANELS = { crane: DeskPanel };
export class Hud {
  constructor() { this.el = $('#hud'); this.seen = new Map(); this.note = 0; this.pain = 0; this.side = 0; this.from = null; this.mark = 0; this.big = 0; this.dot = makeReticle($('#reticle')); this.wheel = null; this.satchel = new Satchel($('#bag')); this.panel = null; this.sheet = null; }
  set(q, prop, v) { const k = q + prop; if (this.seen.get(k) === v) return; this.seen.set(k, v); const e = $(q); if (prop === 'text') e.textContent = v; else if (prop === 'scale') e.style.transform = `scaleX(${v})`; else if (prop === 'grow') e.style.transform = `scale(${v})`; else if (prop === 'turn') e.style.transform = `rotate(${v}deg)`; else if (prop === 'hidden') e.hidden = v; else if (prop === 'opacity') e.style.opacity = v; else e.classList.toggle(prop, v); }
  /* a long one, like a hint: in several lines, lower down, not over what one aims at. It comes back when a short one has covered it */
  say(text, kind, time = .8, low) {
    const n = $('#note'), long = text.length > 60, hint = long && low === undefined, q = this.said; if (hint) this.under = null; else if (q?.hint && this.note > time + .5) this.under = { ...q, left: this.note - time };
    this.said = { text, kind, hint }; n.textContent = text; n.className = low ?? long ? `${kind} long` : kind; this.note = time;
  }
  event(e, mode) {
    const own = mode.notice?.(e); if (own) this.say(...own);   // what only this level has to say
    if (e.name === 'verdict') this.say(VERDICT[e.kind], e.kind === 'ok' ? 'ok' : 'bad', e.kind === 'ok' ? .55 : .9);
    if (e.name === 'warn' && WARN[e.kind] && mode.diff.level < 4) this.say(WARN[e.kind], 'info', 1.6);
    if (e.name === 'shot' && e.dud) this.say(e.plate ? 'Armour: no damage' : e.weapon ? 'Yellow needs the SMG' : 'Striped needs the pistol', 'bad', .7);   // plate: a machine or a shield that this shot does nothing to (level-war.js)
    if (e.name === 'empty') { const none = mode.pack && !mode.pack.left(mode.eng.player.weapon); this.say(none ? `No ${STUFF[FEEDS[mode.eng.player.weapon]].name.toLowerCase()} left` : 'Empty: reload', 'bad', .8); } if (e.name === 'loaded' && e.quick && (mode.kit || mode.id === 'rooms')) this.say('Quick reload', 'ok', .45);
    if (e.name === 'ball' && e.kind !== 'set' && mode.diff.level < 4 && (e.shoulder || e.kind === 'corner' || e.swap)) this.say(e.shoulder ? 'Stay behind the pillar, switch shoulders' : e.kind === 'corner' ? 'Stay behind the pillar' : e.kind === 'near' ? 'Yellow: SMG' : 'Striped: pistol', 'info', 1.1);
    if ((e.name === 'shot' || e.name === 'arrive') && e.hit && !e.dud) { this.mark = e.head ? 1.4 : 1; this.big = 0; this.skull = !!e.head; } if (e.name === 'zap') { this.mark = 1.3; this.big = 0; this.skull = false; } if (e.name === 'blast' && e.hits) { this.mark = 1.4; this.big = 0; this.skull = false; } if (e.name === 'kill' && !e.theirs) { this.mark = 1.7; this.big = 1; } if (e.name === 'lost') this.say(e.why === 'spotted' ? 'Spotted: you left the cover' : 'Got away', 'bad', e.why ? .9 : .4);
    if (e.name === 'stung') { this.mark = 1.4; this.big = 0; this.skull = false; } if (e.name === 'kill' && mode.versus && !e.theirs) this.say(e.head ? 'Down, a head shot' : 'Down', 'ok', 1.2); if (e.name === 'matchEnd') this.say(e.won ? 'You win' : 'You lose', e.won ? 'ok' : 'bad', 2);
    if (e.name === 'bout') this.say(e.text, e.tone, e.time);
    if (e.name === 'pickup') this.say(gain({ n: 1, ...e }), 'ok', .8);
    if (e.name === 'chest') this.say(`${e.got.map(gain).join(', ') || 'Nothing fits'}${e.left ? '. The backpack is full' : ''}`, e.got.length ? 'ok' : 'bad', 2.2); if (e.name === 'packFull') this.say('The backpack is full', 'bad', 1); if (e.name === 'loadNo') this.say(e.why === 'none' ? 'No special load' : e.why === 'in' ? `${STUFF[e.item].name} is in already` : 'Reload puts these in', 'bad', .9);
    if (e.name === 'bolt') this.say('Open for good', 'ok', 1.4); if (e.name === 'locked') this.say(e.why, 'bad', 1.2); if (e.name === 'risen') this.say('Up again', 'ok', 1.4); if (e.name === 'hint') this.say(e.text || (e.wait ? 'Wait for your friend: you leave together' : e.friend ? 'Your friend asks for a hint. Ask too, in the pause, and you both get it' : 'Asked. It comes when your friend asks too'), 'info', e.text ? Math.max(5, 2 + e.text.length / 16) : 3.5); if (e.name === 'works') this.say(e.text, 'info', 4, true); if (e.name === 'spotted') this.say('Spotted. They know where you are', 'bad', 2);
    if (e.name === 'healNo') this.say(e.why === 'full' ? ITEMS[e.item].charge ? 'Shield is full' : 'Health is full' : `No ${ITEMS[e.item].name.toLowerCase()} left`, 'bad', .8); if (e.name === 'healStop') this.say('Stopped, nothing used', 'bad', .8); if (e.name === 'crack') this.say(e.own ? 'Your shield is gone' : 'Shield broken', e.own ? 'bad' : 'info', .6);
    if (e.name === 'hookNo') this.say(SLIP[e.why], 'bad', .8); if (e.name === 'open') this.say(e.area ? `${e.area}: clear` : 'Room clear', 'ok', e.area ? 1.3 : .9); if (e.name === 'gate') this.say('All clear. The far gate is open, somebody is coming in', 'info', 3);
    if (e.name === 'hurt') { this.pain = mode.id === 'rooms' ? Math.max(this.pain, Math.min(1, .4 + e.n / 30)) : 1; if (mode.id === 'rooms') { this.from = e.from; this.side = 1; this.set('#from', 'head', !!e.head); } } if (e.name === 'down' && mode.through) this.say(mode.helper ? 'Your friend can help you up' : 'Knocked down', 'bad', 3); else if (e.name === 'down') this.say(mode.versus ? 'They got you' : mode.id === 'rooms' ? mode.way !== undefined ? 'Knocked down. Back a little' : 'Knocked down. Same room again' : 'Knocked down, get up', 'bad', 1.5);
  }
  /* the chosen item by the health bar, the one in use, the wheel */
  heal(H, input, nade, hook) {
    this.set('#item', 'hidden', !H); this.set('#use', 'hidden', !H?.use); $('#wheel').toggleAttribute('hidden', !H?.open); const armed = !!H && H.n > FRAG; this.set('#nades', 'hidden', !armed); this.set('#hold', 'hidden', !nade); this.set('#snap', 'hidden', !H?.hook || !hook); if (!H) return;
    if (armed) { this.set('#nades kbd', 'text', this.key('grenade', input)); for (const [q, i] of [['frag', FRAG], ['smoke', SMOKE]]) { this.set(`#nades span.${q}`, 'text', ITEMS[i].name); this.set(`#nades b.${q}`, 'text', `${H.ready(i)}`); for (const t of ['span', 'b']) { this.set(`#nades ${t}.${q}`, 'none', !H.ready(i)); this.set(`#nades ${t}.${q}`, 'on', nade?.i === i); } } }
    this.snap(H.hook, hook, input); if (nade) { this.set('#hold kbd.throw', 'text', this.key('fire', input)); this.set('#hold kbd.stow', 'text', this.key('swap', input)); }
    this.set('#item kbd', 'text', this.key('heal', input)); this.set('#item span', 'text', ITEMS[H.last].name); this.set('#item b', 'text', `${H.ready(H.last)}`); this.set('#item', 'none', !H.ready(H.last));
    if (H.use) { this.set('#use span', 'text', ITEMS[H.use.i].name); this.set('#use u', 'scale', H.part.toFixed(3)); }
    const all = H.parts, key = `${!!H.pack}|${all}`; if (H.open && this.wheel?.key !== key) this.wheel = { key, parts: wheel($('#wheel'), all, H.at, !!H.pack) };
    if (H.open) this.wheel.parts.forEach((p, k) => { const i = all[k]; p.g.classList.toggle('on', H.pick === k); p.g.classList.toggle('none', i === null || !H.stock[i]); if (i === null) return; p.n.textContent = i === HOOK ? `${percent(H.hook)}%` : `× ${H.stock[i]}`; });
  }
  /* the big levels: what is in the backpack for this gun, the special load in it, what the hands could reach, and the pack itself */
  field(m, P, input) {
    const { pack, bag } = m, on = !!pack, sheet = m.sheet ?? null; if (sheet !== this.sheet) { this.sheet = sheet; const el = $('#paper'); el.hidden = sheet === null; if (sheet !== null) { const { title, text, by } = m.papers[sheet], put = (tag, t) => { const q = document.createElement(tag); q.textContent = t; return q; }; el.replaceChildren(put('h3', title), ...text.map(t => put('p', t)), put('footer', by)); } } this.set('#ammo i', 'hidden', !on); this.set('#hot', 'hidden', !on); this.set('#reach', 'hidden', !m.target || !!bag || m.heal.open || m.t < 0); this.set('#bag', 'hidden', !bag || !!bag.desk); this.set('#desk', 'hidden', !bag?.desk); this.set('#hud', 'packed', !!bag); this.set('#hud', 'steering', !!bag?.desk);
    if (m.target) { this.set('#reach kbd', 'text', this.key('reload', input)); this.set('#reach span', 'text', `Hold: ${label(m.target).replace(/^./, c => c.toLowerCase())}`); this.set('#reach u', 'scale', (m.part || 0).toFixed(3)); this.set('#reach', 'busy', m.part !== null); }
    if (!on) return;
    const hot = pack.hot[P.weapon], next = hot?.k ?? pack.next; this.set('#ammo i', 'text', P.nade || P.hook ? '' : ` / ${pack.left(P.weapon)}`); this.set('#ammo i', 'none', !pack.left(P.weapon)); this.set('#hot', 'on', !!hot); this.set('#hot', 'none', next === null); this.set('#hot kbd', 'text', this.key('rounds', input)); this.set('#hot span', 'text', next === null ? 'No special load' : STUFF[next].name); this.set('#hot b', 'text', hot ? `${hot.n}` : next === null ? '' : `× ${pack.count(next)}`);
    if (bag?.desk) this.desk(bag.desk).draw(bag, input); else if (bag) this.satchel.draw(bag, P, m.heal, input); else { this.satchel.was = ''; if (m.t < 0) this.satchel.warm(); }
  }
  /* the panel of a thing somebody steers, by its name; there is room for one at a time */
  desk(name) { if (this.panel?.name !== name) this.panel = { name, is: new PANELS[name]($('#desk')) }; return this.panel.is; }
  /* the hook in the hand: its charge, and what the buttons do now */
  snap(own, n, input) {
    this.holds = !!n && !n.line && own.ready && !own.aim().why; if (!n) return; this.set('#snap u', 'scale', own.charge.toFixed(3)); this.set('#snap', 'low', !own.ready); for (const [q, a] of [['fire', 'fire'], ['let', 'aim'], ['stow', 'swap']]) this.set(`#snap kbd.${q}`, 'text', this.key(a, input));
    this.set('#snap span.let', 'text', n.line ? 'Let go' : 'Aim'); for (const t of ['kbd', 'span']) this.set(`#snap ${t}.fire`, 'none', !this.holds);
  }
  key(action, input) { return pressName(input.profile?.actions, action, input.standard); }
  draw(eng, dt, input, wait) {
    const m = eng.mode, P = eng.player, free = m.id === 'free', left = m.clock ?? m.length - Math.max(0, m.t), count = m.t < 0 && !free ? Math.ceil(-m.t) : wait > 0 ? Math.ceil(wait) : 0;
    this.set('#clock b', 'text', free ? 'Warm-up' : `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`); this.set('#clock span', 'text', free ? 'Settings are in the pause menu' : m.score);
    this.set('#level', 'hidden', free || !!m.duo); this.set('#level b', 'text', dec(m.diff.level)); this.set('#level u', 'scale', (m.diff.level / MAX).toFixed(3)); { const cone = P.hook ? 0 : spreadOf(P); this.cone = this.cone && cone ? this.cone + (cone - this.cone) * (1 - Math.exp(-dt * SETTLE)) : cone; } drawReticle(this.dot, eng.s, { radius: conePixels(this.cone, eng.s, P.ads, innerHeight), on: P.hook ? this.holds : eng.on && m.id !== 'precise' && (m.id !== 'rooms' || eng.s.marks), recoil: recoilOf(P), height: innerHeight, grow: P.arms[P.weapon].jolt || P.arms[P.weapon].hip && eng.s.ringSpread ? 0 : P.kick * .55, load: loadOf(P) }); this.set('#reticle', 'opacity', m.heal?.open ? 0 : P.healing ? .25 : P.nade || P.bare && !P.hook ? .45 : 1);
    this.mark = Math.max(0, this.mark - dt * 6); this.set('#mark', 'opacity', Math.min(1, this.mark * 1.5).toFixed(2)); this.set('#mark', 'grow', (.8 + .35 * Math.min(1, this.mark) + .25 * this.big).toFixed(2)); this.set('#mark', 'kill', !!this.big); this.set('#mark', 'head', !!this.skull);
    const c = m.t >= 0 ? m.command : null; this.set('#call', 'hidden', !c || c.left === null); if (c && c.left !== null) { this.note = 0; this.set('#call b', 'text', CALL_NAME[c.action]); this.set('#call kbd', 'hidden', m.diff.level >= 3); this.set('#call kbd', 'text', this.key(c.action, input)); this.set('#call u', 'scale', Math.max(0, c.left).toFixed(3)); }
    this.note -= dt; if (this.note <= 0) { const u = this.under; this.under = null; this.said = null; if (u) this.say(u.text, u.kind, u.left); else $('#note').className = ''; }
    const goal = count ? free || wait > 0 ? '' : m.intro || (eng.level?.plan ? `${eng.level.plan.goal}; the arrow points to the nearest one that is not clear. Same health and shield for everyone, nothing comes back by itself` : GOAL[m.id]) : ''; const key = `${count}|${goal}`; if (this.seen.get('hint') !== key) { this.seen.set('hint', key); const b = document.createElement('b'); b.textContent = count; $('#hint').replaceChildren(...(count ? [b, goal] : [])); }
    this.field(m, P, input); this.heal(m.heal, input, P.nade, P.hook); this.set('#health', 'hidden', !m.armed); this.set('#health u', 'scale', (Math.max(0, P.down > 0 ? 0 : P.hp) / 100).toFixed(2)); this.set('#health', 'low', P.hp < 35); this.set('#health b', 'text', P.down > 0 ? 0 : Math.ceil(P.hp));
    const H = m.heal, held = P.down > 0 ? 0 : P.shield; this.set('#shield', 'hidden', !H); if (H) { this.set('#shield u', 'scale', (held / P.plate).toFixed(3)); this.set('#shield s', 'scale', Math.min(1, (held + H.charge) / P.plate).toFixed(3)); this.set('#shield b', 'text', Math.ceil(held)); this.set('#shield', 'none', !held && !H.charge); }
    this.set('#ammo b', 'text', P.nade ? `${m.heal.stock[P.nade.i]}` : P.hook ? `${percent(m.heal.hook)}%` : P.bare ? 'Put away' : P.reload > 0 ? 'Reloading' : `${P.ammo[P.weapon]}`); this.set('#ammo', 'low', !P.nade && !P.bare && !P.reload && P.ammo[P.weapon] <= P.arms[P.weapon].mag * .34); this.set('#ammo span', 'text', P.nade ? ITEMS[P.nade.i].name : P.hook ? ITEMS[HOOK].name : P.arms[P.weapon].name); this.pain = Math.max(0, this.pain - dt * 2.5); this.set('#pain', 'opacity', (this.pain * (m.id === 'rooms' ? .35 : .7)).toFixed(2));
    /* the way: an arrow, the name of the area, how far it is and whether it is on another floor */
    const w = m.way && (m.way.to ? Number.isFinite(m.way.far) : !count) ? m.way : null; this.set('#way', 'hidden', !w); if (w) { const off = w.to ? Math.atan2(w.x - P.p.x, P.p.z - w.z) - P.yaw : 0, side = w.led ? Math.cos(off) < -.5 ? ', behind you' : Math.cos(off) < .5 ? Math.sin(off) > 0 ? ', to the right' : ', to the left' : '' : ''; this.set('#way', 'led', !!w.led); this.set('#way b', 'text', w.name); this.set('#way span', 'text', w.to ? `${Math.max(1, Math.round(w.far))} m${w.rise > 0 ? ', up' : w.rise < 0 ? ', down' : ''}${side}` : 'clear it'); this.set('#way svg', 'hide', !w.to); if (w.to) this.set('#way svg', 'turn', Math.round((Math.atan2(w.x - P.p.x, P.p.z - w.z) - P.yaw) * 180 / Math.PI)); }
    /* where the bullet came from: an arc around the reticle */
    this.side = Math.max(0, this.side - dt * 1.1); this.set('#from', 'opacity', Math.min(1, this.side * 2).toFixed(2)); if (this.side > 0) this.set('#from', 'turn', Math.round((Math.atan2(this.from.x - P.p.x, P.p.z - this.from.z) - P.yaw) * 180 / Math.PI));
  }
}
const SETTLE = 28;   // how fast the circle follows a jump of the cone: two thirds of the way in 1/28 s
const gain = ({ item, n }) => `${STUFF[item].name} +${n}`;
const percent = hook => Math.floor((hook?.charge ?? 1) * 100 + .001);
/* parts of a ring, one for each of `all`, numbers of ITEMS or null, in the directions `at`; with their pictures or in words alone */
function wheel(el, all, dirs, drawn) {
  const NS = 'http://www.w3.org/2000/svg', make = (t, a, text) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (text) e.textContent = text; return e; }, at = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  const parts = sectors(all.length, dirs).map((q, k) => { const i = all[k], item = ITEMS[i] || { name: 'Empty', note: '' }, [, from, to] = q.map(v => v * Math.PI / 180), mid = (from + to) / 2, a = from + .03, b = to - .03, r = 132, x = Math.sin(mid) * r, y = -Math.cos(mid) * r, g = make('g', {}), n = make('text', { x, y: y + (drawn ? 46 : 22) }); if (item.nade) g.setAttribute('class', 'nade'); g.append(make('path', { d: `M${at(a, 62)}L${at(a, 194)}A194 194 0 0 1 ${at(b, 194)}L${at(b, 62)}A62 62 0 0 0 ${at(a, 62)}Z` }), ...(drawn ? i === null ? [] : [make('image', { x: x - 38, y: y - 44, width: 76, height: 55, href: picture(i) })] : []), make('text', { x, y: y + (drawn ? i === null ? 6 : 26 : -24) }, drawn && i !== null ? STUFF[i].short : item.short || item.name), ...(drawn ? [] : [make('text', { x, y: y - 3, class: 'small' }, item.note || `+${item.charge || item.hp} in ${item.time + (item.over || 0)} s`)]), n); return { g, n }; });
  el.replaceChildren(...parts.map(p => p.g), make('circle', { r: 50 }), make('text', { y: -2, class: 'small' }, 'Point,'), make('text', { y: 16, class: 'small' }, 'let go')); return parts;
}
