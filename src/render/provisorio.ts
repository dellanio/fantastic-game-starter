import * as THREE from 'three/webgpu';
import type { State } from '../sim/sim.ts';

/** Proof that simulation and picture talk to each other. The only place with shapes made in code: M1 deletes this file and puts .glb in its place. */
export function createProvisorio() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb0bf);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
  const sun = new THREE.DirectionalLight(0xffe2c0, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, far: 60 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6d6a66, roughness: 0.9 }));
  ground.receiveShadow = true;
  const player = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.2, 6, 16), new THREE.MeshStandardMaterial({ color: 0xc8c4bc, roughness: 0.7 }));
  player.castShadow = true;
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xbfd4e6, 0x4a4640, 1.2), ground, player);

  /** Draws between two simulation steps: `mix` 0 is `before`, 1 is `now`. It only reads the state. */
  const update = (before: State, now: State, mix: number) => {
    const x = THREE.MathUtils.lerp(before.player.x, now.player.x, mix), z = THREE.MathUtils.lerp(before.player.z, now.player.z, mix);
    player.position.set(x, 0.9, z);
    sun.position.set(x + 12, 14, z + 6);
    sun.target.position.copy(player.position);
    camera.position.set(x, 3.2, z + 6.5);
    camera.lookAt(x, 1.2, z);
  };
  return { scene, camera, update };
}
