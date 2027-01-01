import { saveDesign, saveAssetList, completePlan } from './director-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { selectTask } from '../.claude/skills/game-director/scripts/plan.mjs';
import { review } from '../.claude/skills/game-director/scripts/review.mjs';
import { TECHNIQUES } from '../.claude/skills/visual-gate/scripts/techniques.mjs';

test('task routing keeps unrelated work outside the graphics pipeline', () => {
  for (const [task, skill] of [
    ['AllWeatherJS', 'dynamic-weather'], ['nuvens volumétricas','cloud-atlas'], ['cloud-atlas','cloud-atlas'],
    ['character-movements','character-movements'], ['movimentos de personagens','character-movements'],
    ['Clima dinâmico', 'dynamic-weather'], ['Garoa e chuva', 'realistic-rain'], ['rain', 'realistic-rain'], ['PBR', 'threejs-materials'],
    ['Perspectiva atmosférica', 'lighting-final-image'], ['reflexos planares', 'water-wet-surfaces'],
    ['DOF cinematográfico', 'threejs-postprocessing'], ['feixes de luz', 'volumetric-atmosphere']
  ]) assert.ok(selectTask(task).includes(skill), task);
  for (const task of ['Salvar progresso', 'Medalhas por fase', 'difficulty curve', 'missões']) assert.ok(selectTask(task).includes('game-progression'), task);
  for (const task of ['O jogo está lento', 'Versão para celular', 'níveis gráficos', 'draw calls']) assert.ok(selectTask(task).includes('performance-mobile'), task);
  for (const task of ['gamepad', 'Acessibilidade', 'tela de opções']) assert.ok(selectTask(task).includes('realistic-hud'), task);
  assert.ok(!selectTask('Uma frase no cartaz').includes('game-progression'));
  assert.ok(!selectTask('terrain').includes('realistic-rain'));
  for (const task of ['ThreeJSCrackedScreen', 'glass-break', 'Quebrar garrafas', 'Tela trincada', 'Vidro']) assert.ok(selectTask(task).includes('glass'));
  assert.ok(!selectTask('grass').includes('glass'));
  assert.ok(selectTask('FireyJS').includes('realistic-fire'));
  assert.ok(selectTask('Fogo na rua').includes('realistic-fire'));
  assert.ok(!selectTask('Fogo').includes('volumetric-atmosphere'));
  assert.ok(selectTask('Vegetação e grama').includes('realistic-vegetation'));
  assert.ok(selectTask('UltraWater JONSWAP').includes('realistic-water'));
  assert.ok(selectTask('Cachoeira').includes('realistic-water'));
  assert.ok(selectTask('A água está opaca').includes('realistic-water'));
  assert.ok(selectTask('O protagonista parece de cera').includes('realistic-skin'));
  assert.deepEqual(selectTask('Os passos parecem todos iguais'), ['sound-sources', 'game-audio']);
  assert.deepEqual(selectTask('Interface do placar'), ['realistic-hud']);
  assert.deepEqual(selectTask('Corrija a ortografia do título'), []);
});

test('the director requires a design-based plan and rejects obsolete or unsupported decisions', t => {
  const root = mkdtempSync(join(tmpdir(), 'director-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const folder = join(root, 'docs/game');
  mkdirSync(folder, { recursive: true });
  const save = (name, text) => writeFileSync(join(folder, name + '.md'), text + '\nStatus: approved\n');
  const run = (command, ...args) => spawnSync(process.execPath,
    ['.claude/skills/game-director/scripts/' + command + '.mjs', '--dir', root, ...args], { encoding: 'utf8' });
  const start = (stage, error) => {
    const result = run('stage', 'start', String(stage));
    assert.equal(result.status, error ? 1 : 0, result.stderr);
    if (error) assert.match(result.stderr, error);
  };
  save('01-gdd', 'x');
  start(2, /incomplete/);
  saveDesign(save);
  save('02-art-direction', TECHNIQUES.map(key =>
    '| ' + key + ' | ' + (key === 'waterCaustics' ? 'required' : 'na') + ' | Pier scene choice for ' + key + ' |').join('\n'));
  save('03-scenes', 'Sailing under the pier in the final minute.');
  start(4, /skills-plan/);
  assert.equal(run('plan').status, 0);
  const path = join(folder, 'skills-plan.json');
  const plan = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(Object.keys(plan.skills).length, 35);
  assert.equal(plan.skills['game-audio'].use, false);
  assert.equal(plan.skills['realistic-water'].required, true);
  assert.equal(plan.skills['volumetric-atmosphere'].use, false);
  const store = () => writeFileSync(path, JSON.stringify(plan));
  start(4, /scene-specific/);
  Object.assign(plan, completePlan(folder));
  start(4);
  save('04-prototype', 'Answer: no\nEvidence: Nobody reached the pier.');
  start(5, /stage 1/);
  save('04-prototype', 'Answer: yes\nEvidence: Two players reached the pier.');
  saveAssetList(save);
  start(6);
  const assetPath = join(folder, '05-assets.md');
  writeFileSync(assetPath, readFileSync(assetPath, 'utf8').replace('Status: approved', 'Status: draft'));
  assert.equal(run('stage', 'check', '5').status, 0);
  start(6, /not approved/);
  saveAssetList(save);
  save('06-vertical-slice', 'This scene has a pier.');
  start(7, /FALTA/);
  plan.skills['realistic-water'].use = false;
  store();
  start(6, /realistic-water/);
  plan.skills['realistic-water'].use = true;
  plan.skills['gameplay-feel'].artifact = 'missing.txt';
  store();
  start(6, /existing artifact/);
  save('03-scenes', 'Changed plans now include pedestrians.');
  start(6, /Design changed/);
});

test('a playtest must contain three distinct observations and follow-up', () => {
  const template = readFileSync('.claude/skills/playtest-qa/references/playtest-report.md', 'utf8');
  assert.ok(review('09-playtest', template));
  const players = [1, 2, 3].map(i => `## Person ${i}
- Machine and browser: PC Chrome
- Where they stopped: Pier ${i}
- What they did not understand: steering
- Tried again: yes`);
  const report = players.join('\n') + '\n## Smoke and bot\n- Bot notes (errors only, not fun): none\n## What changed\nImproved turn speed.';
  assert.equal(review('09-playtest', report), undefined);
  assert.ok(review('09-playtest', report.replace('Pier 3', 'Pier 2')));
});
