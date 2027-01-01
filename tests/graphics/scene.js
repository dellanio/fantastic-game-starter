// Exercise the modules shipped with the skills, outside the production bundle.
import * as THREE from 'three/webgpu';
import { createRenderer } from '../../src/render/renderer.ts';
import { createSun, createFinalImage } from '../../.claude/skills/lighting-final-image/assets/final-image.js';
import { createWetFloor } from '../../.claude/skills/water-wet-surfaces/assets/wet-floor.js';
import { bakeClips, createCrowd } from '../../.claude/skills/realistic-humans/assets/crowd.js';
import { createCoating } from '../../.claude/skills/threejs-aaa-graphics-builder/assets/coating.js';
import { createImpact } from '../../.claude/skills/threejs-aaa-vfx-builder/assets/impact.js';
import { makeStone } from '../../.claude/skills/threejs-materials/assets/stone.js';
import { makeRim } from '../../.claude/skills/threejs-shaders/assets/rim.js';
import { lightEnvironment } from '../../.claude/skills/threejs-lighting/assets/environment.js';
import { makePicture } from '../../.claude/skills/threejs-postprocessing/assets/picture.js';

import { createRain } from '../../.claude/skills/realistic-rain/assets/rain.js';
import { createFire } from '../../.claude/skills/realistic-fire/assets/fireyjs/fire.js';
import { createMeadow } from '../../.claude/skills/realistic-vegetation/assets/meadow.js';
import { ultraWater } from '../../.claude/skills/realistic-water/assets/ultra-water.js';

const renderer = await createRenderer(document.querySelector('#view'));
renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x99bbdd);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 35);
camera.position.set(1, 2, 5);
camera.lookAt(0, 0.6, 0);
const floor = createWetFloor({ width: 14, depth: 14, puddles: 0.45 });
scene.add(floor.mesh);
const sun = createSun({ camera, scene, direction: new THREE.Vector3(1, 2, 1), shadowDistance: 18, mapSize: 256 });
const actor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5).translate(0, 0.5, 0),
  new THREE.MeshStandardMaterial({ color: 0x6a3410, emissive: 0xffbb44, emissiveIntensity: 4 }));
const clip = new THREE.AnimationClip('test', 1, [new THREE.NumberKeyframeTrack('.position[y]', [0, 0.5, 1], [0, 0.2, 0])]);
const crowd = createCrowd({ renderer, variants: [bakeClips(actor, [clip])], count: 4 });
for (let i = 0; i < crowd.count; i++) crowd.setAgent(i, { x: i - 1.5, z: i % 2 });
scene.add(crowd.group);
const coating = createCoating({ color: 0x17365f, roughness: 0.6 });
const hero = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), coating.material);
hero.position.set(0.3, 0.65, 1.4);
hero.castShadow = true;
scene.add(hero);
const impact = createImpact();
const image = createFinalImage({ renderer, camera, scene, floor, sun, effect: impact.distort });
impact.trigger(0, 0.5, 0.5);

// Hold pose, exposure and camera fixed. Only the requested uniforms may change.
window.drawTestFrame = async (time, coat) => {
  coating.amount.value = coat;
  impact.update(time);
  for (let i = 0; i < 3; i++) {
    await new Promise(requestAnimationFrame);
    crowd.update(0);
    image.render();
  }
  await new Promise(requestAnimationFrame);
  return { mode: crowd.mode, count: crowd.count };
};
await window.drawTestFrame(1, 0);

// Exercise the standalone recipes with a small, deterministic environment.
let examples;
window.drawExamples = async (wetness, power) => {
  if (!examples) {
    const sky = new THREE.DataTexture(new Uint8Array(64 * 32 * 4).fill(175), 64, 32);
    sky.needsUpdate = true;
    const world = new THREE.Scene();
    lightEnvironment(renderer, world, sky);
    const stone = makeStone({ color: 0x887766, roughness: 0.85 });
    const rim = makeRim({ color: 0x17365f, roughness: 0.42 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), stone.material);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.8), rim.material);
    orb.position.y = 0.8;
    world.add(ground, orb);
    examples = { picture: makePicture(renderer, world, camera), stone, rim };
  }
  examples.stone.wetness.value = wetness;
  examples.rim.power.value = power;
  for (let i = 0; i < 3; i++) {
    await new Promise(requestAnimationFrame);
    examples.picture.render();
  }
  await new Promise(requestAnimationFrame);
};

import { breakableBottle } from '../../.claude/skills/glass/assets/bottle.js';
import { crackedScreen } from '../../.claude/skills/glass/assets/screen.js';
const bottle = breakableBottle();
bottle.group.scale.setScalar(7);
const source = document.createElement('canvas');
const target = document.createElement('canvas');
source.width = target.width = 512;
source.height = target.height = 512;
const ctx = source.getContext('2d');
for (let i=0; i<16; i++) {
  ctx.fillStyle = i%2 ? '#345780' : '#b0ccdf';
  ctx.fillRect(i*32,0,32,512);
}
const sheet = new THREE.CanvasTexture(target);
const pane = new THREE.Mesh(new THREE.PlaneGeometry(4,3), new THREE.MeshBasicMaterial({map:sheet}));
pane.position.y = .65;
const nature = new THREE.Scene();
nature.background = new THREE.Color(0x182535);
const rain = createRain({ width: 8, top: 5, puddleAt: x => x < 0, surfaceAt: x => x > 1 ? 1.2 : 0 });
rain.group.position.z = 3;
nature.add(rain.group);
const flame = await createFire({renderer, preset: 'campfire', seed: 43});
flame.object.scale.setScalar(1.3);
const grass = createMeadow();
const river = new THREE.Mesh(new THREE.PlaneGeometry(6, 5, 80, 70).rotateX(-Math.PI/2),
  new THREE.MeshStandardNodeMaterial({ color: 0x176699, roughness: 0.24 }));
