/* Which music fits what is going on in a building. It follows only what the player hears or feels as well: shots at close quarters, wounds, own hits, an
   alarm. Nobody is given away by it: an enemy who has noticed the player but holds his fire changes nothing. */
export const MOOD = { near: 40, fight: 8, tense: 26, play: 160, rest: 90 };   // metres; seconds a fight and the tension after it last with nothing new; how long the calm piece plays and how long there is silence after it
export class Mood {
  fight = 0; tense = 0; calm = 0;
  hear(e) {
    const struck = (e.name === 'shot' || e.name === 'arrive') && e.hit && !e.dud, theirs = e.name === 'foeShot' && !(e.far > MOOD.near);
    if (struck || theirs || e.name === 'hurt') { this.fight = MOOD.fight; this.tense = MOOD.tense; } else if (e.name === 'noise' && e.sound === 'alarm') this.tense = MOOD.tense;
  }
  /* own: a piece the place asks for, whatever happens (the walking crane) */
  after(dt, own = null) {
    if (this.fight > 0) this.fight -= dt; else if (this.tense > 0) this.tense -= dt;
    if (own || this.fight > 0 || this.tense > 0) { this.calm = 0; return own || (this.fight > 0 ? 'fight' : 'tense'); }
    this.calm = (this.calm + dt) % (MOOD.play + MOOD.rest); return this.calm < MOOD.play ? 'calm' : null;
  }
}
