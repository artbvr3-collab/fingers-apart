/* A worker: sculpts one figure away from the page, which stays smooth meanwhile. In: { id } of a look in models.js or a skin; out: { id, model }, the meshes of it. */
import { ALL, model } from './models.js';
import { SKINS, wear } from './skins.js';

/* the steps of that figure; people.js takes them itself where there are no workers */
export const sculpting = id => ALL[id] ? model(id) : wear(SKINS.find(s => s.id === id));
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data: { id } }) => {
  const w = sculpting(id); let q; do q = w.next(); while (!q.done); const all = new Set(Object.values(q.value).flatMap(m => [m.data.buffer, m.index.buffer])); self.postMessage({ id, model: q.value }, [...all]);
};
