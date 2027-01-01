import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettings } from '../.claude/skills/realistic-hud/assets/settings.js';
import { createBindings, createGamepad } from '../.claude/skills/realistic-hud/assets/controls.js';

test('settings survive a reload, ignore damaged values and explain what is unavailable', () => {
  const data = {}, storage = { getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  const schema = {
    music: { group: 'Sound', label: 'Music', effect: 'Volume', default: 0.7, min: 0, max: 1 },
    graphics: { group: 'Graphics', label: 'Graphics', effect: 'Sharpness', default: 'high', options: ['low', 'high'] },
    rays: { group: 'Graphics', label: 'Rays', effect: 'Sun shafts', default: false, unavailable: () => 'needs WebGPU' },
  };
  const s = createSettings(schema, { storage });
  const seen = []; s.onChange((id, v) => seen.push([id, v]));
  assert.ok(s.set('music', 0));
  assert.throws(() => s.set('music', 2), /accept/);
  assert.throws(() => s.set('rays', true), /needs WebGPU/);
  assert.equal(createSettings(schema, { storage }).get('music'), 0);
  s.reset('music');
  assert.deepEqual(seen, [['music', 0], ['music', 0.7]]);
  assert.equal(s.list()[2].reason, 'needs WebGPU');
  data.settings = '{"music":"loud","graphics":"low"}';
  const damaged = createSettings(schema, { storage });
  assert.deepEqual([damaged.get('music'), damaged.get('graphics')], [0.7, 'low']);
  data.settings = '{';
  assert.equal(createSettings(schema, { storage }).get('graphics'), 'high');
});

test('keys do not collide and the gamepad has a dead zone, full range and single presses', () => {
  const b = createBindings({ jump: ['Space'], left: ['KeyA', 'ArrowLeft'] });
  assert.deepEqual(b.rebind('jump', 'KeyA'), { ok: false, conflict: 'left' });
  assert.ok(b.rebind('jump', 'KeyJ').ok);
  assert.equal(createBindings({ jump: ['Space'] }, JSON.parse(JSON.stringify(b))).action('KeyJ'), 'jump');
  const pad = { connected: true, mapping: 'standard', axes: [0.1, 0], buttons: [{ pressed: true }] };
  let pads = [null, pad];
  const g = createGamepad({ buttons: { jump: 0 }, pads: () => pads });
  const first = g.read();
  assert.deepEqual([first.x, first.pressed.has('jump')], [0, true]);
  pad.axes = [1, 0];
  const second = g.read();
  assert.deepEqual([second.x, second.pressed.size, second.held.has('jump')], [1, 0, true]);
  pads = [];
  assert.equal(g.read().connected, false);
});
