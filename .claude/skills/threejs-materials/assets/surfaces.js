// Photographed maps plus what a photo repeated on a wall lacks: large variation, dirt in the gaps and wear where things touch.
import { Color, MeshPhysicalNodeMaterial, RepeatWrapping } from 'three/webgpu';
import { attribute, float, hash, instanceIndex, materialColor, materialMetalness, materialRoughness, mix, mx_noise_float, positionWorld, texture, uniform, uv, vec3 } from 'three/tsl';

/** rough: [worn, untouched]. bare: colour and metalness under the finish. Starting points: compare with the reference. */
export const SURFACES = {
  wood: { rough: [0.42, 0.82], variation: 0.22, bare: 0xa9805a, dirt: 0.55 },
  rock: { rough: [0.7, 0.95], variation: 0.28, bare: 0xb5aca0, dirt: 0.5 },
  leather: { rough: [0.32, 0.68], variation: 0.14, bare: 0x8a5c3a, dirt: 0.45 },
  fabric: { rough: [0.78, 0.95], variation: 0.1, bare: 0xc8beac, dirt: 0.35, sheen: 0.35 },
  steel: { rough: [0.2, 0.5], variation: 0.08, bare: 0xc4c6c8, metal: 1, dirt: 0.5 },
  bluedSteel: { rough: [0.24, 0.42], variation: 0.06, bare: 0xb9bcc0, metal: 1, color: 0x3c424c, dirt: 0.5 },
};

/**
 * @param {keyof typeof SURFACES} kind
 * @param {{ map?: any, normalMap?: any, roughnessMap?: any, metalnessMap?: any, aoMap?: any, wearMap?: any, color?: any }} [maps]
 *   wearMap: linear, red channel, 1 where the edge is exposed. Bake it from the model (curvature) or paint it. Uses the first UVs.
 * @param {{ repeat?: number, wear?: number, dirt?: number, patch?: number, wearAttribute?: string }} [options]
 *   repeat applies to every map but wearMap. patch: metres of the large variation. wearAttribute: vertex attribute, instead of wearMap.
 */
export function makeSurface(kind, { wearMap, color, ...maps } = {}, { repeat = 1, wear = 0.5, dirt = 0.5, patch = 1.7, wearAttribute } = {}) {
  if (!Object.hasOwn(SURFACES, kind)) throw new RangeError(`Unknown surface ${kind}`);
  const s = SURFACES[kind];
  // Each material repeats on its own, so the textures shared with other objects are copied, not changed.
  const owned = [];
  for (const [name, map] of Object.entries(maps)) {
    if (!map || repeat === 1) continue;
    const copy = map.clone();
    copy.wrapS = copy.wrapT = RepeatWrapping; copy.repeat.multiplyScalar(repeat);
    maps[name] = copy; owned.push(copy);
  }
  const material = new MeshPhysicalNodeMaterial({ ...maps, color: color ?? (maps.map ? 0xffffff : s.color ?? s.bare), roughness: maps.roughnessMap ? 1 : s.rough[1], metalness: s.metal ?? 0 });
  const uniforms = { wear: uniform(wear), dirt: uniform(dirt) };

  const broad = mx_noise_float(positionWorld.div(patch)).mul(0.65).add(mx_noise_float(positionWorld.div(patch * 0.31)).mul(0.35)).toVar();
  const piece = hash(instanceIndex).sub(0.5); // copies of one plank or stone do not share a tone
  const exposed = wearMap ? texture(wearMap, uv()).r : wearAttribute ? attribute(wearAttribute, 'float') : float(0);
  const worn = exposed.mul(uniforms.wear).mul(2).add(broad.mul(0.25).mul(exposed)).clamp(0, 1).toVar();
  const gap = maps.aoMap ? texture(maps.aoMap).r.oneMinus() : float(0);
  const grime = gap.mul(1.6).add(broad.mul(0.35).add(0.12)).mul(uniforms.dirt).mul(2).mul(s.dirt).mul(worn.oneMinus()).clamp(0, 0.85).toVar();

  const bare = new Color(s.bare), tone = broad.add(piece).mul(s.variation).add(1);
  const finish = mix(materialColor.rgb.mul(tone), vec3(bare.r, bare.g, bare.b), worn.mul(s.metal ? 1 : 0.55));
  material.colorNode = mix(finish, vec3(0.045, 0.036, 0.028), grime);
  const rough = mix(materialRoughness.mul(broad.mul(0.18).add(1)), float(s.rough[0]), worn);
  material.roughnessNode = mix(rough, float(0.92), grime).clamp(0.08, 1);
  material.metalnessNode = mix(materialMetalness, float(s.metal ?? 0), worn).mul(grime.oneMinus()); // dirt is never metal
  if (s.sheen) { material.sheen = s.sheen; material.sheenRoughness = 0.6; material.sheenColor.set(0xffffff); }
  return { material, ...uniforms, dispose() { material.dispose(); for (const t of owned) t.dispose(); } };
}
