// The picture comes before the model: who makes it, what happens when nobody can, and what the comparison measures.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { FOLDER, buildPrompt, findTools, pictures, why } from '../.claude/skills/object-modeling/scripts/reference.mjs';
import { cells, overlap } from '../.claude/skills/object-modeling/scripts/compare.mjs';

const dir = mkdtempSync(join(tmpdir(), 'reference-test-')); after(() => rmSync(dir, { recursive: true, force: true }));
const SCRIPTS = resolve('.claude/skills/object-modeling/scripts');
const run = (script, args, env = {}) => { const r = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: dir, Path: dir, ...env } }); return { code: r.status, text: r.stdout + r.stderr }; };
const shape = (svg, w = 400, h = 400) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#dcdcdc"/>${svg}</svg>`)).png().toBuffer();

test('the prompt fixes the views, the size and the background, and a wrong view is refused', () => {
  const text = buildPrompt('old barrel', { size: '0.9 m tall' });
  for (const part of ['old barrel', '0.9 m tall', '2x2 grid', 'No text', 'NO_IMAGE_TOOL']) assert.ok(text.includes(part), part);
  assert.doesNotMatch(buildPrompt('street', { views: 'scene' }), /grid|light grey background/);
  assert.throws(() => buildPrompt('x', { views: 'nope' }), /--views/);
});

test('keys are reported as present and never shown', () => {
  const { model, image } = findTools({ PATH: dir, TRIPO_API_KEY: 'secret-value' });
  assert.equal(model.tripo, 'TRIPO_API_KEY is set'); assert.equal(model.meshy, ''); assert.deepEqual(image, { codex: '', agy: '' });
  const { text } = run('reference.mjs', ['--check'], { MESHY_API_KEY: 'secret-value' });
  assert.match(text, /ok +meshy +MESHY_API_KEY is set/); assert.doesNotMatch(text, /secret-value/);
});

test('without an image tool it stops and asks for a picture', () => {
  const r = run('reference.mjs', ['crate', 'old crate']);
  assert.equal(r.code, 1); assert.match(r.text, /codex: not on this machine[\s\S]*agy: not on this machine[\s\S]*--use/);
  assert.ok(!existsSync(join(dir, FOLDER, 'crate.json')));
  assert.equal(run('reference.mjs', ['../out', 'x']).code, 1);
});

test('the picture of the user wins, needs a yes, and a new one keeps the old', async () => {
  const photo = join(dir, 'photo.png'); writeFileSync(photo, await shape('<rect x="100" y="50" width="200" height="300" fill="#532"/>'));
  const read = () => JSON.parse(readFileSync(join(dir, FOLDER, 'cart.json'), 'utf8'));
  assert.equal(run('reference.mjs', ['cart', '--use', 'photo.png']).code, 0); assert.equal(read().approved, false);
  writeFileSync(join(dir, 'cart.glb'), 'x');
  assert.match(run('compare.mjs', ['cart.glb', 'cart']).text, /has not approved/);
  assert.equal(run('reference.mjs', ['cart', '--approve']).code, 0); assert.equal(read().approved, true);
  assert.match(run('reference.mjs', ['cart', '--use', 'photo.png']).text, /already exists/);
  assert.equal(run('reference.mjs', ['cart', '--use', 'photo.png', '--again']).code, 0); assert.equal(read().approved, false);
  assert.ok(readdirSync(join(dir, FOLDER)).includes('cart-old1.png'));
});

test('failures are explained in one line', () => {
  assert.equal(why('RESOURCE_EXHAUSTED: Individual quota reached. Resets in 72h43m41s.'), 'quota is over, back in 72h43m41s');
  assert.equal(why('codex\nNO_IMAGE_TOOL\n'), 'it has no image tool');
  // The request itself carries the word: an echo of it is not an answer.
  assert.doesNotMatch(why('reply exactly NO_IMAGE_TOOL. Picture: x\nsomething else broke'), /no image tool/);
});

test('small files and other formats are not taken for the picture', () => {
  const folder = join(dir, 'made'); mkdirSync(join(folder, 'deep'), { recursive: true });
  writeFileSync(join(folder, 'icon.png'), 'x'); writeFileSync(join(folder, 'notes.txt'), 'x'.repeat(20_000)); writeFileSync(join(folder, 'deep/real.png'), 'x'.repeat(20_000));
  assert.deepEqual(pictures(folder), [join(folder, 'deep', 'real.png')]); assert.deepEqual(pictures(join(dir, 'missing')), []);
});

test('the outline ignores position and scale and notices a different shape', async () => {
  const a = await shape('<rect x="100" y="50" width="200" height="300" fill="#532"/>'), b = await shape('<rect x="20" y="200" width="100" height="150" fill="#235"/>');
  const thin = await shape('<rect x="150" y="50" width="100" height="300" fill="#532"/>');
  assert.ok((await overlap(a, b)).same > 0.97);
  const o = await overlap(a, thin); assert.ok(o.same > 0.45 && o.same < 0.55, String(o.same));
  assert.equal(await overlap(a, await shape('')), null);
  const sheet = join(dir, 'sheet.png'); writeFileSync(sheet, await shape('<rect x="450" y="450" width="100" height="200" fill="#000"/>', 800, 800));
  const four = await cells(sheet); assert.equal(await overlap(four[0], a), null); assert.ok(Math.abs((await overlap(four[3], a)).reference - 0.5) < 0.02);
});

test('as a global plugin, away from the game, it starts and says which package is missing', () => {
  const plugin = join(dir, 'plugin'), game = join(dir, 'game'); cpSync(SCRIPTS, plugin, { recursive: true }); mkdirSync(join(game, FOLDER), { recursive: true });
  writeFileSync(join(game, FOLDER, 'cart.json'), JSON.stringify({ file: 'cart.png', views: 'object', size: '', origin: 'given by the user', approved: true })); writeFileSync(join(game, 'cart.glb'), 'x');
  const compare = () => spawnSync(process.execPath, [join(plugin, 'compare.mjs'), 'cart.glb', 'cart'], { cwd: game, encoding: 'utf8', env: { ...process.env, PATH: dir, Path: dir, PROGRAMFILES: dir, BLENDER: '' } }).stderr;
  assert.match(compare(), /npm install --save-dev sharp/);
  mkdirSync(join(game, 'node_modules/sharp'), { recursive: true }); writeFileSync(join(game, 'node_modules/sharp/index.js'), 'module.exports = () => {}');
  assert.doesNotMatch(compare(), /sharp/);
});
