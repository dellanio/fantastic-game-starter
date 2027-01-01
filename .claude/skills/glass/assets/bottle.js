import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshPhysicalNodeMaterial,
  Quaternion, Vector3 } from 'three/webgpu';
import { buildProfile, lathe } from './glass-break/profiles.js';
import { fracture } from './glass-break/worker.js';
import { seeded } from './ThreeJSCrackedScreen/cracks.js';

// Profile sampling adapted from glass-break/src/fracture/index.ts (MIT).
export function breakableBottle({type = 'beer', seed = 42, theta = 0, hitY, dir = [0,0,-1],
  color = 0x56ae79, transmission = .55} = {}) {
  if (!['beer','soda','whiskey'].includes(type)) throw RangeError('Unknown bottle profile');
  const profile = buildProfile(type);
  const {height, floorY, square, outerR, innerR} = profile;
  const step = .0005, count = Math.ceil(height / step) + 2;
  const outer = Float32Array.from({length: count}, (_, i) => outerR(i * step));
  const inner = Float32Array.from({length: count}, (_, i) => innerR(i * step));
  const R0 = outerR(.06);
  let neckY = profile.shoulderY;
  while (neckY < height && outerR(neckY) > R0 * .8) neckY += .001;
  const y = Math.min(height, Math.max(0, hitY ?? height * .48));
  const direction = new Vector3(...dir).normalize();
  if (!direction.lengthSq()) throw RangeError('Missing impact direction');
  const data = fracture({id: 0, type, seed, theta, y, dir: direction.toArray(), fill: 0, labels: []},
    {type, height, floorY, neckY, step, outer, inner, R0, square});
  const material = new MeshPhysicalNodeMaterial({color, roughness: .13, ior: 1.51,
    transmission, thickness: .004, side: DoubleSide});
  const intact = new Mesh(lathe(profile.points, 64, {square}), material);
  const geometry = new BufferGeometry();
  const pos = new BufferAttribute(data.pos.slice(), 3);
  const normal = new BufferAttribute(data.nrm.slice(), 3);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('normal', normal);
  geometry.setIndex(new BufferAttribute(data.index, 1));
  const shards = new Mesh(geometry, material);
  shards.frustumCulled = false;
  shards.visible = false;
  const group = new Group();
  group.add(intact, shards);
  const random = seeded(seed);
  const hit = new Vector3(Math.sin(theta) * outerR(y), y, Math.cos(theta) * outerR(y));
  const pieces = Array.from({length:data.pieces}, (_, i) => {
    const center = new Vector3().fromArray(data.meta, i * 32);
    const velocity = center.clone().sub(hit).normalize().multiplyScalar(.35 + random() * .7)
      .addScaledVector(direction, .25 + random() * .65);
    velocity.y += 1.2 + random();
    const axis = new Vector3(random()-.5, random()-.5, random()-.5).normalize();
    const speed = 6 + random() * 19;
    const land = (velocity.y + Math.sqrt(velocity.y ** 2 + 19.62 * center.y)) / 9.81;
    return {center, velocity, axis, speed, land, rotation:new Quaternion(), offset:new Vector3(), low:Infinity};
  });
  const tmp = new Vector3();
  function update(secondsSinceHit) {
    intact.visible = secondsSinceHit < 0;
    shards.visible = !intact.visible;
    if (intact.visible) return;
    for (const p of pieces) {
      const t = Math.min(secondsSinceHit, p.land);
      p.rotation.setFromAxisAngle(p.axis, t * p.speed);
      p.offset.copy(p.center).addScaledVector(p.velocity, t);
      p.offset.y -= 4.905 * t * t;
      p.low = Infinity;
    }
    for (let i = 0; i < pos.count; i++) {
      const p = pieces[data.sid[i]];
      tmp.fromArray(data.pos, 3*i).sub(p.center).applyQuaternion(p.rotation).add(p.offset);
      pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
      p.low = Math.min(p.low, tmp.y);
      tmp.fromArray(data.nrm, 3*i).applyQuaternion(p.rotation);
      normal.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) - Math.min(0, pieces[data.sid[i]].low));
    pos.needsUpdate = normal.needsUpdate = true;
  }
  return {group, intact, shards, update, height, pieceCount: pieces.length,
    dispose() { group.removeFromParent(); intact.geometry.dispose(); geometry.dispose(); material.dispose(); }};
}
