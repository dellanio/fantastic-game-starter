import { BoxGeometry, Data3DTexture, RedFormat, LinearFilter, RepeatWrapping, Mesh, MeshBasicNodeMaterial, Vector3 } from 'three/webgpu';
import { Fn, Loop, float, vec3, vec4, uniform, positionLocal, smoothstep, texture3D, mix, length } from 'three/tsl';

// Unit volume, bottom at local y=0. Perspective camera outside the volume.
export function createFire({ seed = 0, wind = 0.12, steps = 24 } = {}) {
  if (!Number.isInteger(steps) || steps < 4 || steps > 96) throw RangeError('Invalid sample count');
  const eye = uniform(new Vector3()), time = uniform(0), drift = uniform(wind);
  // Periodic value noise. Hardware interpolation avoids expanding a noise function inside every ray step.
  const bytes = new Uint8Array(32 ** 3);
  let state = 17;
  for (let i = 0; i < bytes.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    bytes[i] = state >>> 24;
  }
  const field = new Data3DTexture(bytes, 32, 32, 32);
  field.format = RedFormat;
  field.minFilter = field.magFilter = LinearFilter;
  field.wrapS = field.wrapT = field.wrapR = RepeatWrapping;
  field.needsUpdate = true;
  const noise = p => texture3D(field, p.div(32)).level(0).r.sub(0.5).mul(1.55);
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  material.fragmentNode = Fn(() => {
    const p = positionLocal.toVar();
    const stride = 1.75 / steps;
    const delta = p.sub(eye).normalize().mul(stride).toVar();
    const rgb = vec3(0).toVar(), alpha = float(0).toVar();
    Loop(steps, () => {
      const h = p.y.clamp(0, 1).toVar();
      const q = vec3(p.x.sub(h.mul(drift)), p.y, p.z).toVar();
      const flow = q.mul(vec3(5, 2.4, 5)).add(vec3(seed, time.mul(-2.3), 0)).toVar();
      const large = noise(flow).toVar();
      const detail = noise(flow.mul(2.7).sub(vec3(0, time, seed))).toVar();
      const radius = length(q.xz.add(vec3(large, 0, detail).xz.mul(h).mul(0.19)));
      const heat = float(1).sub(radius.mul(3.1)).sub(h.mul(1.1))
        .add(large.mul(0.67)).add(detail.mul(0.25)).clamp(0, 1).toVar();
      const edge = float(1).sub(smoothstep(0.39, 0.495, length(p.xz)));
      const mask = edge.mul(smoothstep(0, 0.055, p.y)).mul(float(1).sub(smoothstep(0.68, 0.995, p.y)));
      const a = heat.mul(mask).mul(stride * 16).min(1).mul(float(1).sub(alpha)).toVar();
      const color = mix(vec3(1.4, 0.028, 0.002), vec3(4, 1.55, 0.12), heat.mul(heat));
      rgb.addAssign(color.mul(a));
      alpha.addAssign(a);
      p.addAssign(delta);
    });
    return vec4(rgb.div(alpha.max(0.001)), alpha);
  })();
  const mesh = new Mesh(new BoxGeometry().translate(0, 0.5, 0), material);
  return { mesh, wind: drift,
    update(camera, seconds) {
      camera.getWorldPosition(eye.value);
      mesh.worldToLocal(eye.value);
      time.value = seconds;
    },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); material.dispose(); field.dispose(); }
  };
}
