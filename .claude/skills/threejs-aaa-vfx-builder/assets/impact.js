import { Vector2 } from 'three/webgpu';
import { screenSize, screenUV, smoothstep, uniform, vec2 } from 'three/tsl';

/** One reusable, reversible screen impulse. All times are simulation seconds. */
export function createImpact() {
  const center = uniform(new Vector2(0.5, 0.5));
  const radius = uniform(0);
  const strength = uniform(0);
  let start = -Infinity;
  return {
    strength,
    trigger(time, u, v) {
      start = time;
      center.value.set(u, v);
      strength.value = 0;
    },
    update(time, reducedMotion = false) {
      const t = (time - start) / 0.32;
      const active = t >= 0 && t < 1 && !reducedMotion;
      radius.value = active ? 0.04 + 0.65 * t : 0;
      strength.value = active ? 0.045 * Math.min(1, t * 12) * (1 - t) ** 2 : 0;
    },
    reset() {
      start = -Infinity;
      radius.value = strength.value = 0;
    },
    // Sample the existing HDR pass once. Correct the distance for a non-square viewport.
    /** @param {import('three/webgpu').TextureNode} picture */
    distort(picture) {
      const aspect = vec2(screenSize.x.div(screenSize.y.max(1)), 1);
      const offset = screenUV.sub(center);
      const distance = offset.mul(aspect).length();
      const ring = smoothstep(0, 0.055, distance.sub(radius).abs()).oneMinus();
      const delta = offset.div(distance.max(0.0001)).mul(ring).mul(strength);
      return picture.sample(screenUV.sub(delta).clamp(0, 1));
    },
  };
}
