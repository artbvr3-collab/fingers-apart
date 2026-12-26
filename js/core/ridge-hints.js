/* Hints for Hallam Ridge (level-hints.js gives them to whoever asks). Every step of the way has three, one after the other: where to look, what is wrong there, what to do.
   stage(log) says which step the players are at, out of the record alone (ridge-log.js). */
import { points, MIRRORS } from './ridge-log.js';
import { TOP } from './ridge.js';

export const STAGES = {
  mirror: ['In the Gate Yard stairs go down under the sign BOILER HALL. Go through the cellar and up on its other side. From the Boiler Hall three doorways lead into the Receiver Hall, where the light is.', 'The light runs straight through the Receiver Hall and does nothing. In the Boiler Hall a gate with copper lamps over it stays shut.', 'Turn mirror 1, in the Receiver Hall, until the light meets the copper plate on the wall. Stand beside it and hold Reload.'],
  rise: ['In the Boiler Hall, behind the gate with the copper lamps, there is a shaft that is open to the sky.', 'The black grate on its outside is cold, so nothing carries you up.', 'Turn mirror 1 until the light goes through the arch onto that grate. The gate has a wheel on the inside, so go in while it is open: one of you turns, the other rides up. Alone, be quick, or open it by its wheel.'],
  bridge: ['On the West Roofs you see the Long Bridge with its glass walls. A part of it stands upright.', 'It is held by a lump of yellow solder, and the light does not get up here yet.', 'Let mirror 1, down in the Receiver Hall, send the light straight on to mirror 2, and turn that one up. On the roof, turn mirror 3 towards the bridge. Then keep out of the way.'],
  port: ['Cross the Long Bridge to the Mirror Gallery.', 'The light goes through The Cut and ends at a shield in front of the gallery.', 'Turn mirror 2 so that the light runs straight on again. Then go down to the floor of the gallery and pull the lever beside the shield.'],
  cellar: ['On the floor of the Mirror Gallery a door is held shut with yellow solder.', 'The light goes straight past it to the far wall.', 'Turn mirror 4, on the floor of the gallery, towards that door and leave it so for a moment.'],
  cut: ['The door that the yellow solder held is open now. Behind it, stairs lead down from the Mirror Gallery to the Salt Cellar.', 'The Salt Cellar goes on under the gallery and comes out in The Cut, the ravine below the bridge.', 'Go through The Cut and up the stairs. The bar on the orange door to the Gate Yard is on your side: lift it and you have a short way back.'],
  salt: ['Mirror 5 stands on a pier in The Cut, below the Long Bridge. Stairs lead up to it.', 'The light runs past it to the gallery. The Salt Works need it now.', 'Turn that mirror towards the Salt Works. There is a wheel for it on the bridge as well.'],
  door: ['In the Salt Works mirror 6 stands on a deck over the pit.', 'The great door to the Furnace Hall is held by yellow solder.', 'Get to that mirror over the gallery and down its stairs, turn it towards the great door and leave it so until the solder has melted. Do not stand between the two.'],
  plates: ['Look at what it is covered with, and at what it does after it has struck the floor.', 'No bullet gets through white plates. The light does, and it hangs low for a moment after every blow.', 'One lets it come down beside an empty lane. The other turns mirror 7 so that the light runs through it. There is a second wheel for it up on the walk.'],
  carries: ['Look at the posts on the floor and follow the ropes upwards.', 'It burns whatever its light rests on, and it looks at whoever it is after.', 'Stand behind a post with a yellow knot until its own light has cut the rope. Shots at its lamp turn the light away for a moment. When it is down, shoot the green cells.'],
  floor: ['It has nothing left to hang from.', 'It charges, and it stops to breathe afterwards. Then the doors on its chest stand open.', 'Let it run into something solid or strike the floor, step aside, and shoot it in the chest. Keep away from the red rings.'],
  core: ['Look up. What you came for is still closed.', 'Everything here opens in the same way.', 'Turn mirror 7 up and wait a few seconds.'],
  take: ['It has come down into the middle of the hall.', 'Nobody guards it any more.', 'Stand next to it and hold Reload.'],
  out: ['At the far end of the hall there is a gate that was shut until now.', 'It is open, and there is daylight in it.', 'Go out through that gate, both of you.'],
};
/* what the light has just done somewhere else, for both: whoever turns a mirror mostly does not see it. [it works now, it has stopped]; solder melts once */
export const DONE = {
  r1: ['The copper lamps are lit: the gate in the Boiler Hall is open', 'The gate in the Boiler Hall has shut again'], r2: ['The copper lamps are lit: a gate in the Mirror Gallery is open', 'The gate in the Mirror Gallery has shut again'],
  r3: ['The copper lamps are lit: a gate in the Salt Works is open', 'The gate in the Salt Works has shut again'], f1: ['Hot air rises in the shaft behind the Boiler Hall', 'The air in the shaft is cooling down'], f2: ['Hot air rises from the Salt Cellar, up past the gallery', 'The air above the Salt Cellar is cooling down'],
  f3: ['Hot air rises in the Salt Works', 'The air in the Salt Works is cooling down'], f4: ['Hot air rises on the West Roofs', 'The air on the West Roofs is cooling down'],
  s1: ['The solder has melted: the Long Bridge is whole'], s2: ['The solder has melted: a door in the Mirror Gallery is open'], s3: ['The solder has melted: the great door is open'], s4: ['The solder has melted: a door in the Condenser Yard is open'],
};
export const WARM = 'Yellow solder is getting soft. Keep the light on it';
export function stage(l) {
  if (l.goal === 'taken') return 'out'; if (l.goal === 'open') return 'take'; if (l.goal === 'free') return 'core'; if (l.boss) return ['plates', 'carries', 'floor'][l.boss - 1];
  if (l.melted.includes('s3')) return 'plates'; if (l.melted.includes('s2')) return l.salt || l.doors.includes('bolt-yard') ? points(l, 'm5') === 'north' ? 'door' : 'salt' : 'cut'; if (l.port) return 'cellar'; if (l.melted.includes('s1')) return 'port'; if (l.roof) return 'bridge'; return l.call || points(l, 'm1') !== 'east' ? 'rise' : 'mirror';   // turned at all: over the plate that opens the first gate, on to the grate
}
/* where the arrow leads for a while after a hint: the next thing to put a hand on. In the last fight nowhere, there one has to look oneself */
const [FIRST, SECOND, THIRD, FOURTH, FIFTH, SIXTH, LAST] = [['Mirror 1', -36.6, 22.6, 0], ['Mirror 2', -26.4, 22.7, 0], ['Mirror 3', -28, 23, TOP], ['Mirror 4', 32, 22.9, 0], ['Mirror 5', 1.2, 23.4, 0], ['Mirror 6', -.8, 42.6, 0], ['Mirror 7', 1.4, 62.6, 0]].map(([name, ...at], i) => { const { x, v, y } = MIRRORS[`m${i + 1}`]; return { name, at, on: [x, v, y] }; }), way = (l, id) => points(l, id);
const WHERE = {
  mirror: () => FIRST, rise: l => way(l, 'm1') === 'south' ? { name: 'Shaft', at: [-37, 5.5, 0] } : FIRST, bridge: l => way(l, 'm1') !== 'east' ? FIRST : way(l, 'm2') !== 'up' ? SECOND : THIRD, port: l => way(l, 'm1') !== 'east' ? FIRST : way(l, 'm2') !== 'east' ? SECOND : { name: 'Lever', at: [21, 28.6, 0] },
  cellar: l => way(l, 'm5') !== 'east' ? { name: 'Wheel, turn it back', at: [0, 25, TOP] } : way(l, 'm2') !== 'east' ? SECOND : FOURTH, cut: () => ({ name: 'Orange door', at: [7.7, 16.5, 0] }), salt: () => FIFTH, door: () => SIXTH, core: () => LAST, take: () => ({ name: 'What you came for', at: [0, 62, 0] }), out: () => ({ name: 'Way out', at: [0, 79, 0] }),
};
export const where = (id, l) => WHERE[id]?.(l) || null;
export const HINTS = { stages: STAGES, stage, where };
