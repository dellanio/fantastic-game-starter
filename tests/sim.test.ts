import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import RAPIER from '@dimforge/rapier3d-compat';
import { createRandom } from '../src/sim/random.ts';
import { createState, step, STEP } from '../src/sim/sim.ts';

test('a simulação não importa three, navegador nem desenho', () => {
  for (const file of readdirSync('src/sim').filter((f) => f.endsWith('.ts'))) {
    const code = readFileSync(`src/sim/${file}`, 'utf8');
    for (const [, from] of code.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) assert.match(from!, /^(\.\/|@dimforge\/rapier3d)/, `${file} importa ${from}`);
    assert.doesNotMatch(code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), /Math\.random|Date\.now|performance\./, `${file} usa relógio ou sorteio sem semente`);
  }
});

test('mesma entrada, mesmo resultado; diagonal não é mais rápida', () => {
  const play = (seed: number) => { const s = createState(), r = createRandom(seed); for (let i = 0; i < 600; i++) step(s, { x: r() * 2 - 1, z: r() * 2 - 1 }); return s; };
  assert.deepEqual(play(7), play(7));
  assert.notDeepEqual(play(7), play(8));
  const s = createState(); for (let i = 0; i < 1 / STEP; i++) step(s, { x: 1, z: 1 });
  assert.ok(Math.abs(Math.hypot(s.player.x, s.player.z) - 4) < 1e-9);
});

test('o Rapier roda sem navegador e repete o resultado', async () => {
  await RAPIER.init();
  const fall = () => {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = STEP;
    world.createCollider(RAPIER.ColliderDesc.cuboid(10, 0.5, 10).setTranslation(0, -0.5, 0));
    const ball = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 3, 0)); world.createCollider(RAPIER.ColliderDesc.ball(0.5), ball);
    for (let i = 0; i < 300; i++) world.step();
    const { y } = ball.translation(); world.free(); return y;
  };
  assert.ok(Math.abs(fall() - 0.5) < 0.01); assert.equal(fall(), fall());
});
