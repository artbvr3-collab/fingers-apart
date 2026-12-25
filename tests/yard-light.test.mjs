/* node --test tests/yard-light.test.mjs   the light of the Freight Yard, in Chrome: an enemy of every look can be read against what is behind them at every hiding place, the flashlight
   turned away (the rule of light.test.mjs, whose other rules are about buildings with dead lamps and holes in the roof). About 25 seconds. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { LOOKS } from '../js/models.js'; import { chrome, open, until } from '../tools/chrome.mjs';

test('an enemy can be seen at every hiding place of the yard', { skip: !chrome && 'no Chrome here' }, async () => {
  const c = await open(); try {
    const dim = await Promise.all(LOOKS.map(async id => {
      const p = await c.page({ w: 960, h: 540 }); await p.go(); await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 5000, 'the gamepad'); await until(() => p.eval('trainer.scene.r.people.done'), 20000, 'the figures'); await p.eval(`trainer.start('rooms', 'freight')`); await until(() => p.eval('trainer.lit'), 60000, 'the light');
      const all = await p.eval(`import('/tests/seen.mjs').then(m => m.seen(trainer, { look: '${id}' }))`), seen = all.filter(q => q.far !== null); assert.ok(seen.length > all.length * .95, `${all.length - seen.length} places without a view`); assert.deepEqual(p.errors, []);
      return seen.filter(q => q.far < .09 || q.share < .7).map(q => `${id}: ${q.zone} ${q.at} from ${q.from}: ${q.far}, ${q.share}`);
    })); assert.deepEqual(dim.flat(), []);
  } finally { await c.close(); }
});
