import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('realism evidence controls the verdict and production approval', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'realism-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const folder = join(root, 'docs/game');
  mkdirSync(folder, { recursive: true });
  const save = (file, text) => writeFileSync(join(folder, file), text);
  const run = (script, ...args) => spawnSync(process.execPath, [script, '--dir', root, ...args]);
  const gate = '.claude/skills/visual-gate/scripts/gate.mjs';
  const production = () => run('.claude/skills/game-director/scripts/stage.mjs', 'start', '8').status;
  for (const stage of ['01-gdd', '02-art-direction', '03-scenes', '04-prototype', '05-assets', '06-vertical-slice']) {
    save(stage + '.md', 'Fixture\nStatus: approved');
  }
  const webgpu = ['a.png', 'b.png'];
  const webgl2 = ['c.png', 'd.png'];
  for (const file of [...webgpu, ...webgl2]) save(file, file);
  const criteria = 'composition silhouette materials lighting people ground depth colour motion readability'.split(' ');
  const techniques = 'proceduralNoise normalMapping roughnessMap ambientOcclusion softShadows subsurfaceScattering planarReflection waterCaustics fresnelRim volumetricFog emissiveBloom acesToneMapping'.split(' ');
  const evidence = 'Fixture for review format validation';
  const scores = Object.fromEntries(criteria.map(key => [key, { score: 3, capture: 'b.png', evidence }]));
  const realism = Object.fromEntries(techniques.map(key => [key, { status: 'pass', evidence, webgpu, webgl2 }]));
  const review = () => {
    save('visual-gate.json', JSON.stringify({ reference: 'a.png', scores, realism }));
    return run(gate).status;
  };
  realism.waterCaustics = { status: 'na', evidence: 'Dry interior with no submerged surfaces' };
  assert.equal(review(), 0);
  const report = '07-visual-gate.md';
  save(report, readFileSync(join(folder, report), 'utf8').replace('Status: draft', 'Status: approved'));
  assert.equal(production(), 0);
  realism.softShadows.webgpu = ['a.png', 'a.png'];
  assert.equal(review(), 2);
  assert.equal(production(), 1);
  realism.softShadows.webgpu = webgpu;
  realism.softShadows.status = 'fail';
  assert.equal(review(), 1);
  assert.match(readFileSync(join(folder, report), 'utf8'), /Verdict: FAIL/);
  delete realism.softShadows;
  assert.equal(review(), 2);
});
