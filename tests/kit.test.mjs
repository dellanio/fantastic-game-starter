// Provas do starter: nada visível se perde em silêncio, o peso nunca reprova e a lista de modelos para quando falta algo.
import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { after, test } from 'node:test';
import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp';
import { SKILLS, checkSkill } from '../.claude/tools/lib/rules.mjs';
const dir = mkdtempSync(join(tmpdir(), 'kit-')); after(() => rmSync(dir, { recursive: true }));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const run = (...a) => { const r = spawnSync('node', a, { encoding: 'utf8' }); return { code: r.status, text: r.stdout + r.stderr }; };

/** Faixa de `length` metros com ondulação de 3 cm e, se pedido, textura quadrada de `pixels`. */
async function strip(file, length, pixels) {
  const doc = new Document(), b = doc.createBuffer(), N = 200, pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) { pos.push(i / N * length, Math.sin(i / 5) * .03, j * 3); nor.push(0, 1, 0); uv.push(i / N, j); }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(b), m = doc.createMaterial('piso').setRoughnessFactor(.8).setMetallicFactor(0);
  if (pixels) m.setBaseColorTexture(doc.createTexture('cor').setMimeType('image/png').setImage(await sharp(Buffer.from(Array.from({ length: pixels * pixels * 3 }, (_, i) => (i * 7) % 251)), { raw: { width: pixels, height: pixels, channels: 3 } }).png().toBuffer()));
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nor))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv))).setIndices(acc('SCALAR', new Uint16Array(idx))).setMaterial(m);
  doc.createScene().addChild(doc.createNode('faixa').setMesh(doc.createMesh('faixa').addPrimitive(p)).addChild(doc.createNode('encaixe_vazio'))); await io.write(file, doc);
}
/** Alturas no mundo, do menor para o maior. */
async function heights(file) {
  const node = (await io.read(file)).getRoot().listNodes().find((n) => n.getMesh()), m = node.getWorldMatrix(), a = node.getMesh().listPrimitives()[0].getAttribute('POSITION');
  return Array.from({ length: a.getCount() }, (_, i) => { const [x, y, z] = a.getElement(i, []); return m[1] * x + m[5] * y + m[9] * z + m[13]; }).sort((p, q) => p - q);
}

for (const length of [2, 2000]) test(`pack.mjs preserva a ondulação de 3 cm em ${length} m`, async () => {
  const a = join(dir, `${length}.glb`), b = join(dir, `${length}-pack.glb`); await strip(a, length);
  assert.equal(run('tools/kit/pack.mjs', a, b).code, 0);
  const h = await heights(a), k = await heights(b); h.forEach((y, i) => assert.ok(Math.abs(y - k[i]) < 1e-4, `${y} virou ${k[i]}`));
  const root = (await io.read(b)).getRoot(); assert.ok(root.listNodes().some((n) => n.getName() === 'encaixe_vazio'), 'perdeu o nó vazio'); assert.ok(root.listMeshes()[0].listPrimitives()[0].getAttribute('TEXCOORD_0'), 'perdeu as coordenadas de textura');
});

test('pack.mjs mantém o tamanho da textura e avisa quando mandam reduzir', async () => {
  const a = join(dir, 'tex.glb'), b = join(dir, 'tex-pack.glb'); await strip(a, 2, 1280);
  assert.match(run('tools/kit/pack.mjs', a, b).text, /cor 1280x1280/); assert.deepEqual((await io.read(b)).getRoot().listTextures()[0].getSize(), [1280, 1280]);
  assert.match(run('tools/kit/pack.mjs', a, b, '--max', '256').text, /REDUCED from 1280x1280/);
});

test('peso só informa: 60 MB não reprova', () => {
  const d = join(dir, 'peso'); mkdirSync(d); writeFileSync(join(d, 'grande.glb'), Buffer.alloc(60e6));
  const r = run('.claude/skills/light-assets/scripts/weigh.mjs', d); assert.equal(r.code, 0); assert.match(r.text, /60\.00 MB.*grande\.glb/);
});

