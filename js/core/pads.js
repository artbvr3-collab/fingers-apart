/* Pads the browser does not know, rewritten into the standard layout so that the rest of the game
   never sees the difference. Only pads whose report has been read are listed: an unknown one
   keeps its raw numbers and is set up by hand. */

/* GameSir G7 Pro over Bluetooth, in Chrome on a Mac. Its HID report is the Android one: buttons
   A B C X Y Z LB RB LT RT View Menu Xbox L3 R3, right stick on Z and Rz, the d-pad a hat switch,
   the triggers two more axes. Chrome numbers an axis by its HID usage (Z 2, Rz 5, hat 9) and puts
   the triggers into the first free places (right 3, left 4). */
function g7Bluetooth(pad) {
  const { axes, buttons } = pad;
  const key = i => buttons[i] || { pressed: false, value: 0 };
  const make = (on, value = on ? 1 : 0) => ({ pressed: on, value });
  /* an axis reads exactly 0 until its first report, which for a trigger would be half pressed;
     8 bits can never report a true 0 */
  const trigger = (axis, digital) => {
    const v = axes[axis] ? (axes[axis] + 1) / 2 : key(digital).value;
    return make(v > .12, v);
  };
  /* eight directions clockwise from up as −1..1; anything outside is let go */
  const h = axes[9], dir = h && Math.abs(h) <= 1.01 ? Math.round((h + 1) * 3.5) : null;
  const arrow = (...at) => make(at.includes(dir));
  return {
    axes: [axes[0] ?? 0, axes[1] ?? 0, axes[2] ?? 0, axes[5] ?? 0],
    buttons: [key(0), key(1), key(3), key(4), key(6), key(7), trigger(4, 8), trigger(3, 9),
      key(10), key(11), key(13), key(14), arrow(7, 0, 1), arrow(3, 4, 5), arrow(5, 6, 7), arrow(1, 2, 3), key(12)],
  };
}

const KNOWN = [{ test: /vendor: 3537 product: 1022/i, name: 'GameSir G7 Pro', read: g7Bluetooth }];

export function standardPad(pad) {
  const known = pad.mapping !== 'standard' && KNOWN.find(k => k.test.test(pad.id));
  if (!known) return pad;
  /* its own id, so that a layout saved by hand for the raw numbers is not applied to these */
  return { ...known.read(pad), id: `${known.name} (3537:1022, translated)`, index: pad.index, connected: pad.connected, mapping: 'standard', vibrationActuator: pad.vibrationActuator };
}
