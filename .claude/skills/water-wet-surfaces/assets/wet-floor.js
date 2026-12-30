// Ground after the rain: dark damp material, puddles placed by a mask, and one mirror pass at full resolution.
// The mirror is drawn only here. Other wet things in the scene get low roughness and the sky, never a second mirror.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, mix, mx_noise_float, normalMap, positionWorld, reflector, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';

const CELL = 0.25; // metres between mask samples
const EDGE = 0.06; // softness of the shore, in mask units

/** Smooth value noise between 0 and 1 with a fixed seed: the same puddles in every run and for every player. */
function noise(x, z) {
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

/** Field of puddle depth. Natural fields are ranked, so that `puddles: 0.3` covers 30% of the floor. */
function makeMask(width, depth, custom) {
  const w = Math.min(1024, Math.ceil(width / CELL) + 1), h = Math.min(1024, Math.ceil(depth / CELL) + 1), field = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / (w - 1) - 0.5) * width, z = (j / (h - 1) - 0.5) * depth;
    field[j * w + i] = custom ? custom(x, z) : noise(x * 0.28, z * 0.28) * 0.6 + noise(x * 0.7 + 9, z * 0.7) * 0.28 + noise(x * 1.9, z * 1.9 + 5) * 0.12;
  }
  if (!custom) [...field.keys()].sort((a, b) => field[a] - field[b]).forEach((at, rank, all) => { field[at] = rank / (all.length - 1); });
  const half = Uint16Array.from(field, (v) => THREE.DataUtils.toHalfFloat(v));
  const map = new THREE.DataTexture(half, w, h, THREE.RedFormat, THREE.HalfFloatType);
  Object.assign(map, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  const read = (x, z) => {
    const u = Math.min(Math.max(x / width + 0.5, 0), 1) * (w - 1), v = Math.min(Math.max(z / depth + 0.5, 0), 1) * (h - 1);
    const i = Math.min(Math.floor(u), w - 2), j = Math.min(Math.floor(v), h - 2), a = u - i, b = v - j, at = j * w + i;
    return (field[at] * (1 - a) + field[at + 1] * a) * (1 - b) + (field[at + w] * (1 - a) + field[at + w + 1] * a) * b;
  };
  return { map, read };
}

/**
 * A flat floor centred on the mesh, facing up. Move the mesh, do not tilt or scale it.
 * @param {object} options
 * @param {THREE.Mesh} [options.surface] Validated flat GLB mesh with UVs. The generated plane is for the isolated graphics test.
 * @param {number} options.width metres
 * @param {number} options.depth metres
 * @param {{ map?: THREE.Texture, normalMap?: THREE.Texture, roughnessMap?: THREE.Texture, aoMap?: THREE.Texture, heightMap?: THREE.Texture }} [options.maps] an "arm" texture goes in both roughnessMap and aoMap
 * @param {number} [options.tile] metres covered by one repeat of the maps
 * @param {THREE.ColorRepresentation} [options.color] without a colour map
 * @param {number} [options.wetness] 0 dry, 1 soaked: darker and smoother everywhere
 * @param {number} [options.puddles] share of the floor under water, 0 to 1
 * @param {(x: number, z: number) => number} [options.puddleMask] your own puddles, 0 to 1 in floor metres; under water where it exceeds 1 - puddles
 * @param {number} [options.resolutionScale] mirror resolution against the screen, 1 by default; less only with the user's yes
 */
