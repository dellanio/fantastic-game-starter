// A crowd of skinned people drawn with GPU instancing: a few draws for everybody, one pose for each.
// Every clip is sampled once into a texture. On WebGPU a compute pass blends each person's bones into a buffer;
// on WebGL 2 the vertex shader reads the texture itself. The number of people is the same.
import * as THREE from 'three/webgpu';
import { attribute, float, Fn, instanceIndex, instancedArray, int, ivec2, mat3, mix, normalLocal, positionLocal, storage, textureLoad, vec3, vec4 } from 'three/tsl';

const FADE = 0.3; // seconds between two clips
const TEXELS = 3; // a bone is a 3 × 4 matrix: three RGBA texels
const MAX_TEXTURE = 8192;

// Own copy, not interleaved, without skin data, face shapes, or tangents (the bones would not turn them; normal maps fall back to derivatives).
function plainGeometry(source) {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(source.index);
  for (const [name, a] of Object.entries(source.attributes)) {
    if (['tangent', 'skinIndex', 'skinWeight'].includes(name)) continue;
    if (!a.isInterleavedBufferAttribute) { geometry.setAttribute(name, a.clone()); continue; }
    const array = new a.data.array.constructor(a.count * a.itemSize);
    for (let v = 0; v < a.count; v++) for (let c = 0; c < a.itemSize; c++) array[v * a.itemSize + c] = a.data.array[v * a.data.stride + a.offset + c];
    geometry.setAttribute(name, new THREE.BufferAttribute(array, a.itemSize, a.normalized));
  }
  for (const g of source.groups) geometry.addGroup(g.start, g.count, g.materialIndex);
  return geometry;
}

/**
 * Samples looping clips of one character. The character faces +Z, stands on y = 0 and uses metres.
 * Travel is taken out of clips that move forward and returned as clips[name].metresPerSecond.
 * @param {THREE.Object3D} root what GLTFLoader returned as `scene`. It is only read; do not add it to the scene.
 * @param {THREE.AnimationClip[]} clips looping clips whose tracks match the bone names of root.
 * @param {{ fps?: number, metresPerSecond?: Record<string, number> }} [options] give metresPerSecond for walks authored in place.
 */
export function bakeClips(root, clips, { fps = 30, metresPerSecond = {} } = {}) {
  if (!clips.length) throw new Error('bakeClips needs at least one clip');
  root.updateMatrixWorld(true);
  const palette = [], parts = [];
  const slot = (node, inverse) => {
    const found = palette.findIndex((p) => p.node === node && p.inverse.equals(inverse));
    return found >= 0 ? found : palette.push({ node, inverse }) - 1;
  };
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const geometry = plainGeometry(mesh.geometry);
    const count = geometry.attributes.position.count, index = new Uint16Array(count * 4), weight = new Float32Array(count * 4);
    if (mesh.isSkinnedMesh) {
      const slots = mesh.skeleton.bones.map((bone, i) => slot(bone, mesh.skeleton.boneInverses[i].clone().multiply(mesh.bindMatrix)));
      const { skinIndex, skinWeight } = mesh.geometry.attributes;
      for (let v = 0; v < count; v++) {
        let sum = 0;
        for (let c = 0; c < 4; c++) { index[v * 4 + c] = slots[skinIndex.getComponent(v, c)]; sum += weight[v * 4 + c] = skinWeight.getComponent(v, c); }
        for (let c = 0; c < 4; c++) weight[v * 4 + c] /= sum || 1;
      }
    } else { // a rigid part, such as glasses or a hat, follows its own node
      const s = slot(mesh, new THREE.Matrix4());
      for (let v = 0; v < count; v++) { index[v * 4] = s; weight[v * 4] = 1; }
    }
    geometry.setAttribute('crowdBone', new THREE.BufferAttribute(index, 4));
    geometry.setAttribute('crowdWeight', new THREE.BufferAttribute(weight, 4));
    if (geometry.groups.length && Array.isArray(mesh.material)) {
      geometry.groups.forEach((g) => { const part = geometry.clone(); part.clearGroups(); part.setDrawRange(g.start, g.count); parts.push({ geometry: part, material: mesh.material[g.materialIndex], name: mesh.name }); });
    } else parts.push({ geometry, material: Array.isArray(mesh.material) ? mesh.material[0] : mesh.material, name: mesh.name });
  });
  if (!parts.length) throw new Error('bakeClips found no mesh under root');

  const table = {};
  let rows = 0;
  for (const clip of clips) {
    const frames = Math.max(1, Math.round(clip.duration * fps));
    table[clip.name] = { start: rows, frames, duration: clip.duration, metresPerSecond: 0 };
    rows += frames;
  }
  const width = palette.length * TEXELS;
  if (rows > MAX_TEXTURE || width > MAX_TEXTURE) throw new Error(`The bake needs ${width} × ${rows} texels and the limit is ${MAX_TEXTURE}: lower fps, shorten the idle clips or bake fewer of them`);

  const data = new Float32Array(width * rows * 4), mixer = new THREE.AnimationMixer(root), m = new THREE.Matrix4();
  const toRoot = root.matrixWorld.clone().invert();
  const hips = (palette.find((p) => p.node.isBone) ?? palette[0]).node, at = new THREE.Vector3();
  const pose = (action, time) => { action.time = time; mixer.update(0); root.updateMatrixWorld(true); return at.setFromMatrixPosition(hips.matrixWorld).applyMatrix4(toRoot).clone(); };
  for (const clip of clips) {
    const entry = table[clip.name], action = mixer.clipAction(clip).setLoop(THREE.LoopOnce).play();
    action.clampWhenFinished = true;
    const first = pose(action, 0), drift = pose(action, clip.duration).sub(first).setY(0);
    if (drift.length() < 0.05) drift.set(0, 0, 0);
    entry.metresPerSecond = metresPerSecond[clip.name] ?? drift.length() / (clip.duration || 1);
    for (let f = 0; f < entry.frames; f++) {
      const t = f / entry.frames;
      pose(action, t * clip.duration);
      palette.forEach(({ node, inverse }, b) => {
        const e = m.multiplyMatrices(toRoot, node.matrixWorld).multiply(inverse).elements, o = ((entry.start + f) * width + b * TEXELS) * 4;
        data.set([e[0], e[4], e[8], e[12] - drift.x * t, e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14] - drift.z * t], o);
      });
    }
    action.stop();
  }
  mixer.uncacheRoot(root);
  const texture = new THREE.DataTexture(data, width, rows, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return { parts, clips: table, bones: palette.length, texture, dispose() { texture.dispose(); parts.forEach((p) => p.geometry.dispose()); } };
}

