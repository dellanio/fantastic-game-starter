import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Object3D, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { createViewmodel, fitWeapon, muzzleWorld } from '../.claude/skills/first-person-weapons/assets/viewmodel.js';

const near = (a, b, e, why) => assert.ok(Math.abs(a - b) <= e, `${why}: ${a} and ${b}`);
const play = (hz, seconds, input = {}, setup = () => {}) => {
  const v = createViewmodel({ hip: [0, 0, 0], aim: [0, 1, 0] }); setup(v);
  const list = []; for (let i = 1; i <= seconds * hz; i++) list.push(v.update({ dt: 1 / hz, ...(typeof input === 'function' ? input(i / hz) : input) }));
  return list;
};

test('a shot peaks fast, returns to its place and is equal at any frame rate', () => {
  const shot = play(240, 1, {}, v => v.fire()), back = shot.map(p => p.position[2]), top = Math.max(...back);
  near(top, 0.045, 1e-6, 'peak');
  assert.ok((back.indexOf(top) + 1) / 240 <= 0.05, 'slow peak');
  near(back.at(-1), 0, 1e-4, 'return');
  for (const hz of [30, 60, 120]) near(play(hz, 0.1, {}, v => v.fire()).at(-1).position[2], back[23], 1e-9, hz + ' Hz');
  const auto = play(240, 1, {}, v => { for (let i = 0; i < 50; i++) v.fire(); });
  assert.ok(Math.max(...auto.map(p => p.position[2])) < 0.045 * 1.9, 'automatic fire has no ceiling');
});

test('steps follow the ground, aiming is steady and reduced motion keeps the camera still', () => {
  const walk = t => ({ distance: t * 3, speed: 3 });
  const wall = play(60, 1, { distance: 0.3, speed: 0 });
  near(wall.at(-1).position[0], wall.at(-2).position[0], 1e-9, 'bob against a wall');
  const side = l => Math.max(...l.slice(60).map(p => Math.abs(p.position[0])));
  assert.ok(side(play(60, 2, walk)) > 0.004);
  assert.ok(side(play(60, 2, t => ({ ...walk(t), aiming: true }))) < 0.002);
  assert.equal(play(60, 2, walk).at(-1).step, 8);
  const still = play(60, 1, t => ({ ...walk(t), motion: 0 }), v => v.fire());
  assert.ok(still.every(p => p.camera.every(a => Math.abs(a) < 1e-12)) && still.some(p => p.position[2] > 0.01));
  assert.equal(play(60, 0.5, { aiming: true }).at(-1).position[1], 1);
});

test('the small weapon keeps its place on the screen and the muzzle its distance', () => {
  const camera = new PerspectiveCamera(75, 16 / 9, 0.01, 100), root = new Group(), muzzle = new Object3D(), local = new Vector3(0.1, -0.05, -0.8);
  camera.position.set(3, 1.6, 2); camera.rotation.set(0.2, 0.7, 0); camera.add(root); root.add(muzzle); muzzle.position.copy(local);
  fitWeapon(root, camera, 50, 0.25); camera.updateMatrixWorld(true);
  const small = muzzle.getWorldPosition(new Vector3()).project(camera), full = muzzleWorld(local, camera, 50);
  near(full.distanceTo(camera.position) / muzzle.getWorldPosition(new Vector3()).distanceTo(camera.position), 4, 1e-6, 'distance');
  const p = full.project(camera);
  near(p.x, small.x, 1e-6, 'x'); near(p.y, small.y, 1e-6, 'y');
  const weapon = new PerspectiveCamera(50, 16 / 9, 0.01, 100); weapon.updateMatrixWorld();
  near(local.clone().project(weapon).y, p.y, 1e-6, 'field of view');
});