export function createWetFloor({ surface, width, depth, maps = {}, tile = 2, color = 0x9a958c, wetness = 0.7, puddles = 0.3, puddleMask, resolutionScale = 1 }) {
  if (surface && (!surface.geometry.hasAttribute('uv') || Array.isArray(surface.material))) {
    throw new Error('The wet surface needs UVs and a single material');
  }
  const uniforms = { wetness: uniform(wetness), puddles: uniform(puddles) };
  const mask = makeMask(width, depth, puddleMask);
  for (const map of Object.values(maps)) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = Math.max(map.anisotropy, 8); map.needsUpdate = map.needsUpdate || !map.isCompressedTexture; }

  const material = new THREE.MeshPhysicalNodeMaterial({ metalness: 0 });
  const metres = uv().mul(vec2(width, depth)), at = metres.div(tile);
  const sample = (map) => texture(map, at);

  // Water gathers in the low parts of the paving when a height map says where they are.
  const relief = maps.heightMap ? sample(maps.heightMap).r.sub(0.5).mul(0.12) : float(0);
  const shore = uniforms.puddles.oneMinus(), field = texture(mask.map, vec2(uv().x, uv().y.oneMinus())).r.sub(relief);
  const puddle = smoothstep(shore.sub(EDGE / 2), shore.add(EDGE / 2), field).mul(smoothstep(0, 0.02, uniforms.puddles)).toVar();
  const film = uniforms.wetness.mul(puddle.oneMinus()).toVar(); // damp, not under water

  const dryColor = maps.map ? sample(maps.map).rgb : vec3(new THREE.Color(color));
  const patches = mx_noise_float(metres.mul(0.13)).mul(0.12).add(1); // hides the repeat of the maps
  material.colorNode = dryColor.mul(patches).mul(mix(1, 0.62, uniforms.wetness)).mul(mix(1, 0.7, puddle));
  const dryRoughness = maps.roughnessMap ? sample(maps.roughnessMap).g : float(0.85);
  material.roughnessNode = mix(mix(dryRoughness, dryRoughness.mul(0.42), uniforms.wetness), 0.04, puddle);
  if (maps.aoMap) material.aoNode = mix(sample(maps.aoMap).r, 1, puddle);
  if (maps.normalMap) material.normalNode = normalMap(sample(maps.normalMap), vec2(mix(mix(1, 0.7, uniforms.wetness), 0.03, puddle)));

  const mesh = surface ?? new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), material);
  const previousMaterial = mesh.material;
  const previousShadow = mesh.receiveShadow;
  if (!surface) mesh.name = 'wet-floor';
  mesh.material = material;
  mesh.receiveShadow = true;

  const mirror = reflector({ resolutionScale, generateMipmaps: true, bounces: false });
  mirror.target.rotateX(-Math.PI / 2);
  mesh.add(mirror.target);
  const bump = maps.normalMap ? sample(maps.normalMap).xy.sub(0.5).mul(film).mul(0.05) : vec2(0);
  mirror.uvNode = mirror.uvNode.add(bump);
  const facing = cameraPosition.sub(positionWorld).normalize().y.clamp(0, 1);
  const fresnel = facing.oneMinus().pow(5).mul(0.98).add(0.02); // water: 2% from above, everything at grazing angles
  const smear = film.mul(0.5);
  const emissive = mirror.rgb.mul(puddle).add(mirror.blur(0.45).rgb.mul(smear)).mul(fresnel);

  let enabled = false;
  const setEnabled = (on) => {
    if (on === enabled) return;
    enabled = on;
    material.emissiveNode = on ? emissive : null;
    // Where the mirror answers for the reflection, the sky must not be added a second time.
    material.specularIntensityNode = on ? puddle.add(smear).oneMinus() : null;
    material.needsUpdate = true;
  };
  setEnabled(true);

  return {
    mesh,
    uniforms,
    /** The mirror draws the whole scene again. Lowering it is a cut only the user decides. */
    reflection: {
      get enabled() { return enabled; },
      set enabled(on) { setEnabled(on); },
      get resolutionScale() { return mirror.reflector.resolutionScale; },
      set resolutionScale(scale) { mirror.reflector.resolutionScale = scale; },
      /** Camera of the mirror. `hide(camera, 1)` leaves out everything that was put only on layer 1. */
      hide(camera, layer) { mirror.reflector.getVirtualCamera(camera).layers.disable(layer); },
    },
    /** For splashes and footsteps: is this point of the floor, in the mesh's own metres, under water? Ignores heightMap. */
    isPuddle: (x, z) => Math.abs(x) <= width / 2 && Math.abs(z) <= depth / 2 && uniforms.puddles.value > 0 && mask.read(x, z) > 1 - uniforms.puddles.value,
    dispose() {
      mirror.target.removeFromParent();
      if (surface) {
        mesh.material = previousMaterial;
        mesh.receiveShadow = previousShadow;
      } else {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      material.dispose();
      mask.map.dispose();
      mirror.dispose();
    },
  };
}
