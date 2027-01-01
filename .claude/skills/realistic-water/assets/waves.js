import { uniform, vec3, positionLocal, sin, cos, transformNormalToView } from 'three/tsl';

// Horizontal XZ grid in metres. Attach to a standard or physical node material.
export function riverWaves(material) {
  const clock = uniform(0);
  const a = positionLocal.x.mul(3).add(positionLocal.z.mul(2)).sub(clock.mul(2));
  const b = positionLocal.z.mul(8).sub(positionLocal.x.mul(4)).sub(clock.mul(3.7));
  const height = sin(a).mul(0.036).add(sin(b).mul(0.012));
  const dx = cos(a).mul(0.108).sub(cos(b).mul(0.048));
  const dz = cos(a).mul(0.072).add(cos(b).mul(0.096));
  material.positionNode = positionLocal.add(vec3(0, height, 0));
  material.normalNode = transformNormalToView(vec3(dx.negate(), 1, dz.negate()).normalize());
  return { update(seconds) { clock.value = seconds; } };
}
