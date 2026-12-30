import { MeshStandardNodeMaterial } from 'three/webgpu';
import { materialColor, materialRoughness, mix, normalWorldGeometry, uniform } from 'three/tsl';

export function makeStone(parameters) {
  const material = new MeshStandardNodeMaterial(parameters);
  const wetness = uniform(0);
  const up = normalWorldGeometry.y.clamp(0, 1);
  const coverage = wetness.clamp(0, 1).mul(up);
  material.colorNode = materialColor.rgb.mul(mix(1, 0.7, coverage));
  material.roughnessNode = materialRoughness.mul(mix(1, 0.4, coverage)).clamp(0.04, 1);
  return { material, wetness };
}
