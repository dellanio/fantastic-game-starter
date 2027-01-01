import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4 } from 'three/webgpu';
import { createRain } from '../.claude/skills/realistic-rain/assets/rain.js';

test('rain respects horizontal roofs, puddle masks, rewind and intensity', () => {
  const rain = createRain({ wind: 0, surfaceAt: x => x > 0 ? 3 : 0, puddleAt: x => x < 0 });
  const drops = rain.group.children.slice(0,3);
  const rings = rain.group.children.at(-1);
  assert.equal(drops.length,3);
  const pose = new Matrix4();
  for (const time of [0,0.25,2.1]) {
    rain.update(time);
    for (const layer of drops) {
      assert.ok(layer.count > 0);
      for (let i=0; i<layer.count; i++) {
        layer.getMatrixAt(i,pose);
        const e = pose.elements;
        assert.ok(e[13] - e[5]/2 >= (e[12] > 0 ? 3 : 0) - 1e-6);
      }
    }
    assert.ok(rings.count > 0);
    for (let i=0; i<rings.count; i++) {
      rings.getMatrixAt(i,pose);
      assert.ok(pose.elements[12] < 0);
    }
  }
  const first = drops[0].instanceMatrix.array.slice(0,16);
  rain.update(3,0);
  assert.ok(rain.group.children.every(mesh => mesh.count === 0));
  rain.update(2.1);
  assert.deepEqual(drops[0].instanceMatrix.array.slice(0,16),first);
  rain.dispose();
  assert.equal(rain.group.children.length,0);
});
