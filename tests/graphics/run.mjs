import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { runGraphics, checkFrame } from '../../tools/graphics.mjs';
import { auditSizes } from '../../.claude/skills/playtest-qa/scripts/hud.mjs';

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

await runGraphics({ fixture: true, viewport: { width: +(process.env.W ?? 384), height: +(process.env.H ?? 216) } }, async (page, mode, frame, profile) => {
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
  const quality = async level => ({ ...await page.evaluate(l => window.drawQuality(l), level), image: await pixels(await page.screenshot()) });
  const high = await quality('high');
  assert.ok(high.hidden, 'warmUp left a hidden effect visible');
  assert.equal(high.map, 4096);
  assert.equal((await quality('low')).map, 1024);
  const again = await quality('high');
  assert.equal(again.map, 4096);
  assert.ok(difference(high.image, again.image) < 0.05, 'High did not return to the approved picture');

  const bar = async options => { await page.evaluate(o => window.drawBar(o), options); return pixels(await page.screenshot()); };
  const hits = [{ u: 0.36, v: 0.5, seed: 7, spread: 0.7 }, { u: 0.63, v: 0.42, seed: 12, spread: 0.5 }];
  if (process.env.SHOTS) await writeFile(`${process.env.SHOTS}/${mode}.png`, (await bar({ hits, wear: 0.7 }), await page.screenshot()));
  const whole = await bar({}), broken = await bar({ hits }), rubbed = await bar({ wear: 1 });
  console.log(`Broken mirror against whole: ${difference(whole, broken).toFixed(3)} / 255`);
  assert.ok(difference(whole, broken) > 0.3, 'The hits did not break the mirror');
  assert.ok(difference(whole, rubbed) > 0.3, 'Wear did not change the surfaces');
  assert.ok(difference(whole, await bar({ backlight: 0 })) > 0.05, 'The bottles ignore the light behind them');
  assert.ok(difference(whole, await bar({})) < 0.05, 'The bar did not return to its first state');
  if (profile.compareBackends) compare('Bar', broken);

  // The audit must accept a readable menu and name each defect of a bad one.
  const hud = async html => { await page.evaluate(h => { document.querySelector('#hud')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div id="hud" style="position:fixed;inset:0">${h}</div>`); }, html); return auditSizes(page); };
  const button = 'font:16px sans-serif;color:#fff;background:#111;border:0;height:48px;width:120px;display:block;margin:8px';
  assert.deepEqual(await hud(`<div style="background:#111;color:#fff;width:200px">Menu<button style="${button}">Play</button><button style="${button}">Settings</button></div>`), []);
  const bad = (await hud(`<p style="font-size:10px;color:#222;background:#111">tiny</p><button style="${button};height:20px">Low</button>
    <b style="position:absolute;left:500px;top:300px;color:#fff;background:#111">Far</b><b style="position:absolute;left:505px;top:300px;color:#fff;background:#111">Over</b>`)).join('\n');
  for (const defect of [/type 10px/, /contrast/, /under 44 px: "Low"/, /393x659: outside the screen: "Far"/, /overlap: "Far" and "Over"/]) assert.match(bad, defect);
  await page.evaluate(() => document.querySelector('#hud').remove());
  return 'broken mirror, bottle shelf, surfaces, graphics levels, compilation, HUD sizes, rain, fire, grass, waves, bottle, cracks, shadows, bloom, reflections, crowd, coating, impact, environment, stone and rim';
});
