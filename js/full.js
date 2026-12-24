/* The full screen. A browser opens it only right after a press: of the mouse, of a key and, in Chrome, of the pad, so the setting
   “Full screen” takes effect with the first one. Chrome then gives Esc to the game, which pauses, and leaves when it is held; elsewhere
   Esc leaves at once. Whoever left on purpose is not pulled back in. */
const page = document.documentElement; let want = false, left = false, busy = false, locked = false, own = false;
export const isFull = () => !!document.fullscreenElement;
export const canFull = () => !!page.requestFullscreen && document.fullscreenEnabled !== false;
export const changing = () => busy;
/* after a press: in, if that is wanted */
export async function press() {
  if (!want || left || busy || isFull() || !canFull() || navigator.userActivation?.isActive === false) return; busy = true;
  try { await page.requestFullscreen({ navigationUI: 'hide' }); locked = false; try { if (navigator.keyboard?.lock) { await navigator.keyboard.lock(['Escape']); locked = true; } } catch { /* then Esc leaves at once */ } } catch { /* not this time */ } setTimeout(() => { busy = false; }, 900);   // the window is still moving
}
/* the setting; `now`: it was changed by a press just now */
export function setFull(on, now = false) {
  want = on; if (!now) return; left = false; if (on) press(); else if (isFull()) { own = true; document.exitFullscreen().catch(() => {}); }
}
/* a run goes on: where Esc cannot do anything but leave, leaving was only meant as a pause */
export function goOn() { if (!locked) left = false; press(); }
export function onLeave(f) { document.addEventListener('fullscreenchange', () => { if (isFull()) return; if (!own) { left = true; f(); } own = false; }); }
for (const e of ['click', 'keydown']) addEventListener(e, q => { if (!(q.key === 'Escape' || q.metaKey || q.ctrlKey || q.altKey)) press(); }, { capture: true, passive: true });