function nodeMaterial(source) {
  if (source.isNodeMaterial) return source.clone();
  const material = source.isMeshPhysicalMaterial ? new THREE.MeshPhysicalNodeMaterial() : new THREE.MeshStandardNodeMaterial();
  for (const key of Object.keys(source)) if (key in material && !['uuid', 'id', 'type', 'version', 'defines'].includes(key)) material[key] = source[key];
  if (source.transparent) Object.assign(material, { transparent: false, depthWrite: true, alphaTest: 0.4 }); // instances cannot be sorted: hair is cut out, not blended
  return material;
}

/**
 * @param {{ renderer: THREE.WebGPURenderer, variants: ReturnType<typeof bakeClips>[], count: number }} options
 *   Each variant costs one draw per mesh and material, per pass, for any number of people.
 */
export function createCrowd({ renderer, variants, count }) {
  if (!renderer.initialized) throw new Error('Call await renderer.init() before createCrowd()');
  const compute = renderer.backend.isWebGPUBackend === true;
  const group = new THREE.Group();
  const agents = Array.from({ length: count }, (_, i) => {
    const seed = (i * 0.618034) % 1; // spreads phases and heights evenly, the same way in every run
    const variant = variants[i % variants.length], clip = Object.keys(variant.clips)[0];
    return { x: 0, z: 0, yaw: 0, scale: 0.95 + 0.1 * ((seed * 7) % 1), clip, speed: undefined, phase: seed, from: null, fromPhase: 0, fade: 1 };
  });
  const kernels = [], disposables = [];
  let started = false;

  const batches = variants.map((variant, v) => {
    const people = Math.ceil((count - v) / variants.length);
    if (people <= 0) return null;
    // Three texels per person: place, current clip, clip being left.
    const state = new THREE.DataTexture(new Float32Array(people * 3 * 4), people, 3, THREE.RGBAFormat, THREE.FloatType);
    const read = (row, person) => textureLoad(state, ivec2(int(person), row));
    const texel = (frame, column) => textureLoad(variant.texture, ivec2(column, int(frame)));
    const between = (clip, column) => mix(texel(clip.x, column), texel(clip.y, column), clip.z);

    let bone; // (person, bone, row) → one row of the bone matrix
    if (compute) {
      const buffer = instancedArray(people * variant.bones * TEXELS, 'vec4');
      kernels.push(Fn(() => {
        const texelIndex = int(instanceIndex), columns = int(variant.bones * TEXELS);
        const person = texelIndex.div(columns), column = texelIndex.mod(columns);
        const now = read(1, person).toVar(), before = read(2, person).toVar();
        buffer.element(instanceIndex).assign(mix(between(before, column), between(now, column), now.w));
      })().compute(people * variant.bones * TEXELS));
      disposables.push(buffer);
      const drawn = storage(buffer.value, 'vec4', people * variant.bones * TEXELS).toReadOnly(); // toReadOnly() changes the node itself
      bone = (person, b, row) => drawn.element(person.mul(variant.bones).add(b).mul(TEXELS).add(row));
    } else {
      // Nearest frame only: a quarter of the texture reads, and at 30 baked frames a second it does not show.
      bone = (person, b, row) => { const now = read(1, person), before = read(2, person), column = b.mul(TEXELS).add(row); return mix(texel(before.x, column), texel(now.x, column), now.w); };
    }

    const place = Fn(() => {
      const person = int(instanceIndex), index = attribute('crowdBone', 'uvec4'), weight = attribute('crowdWeight', 'vec4');
      const rows = [0, 1, 2].map((r) => {
        const sum = vec4(0).toVar();
        for (const c of ['x', 'y', 'z', 'w']) sum.addAssign(bone(person, int(index[c]), r).mul(weight[c]));
        return sum;
      });
      const at = read(0, person).toVar(), s = at.z.sin(), c = at.z.cos();
      const turn = mat3(vec3(c, 0, s.negate()), vec3(0, 1, 0), vec3(s, 0, c));
      const p = vec4(positionLocal, 1), n = vec4(normalLocal, 0);
      normalLocal.assign(turn.mul(vec3(n.dot(rows[0]), n.dot(rows[1]), n.dot(rows[2]))).normalize());
      return turn.mul(vec3(p.dot(rows[0]), p.dot(rows[1]), p.dot(rows[2]))).mul(at.w).add(vec3(at.x, float(0), at.y));
    });

    for (const part of variant.parts) {
      const material = nodeMaterial(part.material);
      material.positionNode = place();
      const mesh = new THREE.Mesh(part.geometry, material);
      Object.assign(mesh, { name: part.name, count: people, frustumCulled: false, castShadow: true, receiveShadow: true });
      group.add(mesh);
      disposables.push(material);
    }
    disposables.push(state);
    return state;
  });

  const rate = (agent, entry) => (agent.speed === undefined || !entry.metresPerSecond ? 1 : agent.speed / entry.metresPerSecond);
  const frame = (entry, phase) => {
    const f = phase * entry.frames, a = Math.floor(f) % entry.frames;
    return [entry.start + a, entry.start + ((a + 1) % entry.frames), f - Math.floor(f)];
  };

  return {
    group,
    count,
    mode: compute ? 'compute' : 'texture',
    /** Current place in the clip, 0 to 1. Use it to time footsteps. */
    phase: (i) => agents[i].phase,
    /** `speed` is the ground speed in m/s: the walk plays at the rate that keeps the feet from sliding. `yaw` 0 faces +Z. */
    setAgent(i, change) {
      const agent = agents[i], { clips } = variants[i % variants.length];
      if (!agent) return; // people the WebGL 2 crowd leaves out
      if (change.clip !== undefined && change.clip !== agent.clip) {
        if (!clips[change.clip]) throw new Error(`Clip "${change.clip}" was not baked. Baked: ${Object.keys(clips).join(', ')}`);
        if (started) Object.assign(agent, { from: agent.clip, fromPhase: agent.phase, fade: 0 }); // nobody blends into the first pose
        // Walk to walk keeps the step; anything else starts anywhere in the clip.
        if (!(clips[change.clip].metresPerSecond && clips[agent.clip].metresPerSecond)) agent.phase = (agent.phase * 7.3 + i * 0.618034) % 1;
      }
      for (const key of ['x', 'z', 'yaw', 'clip', 'speed', 'phase', 'scale']) if (change[key] !== undefined) agent[key] = change[key];
    },
    /** Once per frame, before the render. */
    update(dt) {
      started = true;
      agents.forEach((agent, i) => {
        const v = i % variants.length, person = Math.floor(i / variants.length), { clips } = variants[v], data = batches[v].image.data, people = batches[v].image.width;
        const now = clips[agent.clip], before = clips[agent.from] ?? now;
        const step = (entry) => (dt * rate(agent, entry)) / (entry.duration || 1);
        agent.phase = (((agent.phase + step(now)) % 1) + 1) % 1;
        agent.fromPhase = (((agent.fromPhase + step(before)) % 1) + 1) % 1;
        agent.fade = Math.min(1, agent.fade + dt / FADE);
        data.set([agent.x, agent.z, agent.yaw, agent.scale], person * 4);
        data.set([...frame(now, agent.phase), agent.fade], (people + person) * 4);
        data.set([...frame(before, agent.fromPhase), 0], (people * 2 + person) * 4);
      });
      for (const state of batches) if (state) state.needsUpdate = true;
      if (kernels.length) renderer.compute(kernels);
    },
    dispose() { group.removeFromParent(); kernels.forEach((k) => k.dispose()); disposables.forEach((d) => d.dispose?.()); },
  };
}
