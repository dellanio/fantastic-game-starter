// Portable reduction of Ultra-Water OceanSim.js. See ultra-water/LICENSE.
import { DataTexture, LinearFilter, RedFormat } from 'three/webgpu';
import { uniform, vec2, vec3, positionGeometry, positionWorld, positionViewDirection, fwidth,
  sin, cos, transformNormalToView, texture, mix } from 'three/tsl';
import { bakeShoreMap } from './ultra-water/src/water/shoreMap.js';

// Precompute a filterable distance field from the original shoreline solver.
// Positive distances point into the lake. Saturate beyond two metres.
export function lakeShore(height, extent, size = 256) {
  const field = bakeShoreMap(height, extent, size);
  const pixels = new Uint8Array(size * size);
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = Math.round(255 * Math.min(1, Math.max(0, field.data[i * 4 + 1] / 2)));
  const map = new DataTexture(pixels, size, size, RedFormat);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return { map, extent };
}

// Sample the JONSWAP frequency spectrum in logarithmic bands instead of an FFT.
export function lakeSpectrum(speed = 5, fetchKm = 1) {
  if (!(speed > 0 && fetchKm > 0 && Number.isFinite(speed * fetchKm))) throw RangeError('Invalid wind or fetch');
  const g = 9.81, fetch = fetchKm * 1000;
  const alpha = .076 * (g * fetch / (speed * speed)) ** -.22;
  const peak = 22 * (speed * fetch / (g * g)) ** -.33;
  return [.79, .93, 1, 1.12, 1.31, 1.58, 1.94, 2.4, 3, 3.8, 5, 6.6].map((q, i) => {
    const w = peak * q, k = w * w / g;
    const r = Math.exp(-.5 * ((q - 1) / (q <= 1 ? .07 : .09)) ** 2);
    const density = alpha * g * g / w ** 5 * Math.exp(-1.25 / q ** 4) * 3.3 ** r;
    const angle = 1.2 + Math.sin(i * 2.4) * (.32 + .07 * i);
    return { kx: k * Math.cos(angle), kz: k * Math.sin(angle), w,
      amplitude: Math.sqrt(2 * density * w * (i < 4 ? .1 : .22)), phase: i * 4.13 };
  });
}

export function ultraWater(material, { mirror, shore, spectrum = lakeSpectrum(), spacing = .2 } = {}) {
  const time = uniform(0), gain = uniform(1);
  let height = time.mul(0), slope = vec2(0);
  for (const {kx, kz, w, amplitude, phase} of spectrum) {
    const direction = vec2(kx, kz);
    const theta = positionGeometry.xz.dot(direction).add(phase).sub(time.mul(w));
    if (Math.hypot(kx, kz) * spacing < Math.PI / 2)
      height = height.add(sin(theta).mul(amplitude));
    // Attenuate unresolved ripples in the distance.
    const fade = fwidth(theta).smoothstep(1, 3).oneMinus();
    slope = slope.add(direction.mul(cos(theta).mul(amplitude).mul(fade)));
  }
  material.positionNode = positionGeometry.add(vec3(0, height.mul(gain), 0));
  const d = slope.mul(gain);
  const normal = transformNormalToView(vec3(d.x.negate(), 1, d.y.negate()).normalize()).normalize();
  material.normalNode = normal;
  const edge = shore ? texture(shore.map, positionWorld.xz.div(shore.extent).add(.5)).r : uniform(1);
  const foam = edge.smoothstep(.01, .16).oneMinus().mul(d.length().smoothstep(.04, .32));
  const body = mix(vec3(.04,.21,.19), vec3(.006,.053,.085), edge);
  material.colorNode = mix(body, vec3(.78,.86,.89), foam);
  if (mirror) {
    const fresnel = normal.dot(positionViewDirection).clamp().oneMinus().pow(5).mul(.98).add(.02);
    mirror.uvNode = mirror.uvNode.add(d.mul(vec2(.023,.042))).clamp(.001,.999);
    material.emissiveNode = mirror.rgb.mul(fresnel).mul(foam.oneMinus());
  }
  return { update(seconds, wind = 1) {
    time.value = seconds;
    gain.value = Math.max(0, Math.min(2, wind));
  } };
}
