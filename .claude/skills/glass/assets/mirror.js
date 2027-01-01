// A window or wall mirror with bullet holes. Every shard tilts what it reflects; the cracks are broken glass, not painted lines.
import { DataTexture, LinearFilter, Mesh, MeshPhysicalNodeMaterial, PlaneGeometry, RGBAFormat, UnsignedByteType } from 'three/webgpu';
import { float, mix, normalize, reflector, texture, transformNormalToView, uniform, uv, vec2, vec3 } from 'three/tsl';
import { crackImpact, seeded } from './ThreeJSCrackedScreen/cracks.js';

const inside = (poly, x, y) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Beyond the rings each long crack still separates two pieces: the glass between two of them leans a little, less and less outwards. */
function sectors(lines, cx, cy, ringR, random, box, data) {
  const far = (p) => Math.hypot(p[0] - cx, p[1] - cy), turn = Math.PI * 2;
  const runs = lines.filter((l) => l.w === 1.2 && Math.abs(far(l.pts[0]) - ringR) < ringR * 0.02 && far(l.pts.at(-1)) > ringR * 1.1).map(({ pts }) => {
    const track = pts.map((p) => [far(p), Math.atan2(p[1] - cy, p[0] - cx)]);
    for (let i = 1; i < track.length; i++) track[i][1] -= Math.round((track[i][1] - track[i - 1][1]) / turn) * turn;
    const lean = random() * turn, size = 0.25 + random() * 0.3;
    return { start: track[0][1], reach: track.at(-1)[0], x: Math.cos(lean) * size, y: Math.sin(lean) * size,
      angle(r) { for (let i = 1; i < track.length; i++) if (track[i][0] >= r) { const [a, b] = [track[i - 1], track[i]]; return a[1] + (b[1] - a[1]) * clamp((r - a[0]) / (b[0] - a[0] || 1), 0, 1); } return track.at(-1)[1]; } };
  }).sort((a, b) => a.start - b.start);
  if (runs.length < 2) return;
  const reach = Math.max(...runs.map((r) => r.reach));
  box(cx - reach, cy - reach, cx + reach, cy + reach, (x, y, at) => {
    const r = Math.hypot(x - cx, y - cy);
    if (r < ringR * 0.9 || r > reach) return;
    const angle = Math.atan2(y - cy, x - cx), ahead = (run) => (((angle - run.angle(r)) % turn) + turn) % turn;
    let at0 = 0, least = Infinity;
    runs.forEach((run, i) => { const a = ahead(run); if (a < least) { least = a; at0 = i; } });
    const run = runs[at0], end = Math.min(run.reach, runs[(at0 + 1) % runs.length].reach), k = clamp((end - r) / (end - ringR || 1), 0, 1);
    data[at] = clamp(data[at] + run.x * k * 127, 0, 255); data[at + 1] = clamp(data[at + 1] + run.y * k * 127, 0, 255);
  });
}

/** Red and green: tilt of the shard, 128 is flat. Blue: broken edge. Alpha: 0 where the glass is gone. Row 0 is the top. */
export function bakeDamage(width, height, hits, { pixels = 1024, hole = 0.011 } = {}) {
  const scale = pixels / Math.max(width, height), w = Math.round(width * scale), h = Math.round(height * scale);
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([128, 128, 0, 255], i * 4);
  const box = (x0, y0, x1, y1, f) => {
    for (let y = clamp(Math.floor(y0), 0, h); y < clamp(Math.ceil(y1) + 1, 0, h); y++)
      for (let x = clamp(Math.floor(x0), 0, w); x < clamp(Math.ceil(x1) + 1, 0, w); x++) f(x + 0.5, y + 0.5, (y * w + x) * 4);
  };
  for (const { u, v, seed = 1, spread = 1 } of hits) {
    const cx = u * w, cy = v * h, random = seeded(seed), { cells, lines, ringR } = crackImpact(cx, cy, Math.min(w, h), spread, random);
    sectors(lines, cx, cy, ringR, random, box, data);
    for (const { poly, off } of cells) {
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      box(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y, at) => {
        if (!inside(poly, x, y)) return;
        data[at] = clamp(128 + off[0] * 127, 0, 255); data[at + 1] = clamp(128 + off[1] * 127, 0, 255);
      });
    }
    for (const { pts, w: thick, bright } of lines) for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], r = Math.max(0.7, thick * 0.0008 * scale), long = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      box(Math.min(ax, bx) - r - 1, Math.min(ay, by) - r - 1, Math.max(ax, bx) + r + 1, Math.max(ay, by) + r + 1, (x, y, at) => {
        const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long, 0, 1);
        const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
        data[at + 2] = Math.max(data[at + 2], clamp(r + 0.5 - d, 0, 1) * bright * 255);
      });
    }
    // The bullet leaves an uneven hole with a crushed white rim.
    const teeth = Array.from({ length: 11 }, () => 0.75 + random() * 0.5), r = hole * scale;
    box(cx - r * 3, cy - r * 3, cx + r * 3, cy + r * 3, (x, y, at) => {
      const a = (Math.atan2(y - cy, x - cx) / (Math.PI * 2) + 1) * 11, k = Math.floor(a), d = Math.hypot(x - cx, y - cy);
      const edge = r * (teeth[k % 11] + (teeth[(k + 1) % 11] - teeth[k % 11]) * (a - k));
      if (d < edge) data[at + 3] = 0;
      data[at + 2] = Math.max(data[at + 2], clamp(1 - (d - edge) / (r * 0.9), 0, 1) * (d < edge ? 0 : 230));
    });
  }
  return { data, width: w, height: h };
}

