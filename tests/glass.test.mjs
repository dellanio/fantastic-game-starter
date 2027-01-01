import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakableBottle } from '../.claude/skills/glass/assets/bottle.js';
import { bakeDamage, createBrokenGlass } from '../.claude/skills/glass/assets/mirror.js';
import { arrangeBottles, createBottleShelf } from '../.claude/skills/glass/assets/shelf.js';
import { Matrix4 } from 'three/webgpu';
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

test('broken glass has a hole at the hit, tilted shards and edges, and repeats', () => {
  const hit = { u: .25, v: .5, seed: 7 }, a = bakeDamage(2, 1, [hit], { pixels: 512 });
  const at = (u, v) => a.data.subarray((Math.floor(v * a.height) * a.width + Math.floor(u * a.width)) * 4).slice(0, 4);
  assert.deepEqual([a.width, a.height, at(.25, .5)[3]], [512, 256, 0]);
  let tilted = 0, edge = 0, open = 0;
  for (let i = 0; i < a.data.length; i += 4) { tilted += Math.abs(a.data[i] - 128) > 4; edge += a.data[i + 2] > 100; open += a.data[i + 3] === 0; }
  assert.ok(tilted > 300 && edge > 300 && open > 5 && open < 400, `${tilted} ${edge} ${open}`);
  assert.deepEqual(bakeDamage(2, 1, [hit], { pixels: 512 }), a);
  assert.ok(bakeDamage(2, 1, [], { pixels: 64 }).data.every((v, i) => v === [128, 128, 0, 255][i % 4]));
  const pane = createBrokenGlass({ width: 2, height: 1, mirror: false, pixels: 64 }), before = pane.damage.image.data.slice();
  pane.setHits([hit]); assert.notDeepEqual(pane.damage.image.data, before);
  pane.dispose();
});

test('a shelf is varied, repeats by seed and gives up the bottle that was hit', () => {
  const list = arrangeBottles({ width: 3, seed: 4 });
  assert.deepEqual(arrangeBottles({ width: 3, seed: 4 }), list);
  assert.ok(list.length > 15 && list.length < 30 && new Set(list.map(b => b.fill.toFixed(2))).size > 10);
  const shelf = createBottleShelf(list);
  assert.ok(shelf.group.children.length <= 3);
  const all = () => shelf.group.children.map(m => [...m.instanceMatrix.array]), start = all(), taken = shelf.take(5);
  assert.equal(taken.type, list[5].type);
  assert.ok(Math.abs(taken.matrix.elements[12] - list[5].position[0]) < 1e-6 && taken.matrix instanceof Matrix4);
  assert.notDeepEqual(all(), start);
  shelf.restore(5); assert.deepEqual(all(), start);
  shelf.dispose();
});
