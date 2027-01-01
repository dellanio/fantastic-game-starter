// Many bottles behind a bar: one draw per shape, with liquid and light through the glass but no transmission pass.
// The ones in reach of the player, and the one being hit, use breakableBottle.
import { Color, Group, InstancedBufferAttribute, InstancedMesh, MeshPhysicalNodeMaterial, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { attribute, float, mix, normalView, positionLocal, positionViewDirection, smoothstep, uniform, vec3 } from 'three/tsl';
import { buildProfile, lathe } from './glass-break/profiles.js';
import { seeded } from './ThreeJSCrackedScreen/cracks.js';

const GLASS = [0x8a4b18, 0x2f5a34, 0xbfc9c0, 0x6b3a14], DRINK = [0x7a2e08, 0x9a4a10, 0xb07a30, 0x3a0d08];

/** A row with gaps, different heights of liquid and bottles turned by hand. Same seed, same shelf. */
export function arrangeBottles({ width, seed = 1, gap = 0.1, missing = 0.12 }) {
  const random = seeded(seed), list = [], pick = (a) => a[Math.floor(random() * a.length)];
  for (let x = -width / 2 + gap / 2; x <= width / 2 - gap / 2 + 1e-9; x += gap) {
    const empty = random() < missing;
    const item = { type: pick(['whiskey', 'whiskey', 'beer', 'soda']), glass: pick(GLASS), drink: pick(DRINK), fill: 0.15 + random() * 0.8,
      position: [x + (random() - 0.5) * gap * 0.15, 0, (random() - 0.5) * 0.03], turn: random() * Math.PI * 2, scale: 0.96 + random() * 0.08 };
    if (!empty) list.push(item);
  }
  return list;
}

/** @param {ReturnType<typeof arrangeBottles>} items */
export function createBottleShelf(items, { backlight = 0.35, segments = 24 } = {}) {
  const group = new Group(), light = uniform(backlight), slots = [], meshes = [];
  for (const type of new Set(items.map((i) => i.type))) {
    const mine = items.map((item, index) => ({ item, index })).filter((e) => e.item.type === type);
    const { points, split, square, height, floorY, shoulderY } = buildProfile(type);
    const outside = points.slice(0, split + 1).filter((_, i) => i % 4 === 0 || i === split), geometry = lathe(outside, segments, { square });
    const glass = new Float32Array(mine.length * 3), drink = new Float32Array(mine.length * 3), fill = new Float32Array(mine.length);
    const material = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.07, ior: 1.5 });
    const mesh = new InstancedMesh(geometry, material, mine.length), c = new Color();
    mine.forEach(({ item, index }, i) => {
      c.set(item.glass).toArray(glass, i * 3); c.set(item.drink).toArray(drink, i * 3);
      fill[i] = floorY + item.fill * (shoulderY * 1.15 - floorY);
      const matrix = new Matrix4().compose(new Vector3(...item.position), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), item.turn), new Vector3().setScalar(item.scale));
      mesh.setMatrixAt(i, matrix); slots[index] = { mesh, i, matrix, item };
    });
    for (const [name, array, size] of [['bottleGlass', glass, 3], ['bottleDrink', drink, 3], ['bottleFill', fill, 1]]) geometry.setAttribute(name, new InstancedBufferAttribute(array, size));
    const level = attribute('bottleFill', 'float'), y = positionLocal.y, wet = smoothstep(level.add(0.0008), level.sub(0.0008), y);
    const line = smoothstep(0.003, 0, y.sub(level).abs()); // the darker ring where liquid climbs the glass
    const facing = normalView.dot(positionViewDirection).abs().clamp(0, 1);
    const through = mix(attribute('bottleGlass', 'vec3'), attribute('bottleGlass', 'vec3').mul(0.45).add(attribute('bottleDrink', 'vec3')), wet);
    material.colorNode = through.mul(mix(float(0.25), 0.5, wet)).mul(line.mul(0.6).oneMinus());
    // Light from behind crosses the middle and is lost at the thick edges. This is what a solid painted bottle lacks.
    material.emissiveNode = through.mul(facing.pow(1.5)).mul(light).mul(line.mul(0.6).oneMinus()).mul(smoothstep(height, height * 0.96, y).mul(0.8).add(0.2)).max(vec3(0));
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh); meshes.push(mesh);
  }
  const set = (slot, matrix) => { slot.mesh.setMatrixAt(slot.i, matrix); slot.mesh.instanceMatrix.needsUpdate = true; };
  return {
    group, backlight: light, count: items.length,
    /** Hides one bottle and says where it stood, for breakableBottle to take its place. */
    take(index) { const s = slots[index]; set(s, new Matrix4().makeScale(0, 0, 0)); return { type: s.item.type, color: s.item.glass, matrix: s.matrix.clone() }; },
    restore(index) { set(slots[index], slots[index].matrix); },
    dispose() { group.removeFromParent(); for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } },
  };
}