/**
 * Faces +Z. Metres.
 * @param {object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {{ u: number, v: number, seed?: number, spread?: number }[]} [options.hits] 0 to 1 from the top left
 * @param {boolean} [options.mirror] true: silvered, draws the scene once more. false: window pane, open at the holes
 * @param {any} [options.dirtMap] linear, red channel, 1 is dirty
 * @param {number} [options.resolutionScale] of the mirror; less only with the user's yes
 */
export function createBrokenGlass({ width, height, hits = [], mirror = true, dirtMap, resolutionScale = 1, pixels = 1024 }) {
  const bake = () => bakeDamage(width, height, hits, { pixels });
  const first = bake(), damage = new DataTexture(first.data, first.width, first.height, RGBAFormat, UnsignedByteType);
  Object.assign(damage, { minFilter: LinearFilter, magFilter: LinearFilter, needsUpdate: true });
  const tilt = uniform(0.09);
  const d = texture(damage, vec2(uv().x, uv().y.oneMinus())), lean = d.xy.sub(128 / 255).mul(2), crack = d.b, glass = d.a;
  const dirt = dirtMap ? texture(dirtMap, uv()).r : float(0);
  const material = new MeshPhysicalNodeMaterial({ metalness: 0, ior: 1.52 });
  material.normalNode = transformNormalToView(normalize(vec3(lean.x.mul(tilt), lean.y.mul(tilt).negate(), 1)));
  // Crushed glass is a pale, rough surface that waits for light. It does not glow.
  const body = mirror ? vec3(0.012) : vec3(0.02, 0.035, 0.03);
  material.colorNode = mix(mix(vec3(0.018, 0.012, 0.008), mix(body, vec3(0.62, 0.68, 0.66), crack), glass), vec3(0.12, 0.1, 0.08), dirt.mul(0.5));
  material.roughnessNode = mix(float(0.95), mix(float(0.05), 0.4, crack.max(dirt)), glass);
  let view = null;
  if (mirror) {
    view = reflector({ resolutionScale, generateMipmaps: false, bounces: false });
    view.uvNode = view.uvNode.add(lean.mul(tilt));
    material.emissiveNode = view.rgb.mul(0.86).mul(crack.mul(0.85).oneMinus()).mul(dirt.mul(0.6).oneMinus()).mul(glass);
    material.specularIntensityNode = crack; // the mirror already answers for the reflection
  } else {
    material.transparent = true; material.depthWrite = false;
    material.opacityNode = mix(float(0.14), 0.9, crack.max(dirt.mul(0.5))).mul(glass);
  }
  const mesh = new Mesh(new PlaneGeometry(width, height), material);
  if (view) mesh.add(view.target);
  return {
    mesh, tilt, damage,
    /** Call on an impact, not per frame. Keep the list short. */
    setHits(next) { hits = next; damage.image.data.set(bake().data); damage.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); material.dispose(); damage.dispose(); view?.dispose(); },
  };
}
