/* What is kept between visits, in this browser only. */
import { cleanSettings, upgrade } from './core/settings.js';
import { defaults } from './core/bindings.js';
const KEY = 'gamepad-trainer-v1', KEEP = 200;
let data; try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }
export const store = {
  settings: cleanSettings(data.v ? data.settings : upgrade(data.settings)), pads: data.pads || {}, levels: data.levels || {}, runs: Array.isArray(data.runs) ? data.runs.filter(r => r?.tax?.base && r.tax.acts) : [], checked: !!data.checked,
  save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, settings: this.settings, pads: this.pads, levels: this.levels, runs: this.runs, checked: this.checked })); } catch { /* private window: the game works, nothing is kept */ } },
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
