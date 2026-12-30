import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { graphicsURL, checkBackend, checkFrame } from '../tools/graphics.mjs';
import { createImpact } from '../.claude/skills/threejs-aaa-vfx-builder/assets/impact.js';

test('a opção da câmera não pode transformar o teste WebGPU em outro teste WebGL', () => {
  const base = 'http://localhost:4173/';
  const extra = '?camera=chegada&webgl=1&webgl';
  assert.equal(graphicsURL(base, 'webgpu', extra).href, base + '?camera=chegada');
  assert.equal(graphicsURL(base, 'webgl2', extra).href, base + '?camera=chegada&webgl=');
  assert.throws(() => checkBackend('webgpu', 'webgl2'), /webgpu.*webgl2/i);
  assert.throws(() => checkBackend('webgl2', null));
});

test('uma imagem de cor única falha mesmo quando os canais RGB diferem', async () => {
  const solid = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'red' } }).png().toBuffer();
  await assert.rejects(checkFrame(solid), /blank/i);
});

test('o impacto TSL respeita o relógio da simulação, o reinício e a redução de movimento', () => {
  const impact = createImpact();
  assert.equal(impact.strength.value, 0);
  impact.trigger(2, 0.4, 0.3);
  impact.update(2.05);
  const peak = impact.strength.value;
  assert.ok(peak > 0);
  impact.update(3);
  assert.equal(impact.strength.value, 0);
  impact.update(2.05);
  assert.equal(impact.strength.value, peak);
  impact.update(2.05, true);
  assert.equal(impact.strength.value, 0);
  impact.reset();
  impact.update(2.05);
  assert.equal(impact.strength.value, 0);
});
