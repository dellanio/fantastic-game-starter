// Nunca roda: `npm run typecheck` lê este arquivo para garantir que os módulos das skills entram num projeto TypeScript.
import type { AnimationClip, DataTexture, Object3D, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { createFinalImage, createSun, sunDirectionFromSky } from '../.claude/skills/lighting-final-image/assets/final-image.js';
import { bakeClips, createCrowd } from '../.claude/skills/realistic-humans/assets/crowd.js';
import { createWetFloor } from '../.claude/skills/water-wet-surfaces/assets/wet-floor.js';
import { createCoating } from '../.claude/skills/threejs-aaa-graphics-builder/assets/coating.js';
import { createImpact } from '../.claude/skills/threejs-aaa-vfx-builder/assets/impact.js';
import { createProgress, createSave } from '../.claude/skills/game-progression/assets/progress.js';
import { createGovernor, createQuality, startLevel, warmUp } from '../.claude/skills/performance-mobile/assets/quality.js';
import { createSettings } from '../.claude/skills/realistic-hud/assets/settings.js';
import { createBindings, createGamepad } from '../.claude/skills/realistic-hud/assets/controls.js';
import { createViewmodel, fitWeapon, muzzleWorld } from '../.claude/skills/first-person-weapons/assets/viewmodel.js';
import { createBrokenGlass } from '../.claude/skills/glass/assets/mirror.js';
import { arrangeBottles, createBottleShelf } from '../.claude/skills/glass/assets/shelf.js';
import { makeSurface } from '../.claude/skills/threejs-materials/assets/surfaces.js';

export function saloon(scene: Scene, camera: PerspectiveCamera, map: DataTexture, weapon: Object3D) {
  const view = createViewmodel({ kick: 0.05 });
  view.fire();
  weapon.position.fromArray(view.update({ dt: 1 / 60, aiming: true }).position);
  fitWeapon(weapon, camera, 50);
  muzzleWorld(weapon.position, camera, 50);
  const mirror = createBrokenGlass({ width: 2, height: 1, dirtMap: map });
  mirror.setHits([{ u: 0.5, v: 0.5 }]);
  const shelf = createBottleShelf(arrangeBottles({ width: 2 }));
  shelf.take(0);
  const wood = makeSurface('wood', { map, aoMap: map }, { repeat: 2 });
  wood.wear.value = 1;
  scene.add(mirror.mesh, shelf.group);
}

export async function jogo(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, storage: Storage) {
  const progress = createProgress([{ id: 'pier', cost: 0, goals: [{ id: 'finish', text: 'Finish', met: (r) => r.won }] }]);
  const save = createSave({ storage, key: 'save', progress });
  save.write(progress.record(save.load().data, 'pier', { won: true }).data);
  const settings = createSettings({ music: { group: 'Sound', label: 'Music', effect: 'Volume', default: 0.7, min: 0, max: 1 } }, { storage });
  settings.set('music', 0.5);
  createBindings({ jump: ['Space'] }).rebind('jump', 'KeyJ');
  const pad = createGamepad({ buttons: { jump: 0 } }).read();
  const quality = createQuality({ apply: (flags) => { scene.visible = flags.foliage > 0; } });
  quality.set(startLevel({ saved: undefined, touch: false, width: 1920, height: 1080 }));
  const level = createGovernor({ level: quality.level, target: 1000 / 60 }).update(16);
  if (level) quality.set(level);
  await warmUp({ renderer, scene, camera });
  return pad.x;
}

export function usa(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, sky: DataTexture, person: Object3D, clips: AnimationClip[]) {
  const floor = createWetFloor({ width: 10, depth: 10 }), sun = createSun({ camera, scene, direction: sunDirectionFromSky(sky) });
  const crowd = createCrowd({ renderer, variants: [bakeClips(person, clips)], count: 64 });
  crowd.setAgent(0, { x: 0, z: 0, yaw: 0, clip: 'walk', speed: 1.2 });
  const coating = createCoating({ color: 0x17365f, roughness: 0.6 });
  coating.amount.value = 0.5;
  const impact = createImpact();
  impact.trigger(0, 0.5, 0.5);
  impact.update(0.1);
  return createFinalImage({ renderer, scene, camera, sun, floor, effect: impact.distort });
}
