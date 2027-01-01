import { AnimationClip, Bone, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';
import { rig } from './rig.js';

// Dense Ajian 6.5 JSON only. The body clip is local to the portable skeleton.
export function readAjian(data, { name = 'motion', inPlace = false } = {}) {
  const { duration, poses, props } = data;
  if (data.grid || !Number.isFinite(duration) || duration <= 0 ||
      !Array.isArray(poses) || poses.length < 2) throw Error('Expected dense Ajian JSON with positive duration');
  const times = new Float32Array(poses.length);
  const translation = new Float32Array(poses.length * 3);
  const rotation = rig.map(() => new Float32Array(poses.length * 4));
  for (let i = 0; i < poses.length; i++) {
    const pose = poses[i];
    if (!Array.isArray(pose) || pose.length !== 207 || !pose.every(Number.isFinite))
      throw Error('Invalid Ajian frame ' + i);
    times[i] = duration * i / (poses.length - 1);
    translation.set(pose.slice(0, 3), i * 3);
    for (const [j, values] of rotation.entries()) {
      const start = 3 + j * 4;
      const q = pose.slice(start, start + 4);
      const norm = Math.hypot(...q);
      if (Math.abs(norm - 1) > 0.005) throw Error('Invalid quaternion at frame ' + i + ' for ' + rig[j][0]);
      const prev = i * 4 - 4;
      const flip = i && q.reduce((sum, v, k) => sum + v * values[prev + k], 0) < 0;
      for (let k = 0; k < 4; k++) values[i * 4 + k] = q[k] / (flip ? -norm : norm);
    }
  }
  const bones = rig.map(([joint, , x, y, z]) => {
    const bone = new Bone();
    bone.name = joint;
    bone.position.set(x, y, z);
    return bone;
  });
  const positions = translation.slice();
  if (inPlace) for (let i = 0; i < positions.length; i += 3) {
    positions[i] = positions[i + 2] = 0;
  }
  const tracks = [new VectorKeyframeTrack('hips.position', times, positions)];
  rig.forEach(([joint, parent], j) => {
    if (parent >= 0) bones[parent].add(bones[j]);
    tracks.push(new QuaternionKeyframeTrack(joint + '.quaternion', times, rotation[j]));
  });
  return { root: bones[0], bones, clip: new AnimationClip(name, duration, tracks),
    trajectory: { times, translation }, props };
}
