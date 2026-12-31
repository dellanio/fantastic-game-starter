import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { saveDesign, saveAssetList, completePlan } from './director-fixture.mjs';
import sharp from 'sharp';
import { TECHNIQUES, readTechniques } from '../.claude/skills/visual-gate/scripts/techniques.mjs';

async function createPier(root) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const vectors = values => doc.createAccessor().setType('VEC3').setArray(new Float32Array(values)).setBuffer(buffer);
  const face = doc.createPrimitive()
    .setAttribute('POSITION', vectors([0, 0, 0, 0, 0, 1, 1, 0, 0]))
    .setAttribute('NORMAL', vectors([0, 1, 0, 0, 1, 0, 0, 1, 0]))
    .setMaterial(doc.createMaterial().setMetallicFactor(0));
  doc.createScene().addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(face)));
  mkdirSync(join(root, 'public/models'), { recursive: true });
  await new NodeIO().write(join(root, 'public/models/pier.glb'), doc);
  writeFileSync(join(root, 'CREDITS.md'), '| Arquivo | Origem | Autor | Licença |\n' +
    '| --- | --- | --- | --- |\n| public/models/pier.glb | Studio | Artist | CC0 |');
}

const decisions = TECHNIQUES.map(key =>
  `| ${key} | ${key === 'softShadows' ? 'required' : 'na'} | Fixture excludes ${key} except shadows |`
).join('\n');

test('art direction covers each technique once and explains each exclusion', () => {
  assert.equal(readTechniques(decisions).softShadows, 'required');
  assert.throws(() => readTechniques(decisions.split('\n').slice(1).join('\n')), /Missing/);
  assert.throws(() => readTechniques(decisions.replace('required', 'na')), /at least one/);
  assert.throws(() => readTechniques(decisions.replaceAll(/Fixture excludes \w+/g, 'Same generic excuse')), /separately/);
});

test('realism verdict requires genuine image data and binds approval to the evidence', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'realism-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'main.js'), "new WebGPURenderer({forceWebGL: params.has('webgl')})");
  const folder = join(root, 'docs/game');
  mkdirSync(folder, { recursive: true });
  const save = (file, data) => writeFileSync(join(folder, file), data);
  const approved = (name, body) => save(name + '.md', body + '\nStatus: approved\n');
  saveDesign(approved);
  approved('02-art-direction', decisions);
  approved('03-scenes', 'A boat arrives at the pier.');
  approved('04-prototype', 'Answer: yes\nEvidence: Players reached the pier.');
  saveAssetList(approved);
  approved('06-vertical-slice', 'The playable pier scene runs for one minute.');
  const director = (command, ...args) => spawnSync(process.execPath,
    ['.claude/skills/game-director/scripts/' + command + '.mjs', '--dir', root, ...args], { encoding: 'utf8' });
  assert.equal(director('plan').status, 0);
  completePlan(folder);
  await createPier(root);
  let tint = 0;
  async function image(name, mode = 'webgpu', params = 'camera=play', session = name, index = 0) {
    const bytes = await sharp({ create: { width: 1920, height: 1080, channels: 3, background: 'white' } })
      .composite([{ input: { create: { width: 32, height: 32, channels: 3, background: { r: ++tint, g: 0, b: 0 } } } }])
      .png().toBuffer();
    save(name, bytes);
    save(name + '.json', JSON.stringify({
      session, mode, params, index, elapsedMs: index * 100,
      sha256: createHash('sha256').update(bytes).digest('hex'),
    }));
    return name;
  }
  const reference = await image('reference.png');
  const views = [await image('play.png'), await image('crowd.png', 'webgpu', 'camera=crowd'),
    await image('side.png', 'webgpu', 'camera=side')];
  const motion = [];
  for (let i = 0; i < 6; i++) motion.push(await image(`frame${i}.png`, 'webgpu', 'camera=play', 'motion', i));
  const criteria = 'composition silhouette materials lighting people ground depth colour motion readability'.split(' ');
  const reasons = {};
  readTechniques(decisions, reasons);
  const realism = Object.fromEntries(TECHNIQUES.map(key => [key, { status: 'na', evidence: reasons[key] }]));
  const shadows = { status: 'pass', evidence: 'Both views soften the edges of the cast shadow.' };
  realism.softShadows = shadows;
  for (const mode of ['webgpu', 'webgl2']) {
    shadows[mode] = [];
    for (const variant of ['before', 'after']) {
      const params = `camera=play&technique=softShadows&variant=${variant}`;
      shadows[mode].push(await image(`${mode}-${variant}.png`, mode, params, variant));
    }
  }
  const scores = Object.fromEntries(criteria.map(key => [key, {
    score: 3, capture: views[0], evidence: `Fixture observation for ${key}`,
  }]));
  const sheet = { author: 'Builder', reviewer: 'Critic', views, motion, reference, scores, realism };
  const report = join(folder, '07-visual-gate.md');
  const review = (expected, ...args) => {
    save('visual-gate.json', JSON.stringify(sheet));
    const result = spawnSync(process.execPath, ['.claude/skills/visual-gate/scripts/gate.mjs', '--dir', root, ...args],
      { encoding: 'utf8' });
    assert.equal(result.status, expected, result.stderr + result.stdout);
  };
  review(0);
  writeFileSync(report, readFileSync(report, 'utf8').replace('Status: draft', 'Status: approved'));
  review(0, '--verify');
  const config = join(root, 'docs/rendering-profile.json');
  writeFileSync(config, JSON.stringify({primary:'webgpu',allowed:['webgpu'],compareBackends:false}));
  review(2, '--verify');
  const savedPair = realism.softShadows.webgl2;
  delete realism.softShadows.webgl2;
  review(0);
  assert.doesNotMatch(readFileSync(report, 'utf8'), /webgl2/);
  realism.softShadows.webgl2 = savedPair;
  rmSync(config);
  review(0);
  writeFileSync(report, readFileSync(report, 'utf8').replace('Status: draft', 'Status: approved'));
  const production = director('stage', 'start', '8');
  assert.equal(production.status, 0, production.stderr);
  await image('play.png');
  review(2, '--verify');
  assert.equal(director('stage', 'start', '8').status, 1);
  shadows.status = 'fail';
  review(1);
  assert.match(readFileSync(report, 'utf8'), /Verdict: FAIL/);
  shadows.status = 'pass';
  const pair = shadows.webgl2;
  shadows.webgl2 = shadows.webgpu;
  review(2);
  shadows.webgl2 = pair;
  save(views[1], 'same text with a png extension');
  review(2);
  save(reference, 'invalid reference');
  review(2);
  delete realism.softShadows;
  review(2);
});
