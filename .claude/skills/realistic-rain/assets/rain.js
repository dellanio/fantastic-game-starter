import {
  Group, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, RingGeometry, DoubleSide
} from 'three/webgpu';

// Fixed world patch facing the -Z viewing direction. Ground and roof heights are local metres.
export function createRain({ seed = 21, width = 12, top = 7, wind = 0.9,
  surfaceAt = () => 0, puddleAt = () => false,
  bands = [[0, 4, 170, 0.45, 12, 0.36], [4, 12, 580, 0.32, 10, 0.25], [12, 28, 1350, 0.21, 9, 0.17]]
} = {}) {
  const group = new Group(), pose = new Object3D();
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  function batch(geometry, count, opacity) {
    const material = new MeshBasicMaterial({
      color: 0xbad6e8, transparent: true, opacity, depthWrite: false, side: DoubleSide
    });
    material.forceSinglePass = true;
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  const layers = bands.map(([near, far, count, streak, speed, opacity]) => {
    const mesh = batch(new PlaneGeometry(1, 1), count, opacity);
    const drops = Array.from({ length: count }, () => {
      const x = (random() - 0.5) * width, z = -near - random() * (far - near);
      const floor = surfaceAt(x,z);
      return { x, z, floor, phase: random(), speed: speed * (0.85 + random() * 0.3),
        length: streak * (0.65 + random() * 0.7), rank: random(), wet: puddleAt(x,z) };
    });
    return { mesh, drops };
  });
  const rings = batch(new RingGeometry(0.89, 1, 16), 128, 0.32);
  function update(seconds, intensity = 1, drift = wind) {
    let hits = 0;
    for (const { mesh, drops } of layers) {
      let visible = 0;
      for (const d of drops) {
        if (d.rank >= intensity || d.floor >= top) continue;
        const travel = (top - d.floor) / d.speed;
        const cycle = travel + 0.16;
        const age = ((seconds + d.phase * cycle) % cycle + cycle) % cycle;
        if (age >= travel) {
          if (!d.wet || hits >= 128) continue;
          pose.position.set(d.x, d.floor + 0.008, d.z);
          pose.rotation.set(-Math.PI / 2, 0, 0);
          pose.scale.setScalar(0.018 + (age - travel) * 0.65);
          pose.updateMatrix();
          rings.setMatrixAt(hits++, pose.matrix);
          continue;
        }
        const remaining = travel - age;
        const len = Math.min(d.length, age * d.speed);
        const y = d.floor + remaining * d.speed;
        const x = d.x - drift * remaining;
        if (surfaceAt(x,d.z) > y || surfaceAt(x - drift * len / d.speed,d.z) > y + len) continue;
        pose.position.set(x - drift * len / (2 * d.speed), y + len / 2, d.z);
        pose.rotation.set(0, 0, Math.atan2(drift, d.speed));
        pose.scale.set(0.016, len * Math.hypot(1, drift / d.speed), 1);
        pose.updateMatrix();
        mesh.setMatrixAt(visible++, pose.matrix);
      }
      mesh.count = visible;
      mesh.instanceMatrix.needsUpdate = true;
    }
    rings.count = hits;
    rings.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { group, update, dispose() {
    group.removeFromParent();
    for (const mesh of group.children) {
      mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose();
    }
    group.clear();
  } };
}
