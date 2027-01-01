import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherAt, thunderBetween, period} from '../tools/weather-lab/forecast.js';
test('clouds lead rain, pools drain first, weather replays and thunder follows light',()=>{
  assert.ok(weatherAt(10).cloud>0 && weatherAt(10).rain===0);
  assert.equal(weatherAt(22).flash,1);
  assert.equal(thunderBetween(21,22.5).length,0);
  assert.equal(thunderBetween(22.5,24).length,1);
  assert.equal(thunderBetween(24,25).length,0);
  assert.equal(thunderBetween(24,21).length,0);
  assert.equal(thunderBetween(71,96).length,1);
  assert.equal(weatherAt(48).rain,0);
  assert.ok(weatherAt(48).wet>weatherAt(61).wet && weatherAt(61).wet>0);
  assert.equal(weatherAt(61).pools,0);
  assert.equal(weatherAt(70).wet,0);
  for(let t=0;t<period;t++) assert.deepEqual(weatherAt(t),weatherAt(t+period));
});
