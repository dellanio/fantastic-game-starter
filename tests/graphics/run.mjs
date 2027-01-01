import assert from 'node:assert/strict';
import sharp from 'sharp';
import { runGraphics, checkFrame } from '../../tools/graphics.mjs';

async function pixels(png) {
  await checkFrame(png);
  return sharp(png).removeAlpha().raw().toBuffer();
}

function difference(a, b) {
  assert.equal(a.length, b.length);
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
  return total / a.length;
}

const baselines = new Map();
function compare(name, image) {
  if (!baselines.has(name)) {
    baselines.set(name, image);
    return;
  }
  // Small differences in rasterization at edges are expected on different backends.
  const reference = baselines.get(name);
  const delta = difference(reference, image);
  console.log(`${name} mean WebGPU/WebGL 2 difference: ${delta.toFixed(3)} / 255`);
  assert.ok(delta < 3, `${name} images diverged by ${delta.toFixed(2)} / 255`);
}

await runGraphics({ fixture: true, viewport: { width: 384, height: 216 } }, async (page, mode, frame, profile) => {
  const draw = async (time, coat) => {
    const info = await page.evaluate(([t, c]) => window.drawTestFrame(t, c), [time, coat]);
    assert.equal(info.mode, mode === 'webgpu' ? 'compute' : 'texture');
    assert.equal(info.count, 4);
    return pixels(await page.screenshot());
  };
  const dry = await pixels(frame);
  const coated = await draw(1, 1);
  const hit = await draw(0.06, 1);
  const recovered = await draw(1, 1);
  assert.ok(difference(dry, coated) > 0.02, 'The coating had no visible effect');
  assert.ok(difference(coated, hit) > 0.1, 'The impact had no visible effect');
  assert.ok(difference(coated, recovered) < 0.05, 'The impact left a persistent change');
  if (profile.compareBackends) compare('Impact', hit);

  const example = async (wetness, power) => {
    await page.evaluate(([wet, rim]) => window.drawExamples(wet, rim), [wetness, power]);
    return pixels(await page.screenshot());
  };
  const bare = await example(0, 0);
  const wet = await example(1, 0);
  const lit = await example(1, 4);
  assert.ok(difference(bare, wet) > 0.1, 'The wet material did not respond');
  assert.ok(difference(wet, lit) > 0.1, 'The rim shader did not respond');
  if (profile.compareBackends) compare('Material', lit);
  for (const kind of ['rain', 'fire', 'grass', 'water', 'bottle', 'cracks']) {
    const sample = async time => {
      await page.evaluate(([k,t]) => window.drawNature(k,t), [kind,time]);
      return pixels(await page.screenshot());
    };
    const a = await sample(0.2);
    const b = await sample(1.2);
    assert.ok(difference(a,b) > 0.025, kind + ' is static');
    assert.ok(difference(a,await sample(0.2)) < 0.05, kind + ' did not rewind');
  }
  return 'rain, fire, grass, waves, bottle, cracks, shadows, bloom, reflections, crowd, coating, impact, environment, stone and rim';
});