test('lista de modelos: PARE quando falta arquivo, licença ou OK para gastar', async () => {
  const d = join(dir, 'modelos'), l = join(dir, '05-assets.md'); mkdirSync(d); await strip(join(d, 'a.glb'), 2);
  const list = (...rows) => { writeFileSync(l, ['| Arquivo | Licença | Custo | OK |', '| --- | --- | --- | --- |', ...rows].join('\n')); return run('tools/kit/assets.mjs', l, d); };
  const good = list('| a.glb | CC0 | 0 | |'); assert.equal(good.code, 0, good.text); assert.match(good.text, /Tudo presente/);
  for (const [row, why] of [['| b.glb | CC0 | 0 | |', /FALTA o arquivo/], ['| a.glb | | 0 | |', /sem licença/], ['| a.glb | própria | US$ 5 | |', /sem o OK/], ['| a.glb | CC0 | | |', /não informado/]]) { const r = list(row); assert.equal(r.code, 1); assert.match(r.text, why); }
  assert.equal(list('| a.glb | própria | US$ 5 | sim |').code, 0); assert.equal(list().code, 1);
});

test('a primeira cena reutiliza a malha e restaura o material ao liberar o piso', async () => {
  const { Mesh, PlaneGeometry, Scene } = await import('three/webgpu');
  const { createWetFloor } = await import('../.claude/skills/water-wet-surfaces/assets/wet-floor.js');
  const scene = new Scene();
  const surface = new Mesh(new PlaneGeometry(4, 4).rotateX(-Math.PI / 2));
  const original = surface.material;
  scene.add(surface);
  const floor = createWetFloor({ surface, width: 4, depth: 4 });
  assert.equal(floor.mesh, surface);
  assert.notEqual(surface.material, original);
  floor.dispose();
  assert.equal(surface.material, original);
  assert.equal(surface.parent, scene);
  assert.equal(surface.children.length, 0);
});

test('assets por marco exigem procedência, créditos e CC0 para áudio', async () => {
  const cwd = join(dir, 'campanha');
  mkdirSync(join(cwd, 'docs/game'), { recursive: true });
  mkdirSync(join(cwd, 'public/models'), { recursive: true });
  mkdirSync(join(cwd, 'public/audio/passos'), { recursive: true });
  const assets = (...args) => spawnSync(process.execPath, [join(process.cwd(), 'tools/kit/assets.mjs'), ...args], { cwd, encoding: 'utf8' });
  const list = (owner, scene = 'sim') => writeFileSync(join(cwd, 'docs/game/05-assets.md'), [
    '| Arquivo | Origem | Autor | Licença | Custo | OK | Primeira cena |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    `| a.glb | original | ${owner} | CC0 | 0 | | ${scene} |`,
    '| b.glb | original | artista | CC0 | 0 | | depois |',
  ].join('\n'));
  const credits = (license) => writeFileSync(join(cwd, 'CREDITS.md'), [
    '| Arquivo | Origem | Autor | Licença |',
    '| --- | --- | --- | --- |',
    '| public/models/a.glb | original | artista | CC0 |',
    `| public/audio/passos/a.ogg | biblioteca | artista | ${license} |`,
  ].join('\n'));
  list('');
  assert.match(assets('--plan').stderr, /sem autor/);
  list('artista', 'depois');
  assert.match(assets('--plan').stderr, /primeira cena/);
  list('artista');
  assert.equal(assets('--plan').status, 0);
  await strip(join(cwd, 'public/models/a.glb'), 2);
  writeFileSync(join(cwd, 'public/audio/passos/a.ogg'), 'fixture');
  assert.match(assets('--first-scene').stderr, /sem crédito/);
  credits('CC-BY');
  assert.match(assets('--first-scene').stderr, /deve ser CC0/);
  credits('CC0');
  assert.equal(assets('--first-scene').status, 0);
  assert.match(assets().stderr, /b.glb.*FALTA/);
});

test('skills inteiras, sem limite de peso nem corte automático', () => {
  for (const name of SKILLS) {
    const root = join('.claude/skills', name);
    const files = Object.fromEntries(
      readdirSync(root, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => {
          const path = join(entry.parentPath, entry.name);
          return [path.slice(root.length + 1).replaceAll('\\', '/'), readFileSync(path, 'utf8')];
        }),
    );
    assert.deepEqual(checkSkill(name, files), []);
    for (const [f, text] of Object.entries(files)) assert.doesNotMatch(text, /\b25 ?MB|300 draws|firstSceneMB|performance-budget|wanted \/ 4|resolutionScale = 0\.5 }/, `${name}/${f}`);
  }
});
