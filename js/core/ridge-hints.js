/* Hints for Hallam Ridge (level-hints.js gives them to whoever asks). Every step of the way has three, one after the other: where to look, what is wrong there, what to do.
   stage(log) says which step the players are at, out of the record alone (ridge-log.js). */
import { points } from './ridge-log.js';

export const STAGES = {
  mirror: ['West of the first yard there is a boiler hall, and behind it a white hall with a line of light in it.', 'The light runs straight through and does nothing. The gate with the copper lamps stays shut.', 'Go down the stairs in the yard and through the pipes. In the white hall, turn the first mirror until its arrow points north.'],
  rise: ['In the boiler hall, behind the gate with the copper lamps, there is a shaft that is open to the sky.', 'The black grate on its outside is cold, so nothing carries you up.', 'Turn the first mirror south. The gate has a wheel on the inside, so go in while it is open: one of you turns, the other rides up. Alone, be quick, or open it by its wheel.'],
  bridge: ['Look east from the roof. The bridge has a leaf that stands upright.', 'It is held by a lump of yellow solder, and the light does not get up here yet.', 'Let the first mirror send the light east and turn the second one up. On the roof, turn the third one east. Then keep out of the way.'],
  port: ['Cross the bridge to the gallery with the blue walls.', 'The light goes through the ravine and ends at a shield before the glass.', 'Set the second mirror back to east. Then go down to the floor of the gallery and pull the lever beside the shield.'],
  cellar: ['On the floor of the gallery a door is held shut with yellow solder, on the south side.', 'The light goes straight past it to the far wall.', 'Turn the mirror in the gallery south and leave it so for a moment.'],
  cut: ['Behind the melted door, stairs lead down to the salt.', 'The way goes on west, under the gallery and out into the ravine.', 'Go through the ravine and up the stairs. The bar on the orange door to the first yard is on your side: lift it and you have a short way back.'],
  salt: ['There is a mirror on a pier in the ravine, below the bridge.', 'The light runs over it to the gallery. It is needed in the north.', 'Turn that mirror north. There is a wheel for it on the bridge as well.'],
  door: ['In the salt works a mirror stands on a deck over the pit.', 'The great door in the north wall is held by yellow solder.', 'Get to that mirror over the gallery and down its stairs, turn it north, and do not stand between it and the door.'],
  plates: ['Look at what it is covered with, and at what it does after it has struck the floor.', 'No bullet gets through white plates. The light does, and it hangs low for a moment after every blow.', 'One lets it come down beside an empty lane. The other turns the last mirror so that the light runs through it. There is a second wheel on the walk along the west wall.'],
  carries: ['Look at the posts on the floor and follow the ropes upwards.', 'It burns whatever its light rests on, and it looks at whoever it is after.', 'Stand behind a post with a yellow knot until its own light has cut the rope. Shots at its lamp turn the light away for a moment. When it is down, shoot the green cells.'],
  floor: ['It has nothing left to hang from.', 'It charges, and it stops to breathe afterwards. Then the doors on its chest stand open.', 'Let it run into something solid or strike the floor, step aside, and shoot it in the chest. Keep away from the red rings.'],
  core: ['Look up. What you came for is still closed.', 'Everything here opens in the same way.', 'Turn the last mirror up and wait a few seconds.'],
  take: ['It has come down into the middle of the hall.', 'Nobody guards it any more.', 'Stand next to it and hold Reload.'],
  out: ['The north wall has a gate that was shut until now.', 'It is open, and there is daylight in it.', 'Go out through the north gate, both of you.'],
};
export function stage(l) {
  if (l.goal === 'taken') return 'out'; if (l.goal === 'open') return 'take'; if (l.goal === 'free') return 'core'; if (l.boss) return ['plates', 'carries', 'floor'][l.boss - 1];
  if (l.melted.includes('s3')) return 'plates'; if (points(l, 'm5') === 'north') return 'door'; if (l.melted.includes('s2')) return l.doors.includes('bolt-yard') ? 'salt' : 'cut'; if (l.port) return 'cellar'; if (l.melted.includes('s1')) return 'port'; if (l.roof) return 'bridge'; return l.call || points(l, 'm1') !== 'east' ? 'rise' : 'mirror';
}
export const HINTS = { stages: STAGES, stage };
