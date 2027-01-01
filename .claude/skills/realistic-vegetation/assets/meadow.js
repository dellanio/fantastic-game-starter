import { DoubleSide, InstancedMesh, MeshStandardNodeMaterial, Object3D, PlaneGeometry, Color } from 'three/webgpu';
import { positionLocal, uniform, sin, vec3, attribute } from 'three/tsl';
import { InstancedBufferAttribute } from 'three/webgpu';

// World-aligned patch. Supply a height sampler and a habitat mask in patch coordinates.
export function createMeadow({ count = 2900, seed = 42, size = 4, height = () => 0, habitat = () => true } = {}) {
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const geo = new PlaneGeometry(0.032, 1, 1, 4).translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (1 - pos.getY(i)));
  const phases = new Float32Array(count);
  geo.setAttribute('gustPhase', new InstancedBufferAttribute(phases, 1));
  const mat = new MeshStandardNodeMaterial({ side: DoubleSide, roughness: 0.86 });
  const clock = uniform(0), breeze = uniform(1);
  const bend = sin(clock.mul(2).add(attribute('gustPhase', 'float'))).mul(0.07).add(0.08);
  mat.positionNode = positionLocal.add(vec3(bend.mul(breeze).mul(positionLocal.y.pow(2)), 0, 0));
  const mesh = new InstancedMesh(geo, mat, count);
  const transform = new Object3D();
  let n = 0;
  for (let i = 0; i < count; i++) {
    const x = (random() - 0.5) * size, z = (random() - 0.5) * size;
    if (!habitat(x, z)) continue;
    transform.position.set(x, height(x,z), z);
    transform.rotation.y = random() * Math.PI * 2;
    transform.scale.y = 0.11 + random() * 0.28;
    transform.updateMatrix();
    phases[n] = x * 1.7 + z * 0.6 + random() * 0.5;
    mesh.setMatrixAt(n, transform.matrix);
    mesh.setColorAt(n++, new Color().setHSL(0.22 + random() * 0.06, 0.56, 0.16 + random() * 0.18));
  }
  mesh.count = n;
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius += 0.5;
  return { mesh, update(seconds, strength = 1) { clock.value = seconds; breeze.value = strength; },
    dispose() { mesh.removeFromParent(); mesh.dispose(); geo.dispose(); mat.dispose(); } };
}
