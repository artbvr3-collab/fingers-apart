/* Hints for a level for two. Only for whoever asks, and with two only when both ask (owner): nothing here ever speaks by itself. The level gives
     stages: { id: [where to look, what is wrong there, what to do] }, one for every stretch of the way; stage(log): the id of the one the players are at, out of the record alone (yard-hints.js) */
export const hint = (stages, id, n) => Object.hasOwn(stages, id) && stages[id][n] || null;
/* who has asked, and how much has been told. The page of the host keeps it */
export class Hints {
  told = {}; asked = [false, false];
  constructor({ stages, stage }) { this.stages = stages; this.stage = stage; }
  /* side 0 or 1 asks; two: must both? Gives { id, n, text } when there is something to tell, else null */
  ask(side, two, log) { this.asked[side] = true; if (two && !this.asked.every(Boolean)) return null; this.asked = [false, false]; const id = this.stage(log), n = Math.min(2, (this.told[id] ?? -1) + 1); this.told[id] = n; return { id, n, text: hint(this.stages, id, n) }; }
}