const waves = ultraWater(river.material);
const key = new THREE.DirectionalLight(0xfff3de, 3);
key.position.set(2, 3, 1);
nature.add(bottle.group, pane, key, new THREE.HemisphereLight(), flame.object, grass.mesh, river);
window.drawNature = async (kind, seconds) => {
  bottle.group.visible = kind === 'bottle';
  if (bottle.group.visible) bottle.update((seconds-.3)*.22);
  pane.visible = kind === 'cracks';
  if (pane.visible) {
    crackedScreen(512,512, seconds < 1 ? [] : [{u:.4,v:.5,seed:12}])(target.getContext('2d'),source);
    sheet.needsUpdate = true;
  }
  rain.group.visible = kind === 'rain';
  if (rain.group.visible) rain.update(seconds);
  flame.object.visible = kind === 'fire';
  grass.mesh.visible = kind === 'grass';
  river.visible = kind === 'water';
  if (flame.object.visible) flame.update(seconds);
  grass.update(seconds);
  waves.update(seconds);
  renderer.render(nature, camera);
  await new Promise(requestAnimationFrame);
};
import { createQuality, warmUp } from '../../.claude/skills/performance-mobile/assets/quality.js';
let lab;
window.drawQuality = async (level) => {
  if (!lab) {
    const world = new THREE.Scene(), light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(3, 5, 2); light.castShadow = true; light.shadow.mapSize.set(4096, 4096);
    Object.assign(light.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 15 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial());
    plane.receiveShadow = true;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6), new THREE.MeshStandardMaterial({ color: 0x885533 }));
    ball.position.y = 0.8; ball.castShadow = true;
    const spark = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardNodeMaterial({ color: 0xff2200 }));
    spark.visible = false; spark.position.x = 2;
    world.add(light, new THREE.HemisphereLight(), plane, ball, spark);
    await warmUp({ renderer, scene: world, camera });
    lab = { world, light, spark, quality: createQuality({ lights: [light] }) };
  }
  lab.quality.set(level);
  renderer.render(lab.world, camera);
  await new Promise(requestAnimationFrame);
  return { map: lab.light.shadow.map.width, hidden: !lab.spark.visible };
};
import { createBrokenGlass } from '../../.claude/skills/glass/assets/mirror.js';
import { arrangeBottles, createBottleShelf } from '../../.claude/skills/glass/assets/shelf.js';
import { makeSurface, SURFACES } from '../../.claude/skills/threejs-materials/assets/surfaces.js';
let bar;
window.drawBar = async ({ hits = [], wear = 0, backlight = 0.35, lamp = 12, view = 'all' } = {}) => {
  if (!bar) {
    const world = new THREE.Scene(); world.background = new THREE.Color(0x0c0806);
    const light = new THREE.PointLight(0xffb066, 12); light.position.set(0.6, 2.3, 1.8);
    const ambient = new THREE.HemisphereLight(0xffd9b0, 0x1a0f08, 0.5);
    const glass = createBrokenGlass({ width: 2.6, height: 1.1 }); glass.mesh.position.set(0, 1.75, -1);
    const shelf = createBottleShelf(arrangeBottles({ width: 2.4, seed: 4 })); shelf.group.position.set(0, 0.85, -0.75);
    const samples = Object.keys(SURFACES).map((kind, i) => {
      const geometry = new THREE.SphereGeometry(0.19, 48, 32), edge = new Float32Array(geometry.attributes.position.count);
      for (let k = 0; k < edge.length; k++) edge[k] = Math.max(0, geometry.attributes.normal.getY(k));
      geometry.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
      const surface = makeSurface(kind, { color: { wood: 0x5a2f16, rock: 0x77706a, leather: 0x3b2114, fabric: 0x3e4a63 }[kind] }, { wearAttribute: 'edge', patch: 0.25 });
      const ball = new THREE.Mesh(geometry, surface.material); ball.position.set(-1.15 + i * 0.46, 0.35, 0.4); world.add(ball);
      return { ball, surface };
    });
    // Something to see in the mirror, behind the camera line.
    for (let i = 0; i < 9; i++) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3, 0.12), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xc07030 : 0x406080 })); post.position.set(-2.4 + i * 0.6, 1.5, 3.2); world.add(post); }
    world.add(light, ambient, glass.mesh, shelf.group);
    const eye = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 30); eye.position.set(0, 1.25, 2.6); eye.lookAt(0, 1.15, -1);
    bar = { world, light, ambient, glass, shelf, samples, eye };
  }
  bar.glass.setHits(hits); bar.light.intensity = lamp; bar.ambient.intensity = lamp ? 0.5 : 0; bar.shelf.backlight.value = backlight;
  for (const { ball, surface } of bar.samples) { surface.wear.value = wear; ball.visible = view !== 'glass'; }
  bar.eye.aspect = innerWidth / innerHeight; bar.eye.updateProjectionMatrix();
  for (let i = 0; i < 2; i++) { renderer.render(bar.world, bar.eye); await new Promise(requestAnimationFrame); }
};
document.body.dataset.ready = '';
