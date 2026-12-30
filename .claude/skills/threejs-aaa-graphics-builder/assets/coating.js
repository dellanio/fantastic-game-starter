import { MeshPhysicalNodeMaterial } from 'three/webgpu';
import { materialColor, materialRoughness, mix, uniform } from 'three/tsl';

/**
 * A clear film over a porous painted surface. Supply existing PBR parameters
 * including maps. The caller owns the textures and disposes the material.
 * @param {import('three/webgpu').MeshPhysicalNodeMaterialParameters} [parameters]
 * @param {number} [initial] coverage from 0 (bare) to 1 (fully coated)
 */
export function createCoating(parameters = {}, initial = 1) {
  const material = new MeshPhysicalNodeMaterial(parameters);
  const amount = uniform(initial);
  const film = amount.clamp(0, 1);
  material.colorNode = materialColor.rgb.mul(mix(1, 0.72, film));
  material.roughnessNode = materialRoughness.mul(mix(1, 0.55, film)).clamp(0.04, 1);
  material.clearcoatNode = film;
  material.clearcoatRoughnessNode = mix(0.35, 0.08, film);
  return { material, amount };
}
