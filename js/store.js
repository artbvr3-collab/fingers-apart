/* What is kept between visits, in this browser only. */
import { cleanSettings } from './core/settings.js';
import { defaults } from './core/bindings.js';
const KEY = 'gamepad-trainer-v1', KEEP = 60;
let data; try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }
export const store = {
  settings: cleanSettings(data.settings), pads: data.pads || {}, levels: data.levels || {}, runs: Array.isArray(data.runs) ? data.runs.filter(r => r?.tax?.base && r.tax.acts) : [], checked: !!data.checked,
  save() { try { localStorage.setItem(KEY, JSON.stringify({ settings: this.settings, pads: this.pads, levels: this.levels, runs: this.runs, checked: this.checked })); } catch { /* private window: the game works, nothing is kept */ } },
  profile(id) { const p = this.pads[id], d = defaults(); return p?.actions && p.sticks ? { sticks: { ...d.sticks, ...p.sticks }, actions: { ...d.actions, ...p.actions }, own: true } : d; },
  setProfile(id, { sticks, actions }) { this.pads[id] = { sticks, actions }; this.save(); },
  resetProfile(id) { delete this.pads[id]; this.save(); },
  addRun(run) { this.runs = [...this.runs, run].slice(-KEEP); this.save(); },
  last(mode, n = 10) { return this.runs.filter(r => r.mode === mode).slice(-n); },
};
