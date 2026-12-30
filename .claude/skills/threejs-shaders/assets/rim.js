import { Color, MeshStandardNodeMaterial } from 'three/webgpu';
import { Fn, materialEmissive, normalView, positionViewDirection, uniform } from 'three/tsl';

export function makeRim(parameters) {
  const material = new MeshStandardNodeMaterial(parameters);
  const tint = uniform(new Color(0x77ccff));
  const power = uniform(0);
  const edge = Fn(() => {
    const facing = normalView.dot(positionViewDirection).clamp(0, 1);
    return facing.oneMinus().pow(3).mul(power);
  });
  material.emissiveNode = materialEmissive.add(tint.mul(edge()));
  return { material, power };
}
