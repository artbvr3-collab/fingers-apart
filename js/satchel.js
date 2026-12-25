/* The inventory on the screen. Everything that is carried is a pale enamel plate, like the signs over the doors of the maps, an empty place is a dark
   recess, and the one yellow plate is where the cursor is. What lies there and what a press does is told by modes/bag.js; this only shows it. */
import { CELLS } from './modes/bag.js';
import { STUFF, SLOTS, ARMS, VEST, PIERCE, LASTS, FEEDS } from './core/pack.js';
import { HOOK, EVEN } from './core/heal.js';
import { GUNS } from './core/combat.js';
import { bindingName } from './core/bindings.js';
import { picture } from './pictures.js';

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }, WIDE = [660, 192];
const shot = k => k >= ARMS && k < VEST ? picture(k, ...WIDE) : picture(k);
/* where a quick slot lies on the wheel: a small dial with its part filled */
const dial = i => { const a = (EVEN[i] - 30) * Math.PI / 180, b = a + Math.PI / 3, at = (r, q) => `${(Math.sin(q) * r).toFixed(1)} ${(-Math.cos(q) * r).toFixed(1)}`, t = document.createElement('template'); t.innerHTML = `<svg class="dial" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="7.5"/><path d="M${at(3, a)}L${at(10, a)}A10 10 0 0 1 ${at(10, b)}L${at(3, b)}A3 3 0 0 0 ${at(3, a)}Z"/></svg>`; return t.content.firstChild; };

export class Satchel {
  constructor(root) {
    this.root = root; this.was = ''; const part = (cls, title, name) => { const h = el('h2', '', title), box = el('section', cls, h, el('ol')); box.count = el('b'); if (name) h.append(box.count); return box; };
    this.parts = { gun: part('guns', 'Weapons'), vest: part('vest', 'Shield'), pack: part('pack', 'Backpack', true), quick: part('quick', 'Quick use') }; this.name = el('h3'); this.text = el('p'); this.other = el('p', 'other'); this.keys = el('div', 'keys');
    this.cells = CELLS.map(c => { const li = el('li'), img = el('img'); img.alt = ''; li.append(img, el('span'), el('b'), el('em')); if (c.part === 'quick') li.append(dial(c.i)); this.parts[c.part].lastChild.append(li); return li; });
    root.replaceChildren(el('div', 'board', ...Object.values(this.parts), el('footer', '', el('div', 'about', this.name, this.text, this.other), this.keys)));
  }
  /* pictures are made one at a time while nobody can move yet */
  warm() { this.next ??= 0; if (this.next < STUFF.length) shot(this.next++); }
  draw(bag, P, heal, input) {
    const { pack, choosing } = bag, { acts, place } = bag, things = CELLS.map(c => bag.thing(c)), key = JSON.stringify([things, bag.cell, choosing, acts, P.weapon, P.ammo, pack.own, pack.hot, Math.ceil(P.shield), Math.floor((heal.hook?.charge ?? 1) * 100), input.standard]); if (key === this.was) return; this.was = key;
    things.forEach((q, i) => {
      const c = CELLS[i], li = this.cells[i], [img, name, n, note] = li.children, s = q && STUFF[q.k], own = c.part === 'gun', gun = s?.gun; li.className = `${q ? q.k >= PIERCE && q.k < ARMS ? 'special ' : '' : 'free '}${q && !q.n ? 'none ' : ''}${i === bag.cell ? 'on ' : ''}${own && gun === P.weapon ? 'held ' : ''}${choosing !== null && c.part !== 'quick' ? 'dim' : ''}`;
      if (q) { const src = shot(q.k); if (img.src !== src) img.src = src; } img.hidden = !q; name.textContent = q ? own || c.part === 'vest' ? s.name : s.short : '';
      n.textContent = !q ? '' : own ? `${P.ammo[gun]} / ${pack.left(gun)}` : c.part === 'vest' ? `${Math.ceil(P.shield)} / ${P.plate}` : gun !== undefined || s.vest !== undefined ? '' : q.k === HOOK ? (heal.hook?.charge ?? 1) < 1 ? `${Math.floor(heal.hook.charge * 100)}%` : '' : `${q.n}`;
      const hot = own && pack.hot[gun]; note.textContent = own ? hot ? `${STUFF[hot.k].short} ${hot.n}` : gun === P.weapon ? 'In hand' : '' : ''; note.className = hot ? 'hot' : '';
    });
    this.parts.pack.count.textContent = `${pack.used} of ${SLOTS}`; const q = choosing !== null ? { k: choosing } : bag.thing(place), s = q && STUFF[q.k], spare = place.part === 'pack' && s?.gun !== undefined;
    this.name.textContent = choosing !== null ? `Where does the ${s.name.toLowerCase()} go?` : s ? s.name : place.part === 'quick' ? 'Empty quick slot' : 'Empty slot';
    this.text.textContent = choosing !== null ? 'What lies there now moves to the backpack' : !s ? place.part === 'quick' ? 'Healing, grenades and tools from the backpack go here' : 'Room for one more kind of thing' : `${s.text}${q.k >= PIERCE && q.k < ARMS ? `. The next ${LASTS[P.weapon]} shots of the ${GUNS[P.weapon].name}` : ''}${s.gun !== undefined ? `. ${STUFF[FEEDS[s.gun]].name}` : ''}`;
    this.other.textContent = spare ? `${GUNS[P.weapon].name}, in your hand: ${STUFF[ARMS + P.weapon].text}` : place.part === 'pack' && s?.vest !== undefined ? `You wear the ${STUFF[VEST + pack.worn].name.toLowerCase()}: ${STUFF[VEST + pack.worn].text.toLowerCase()}` : '';
    const st = input.standard, press = (what, i, action) => bindingName(st ? { k: 'b', i } : input.profile?.actions[action], st), rows = [['ok', 0, 'jump'], ['move', 3, 'swap'], ['drop', 2, 'reload'], ['back', 1, 'slide']].filter(([a]) => acts[a]);
    this.keys.replaceChildren(...rows.map(([a, i, action]) => el('span', '', el('kbd', '', press(a, i, action)), acts[a])));
  }
}
