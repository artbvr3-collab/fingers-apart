/* What is kept between visits, in this browser only. */
import { cleanSettings, upgrade, recast } from './core/settings.js';
import { defaults, moved } from './core/bindings.js';
const KEY = 'gamepad-trainer-v1', KEEP = 200;
let data; try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }
/* version 3: settings in the units of ARC Raiders; 4: its usual buttons, shoulder on R3 and flashlight on D-pad right; 5: two characters */
if (!(data.v >= 5)) data.settings = recast(data.settings);
const old = !(data.v >= 3), layouts = data.pads || {}; if (!(data.v >= 4)) for (const p of Object.values(layouts)) if (p?.actions) p.actions = moved(p.actions, data.v);
/* the difficulty of the buildings is a setting since 2026-12-24; an older save starts with the one its last run ended on */
export const store = {
  settings: cleanSettings({ level: Math.round(data.levels?.rooms * 2) / 2, ...(old ? upgrade(data.settings) : data.settings) }), pads: layouts, levels: data.levels || {}, runs: Array.isArray(data.runs) ? data.runs.filter(r => r?.tax?.base && r.tax.acts) : [], checked: !!data.checked,
  save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 5, settings: this.settings, pads: this.pads, levels: this.levels, runs: this.runs, checked: this.checked })); } catch { /* private window: the game works, nothing is kept */ } },
  /* an action added after the player had made a layout gets its usual button only if that button is still free */
  profile(id) {
    const p = this.pads[id], d = defaults(); if (!p?.actions || !p.sticks) return d; const taken = Object.values(p.actions).filter(Boolean).map(b => b.k + b.i);
    for (const [a, b] of Object.entries(d.actions)) if (!(a in p.actions) && taken.includes(b.k + b.i)) d.actions[a] = null;
    return { sticks: { ...d.sticks, ...p.sticks }, actions: { ...d.actions, ...p.actions }, own: true };
  },
  setProfile(id, { sticks, actions }) { this.pads[id] = { sticks, actions }; this.save(); },
  resetProfile(id) { delete this.pads[id]; this.save(); },
  addRun(run) { this.runs = [...this.runs, run].slice(-KEEP); this.save(); },
  last(mode, n = 10, like = () => true) { return this.runs.filter(r => r.mode === mode && like(r)).slice(-n); },
};
