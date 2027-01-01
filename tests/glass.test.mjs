import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakableBottle } from '../.claude/skills/glass/assets/bottle.js';
import { crackImpact, seeded } from '../.claude/skills/glass/assets/ThreeJSCrackedScreen/cracks.js';

test('glass cracks start at the hit and replay by seed', () => {
  const impact = seed => crackImpact(80, 130, 480, 1, seeded(seed));
  const first = impact(31);
  assert.deepEqual(first.lines[0].pts[0], [80,130]);
  assert.deepEqual(impact(31), first);
  assert.notDeepEqual(impact(34).outline, first.outline);
});

for (const type of ['beer','soda','whiskey']) test(type + ' shards land and rewind', () => {
  const b = breakableBottle({type, theta:.8, hitY:.08});
  assert.ok(b.pieceCount > 1);
  assert.ok(b.intact.visible && !b.shards.visible);
  const {position,normal} = b.shards.geometry.attributes;
  b.update(.15);
  assert.ok(!b.intact.visible && b.shards.visible);
  const flight = position.array.slice();
  b.update(4);
  assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite));
  for (let i=0; i<position.count; i++) assert.ok(position.getY(i) >= -1e-6);
  assert.notDeepEqual(position.array, flight);
  b.update(-1);
  assert.ok(b.intact.visible && !b.shards.visible);
  b.update(.15);
  assert.deepEqual(position.array, flight);
  b.dispose();
});
