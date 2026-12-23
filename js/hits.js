/* What the player hears for hitting somebody: a body, a shield, a head, a kill. Three sets to choose from in the settings
   (“Hit sounds”), because this is a matter of taste. All of them say the same four things apart: a body is dull, a shield
   is hard, a head rings high, a kill is a blow and then a little tune of its own, the longest of the four.
   Every set gets { tone, hiss, bell, file } of audio.js and an event: at (seconds to wait), row (how many hits in a row
   before this one), small (a ball, not a person), head (a kill by a head shot). */
export const SETS = [
  { name: 'Punch',      // things that really hit each other, with a low answer
    body: ({ tone, hiss, file }, { at }) => { file('flesh', { delay: at }); hiss(3800, 3, .02, .5, at); tone(170, 70, .08, .5, 'triangle', at); },
    shield: ({ tone, hiss, file }, { at }) => { file('plate', { delay: at, gain: 1.7 }); hiss(4600, 4, .02, .5, at); tone(1500, 1100, .035, .3, 'square', at); },
    head: ({ tone, hiss, bell, file }, { at }) => { file('helmet', { delay: at, gain: 1.3 }); bell(2350, .3, .34, at); hiss(5200, 4, .03, .6, at); tone(240, 80, .09, .5, 'triangle', at); },
    kill: ({ tone, hiss, bell }, { at, head, small }) => { hiss(900, .5, small ? .1 : .2, .8, at, 'lowpass'); if (small) return bell(587, .3, .3, at + .03); tone(115, 38, .42, 1, 'sine', at); bell(294, .32, .32, at + .08); bell(440, .7, .36, at + .19); if (head) bell(1760, .5, .16, at + .30); } },
  { name: 'Arcade',     // short bright ticks that climb while you keep hitting, and a run of notes upwards
    body: ({ tone, hiss }, { at, row }) => { const k = 1.06 ** row; tone(1250 * k, 980 * k, .05, .65, 'triangle', at); hiss(3600, 3, .02, .6, at); tone(300, 130, .05, .55, 'triangle', at); },
    shield: ({ tone, hiss }, { at, row }) => { const k = 1.06 ** row; tone(1900 * k, 1700 * k, .06, .6, 'triangle', at); tone(3800 * k, 3500 * k, .04, .25, 'sine', at); hiss(5200, 4, .02, .5, at); },
    head: ({ hiss, bell, file }, { at }) => { file('helmet', { delay: at, gain: .7 }); hiss(5600, 3, .025, .6, at); bell(1976, .14, .4, at); bell(2637, .3, .4, at + .055); },
    kill: ({ tone, hiss, bell }, { at, head, small }) => { hiss(1200, .5, small ? .08 : .16, .8, at, 'lowpass'); if (small) { bell(988, .12, .3, at + .03); bell(1319, .26, .3, at + .08); return; } tone(140, 40, .3, .9, 'triangle', at); [659, 988, 1319, ...(head ? [1976] : [])].forEach((f, i, all) => bell(f, i === all.length - 1 ? .6 : .16, .32, at + .06 + i * .065)); } },
  { name: 'Signal',     // calm electronic taps, glass for a head, and a call sign that rolls away
    body: ({ tone, hiss }, { at }) => { tone(640, 420, .07, .55, 'sine', at); hiss(2600, 2, .02, .5, at); },
    shield: ({ tone, hiss }, { at }) => { tone(1040, 960, .09, .5, 'sine', at); tone(3120, 2880, .05, .2, 'sine', at); hiss(4200, 3, .015, .4, at); },
    head: ({ hiss, bell }, { at }) => { hiss(6000, 3, .02, .5, at); bell(1568, .5, .4, at); bell(2349, .38, .22, at + .012); },
    kill: ({ tone, hiss, bell }, { at, head, small }) => { if (small) { hiss(1500, .6, .06, .6, at, 'lowpass'); return tone(1109, 1109, .2, .26, 'sine', at + .03); } hiss(500, .5, .25, .8, at, 'lowpass'); tone(92, 30, .6, 1, 'sine', at);
      for (const [f, t, w] of [[740, .10, .09], [740, .22, .09], [head ? 1480 : 1109, .34, .42]]) for (const [k, far] of [[1, 0], [.36, .17], [.13, .34]]) tone(f, f, w, .3 * k, 'triangle', at + t + far); if (head) bell(2217, .6, .12, at + .36); } },
];
