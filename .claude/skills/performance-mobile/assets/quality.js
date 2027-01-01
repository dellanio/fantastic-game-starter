// Graphics levels, automatic level and compilation before play. High never changes the approved picture.

export const LEVELS = {
  low: { lines: 720, shadowMap: 1024, contactShadow: false, reflections: false, volumetric: false, foliage: 0.35, particles: 0.35 },
  medium: { lines: 1080, shadowMap: 2048, contactShadow: true, reflections: false, volumetric: false, foliage: 0.7, particles: 0.7 },
  high: { lines: Infinity, shadowMap: Infinity, contactShadow: true, reflections: true, volumetric: true, foliage: 1, particles: 1 },
};
const ORDER = ['low', 'medium', 'high'];

/** A saved choice wins. A phone starts on low, everything else on high. */
export function startLevel({ saved, touch, width, height }) {
  if (ORDER.includes(saved)) return saved;
  return touch && Math.min(width, height) < 600 ? 'low' : 'high';
}

/**
 * @param {{ renderer?: { shadowMap: { needsUpdate?: boolean } }, lights?: any[], apply?: (flags: typeof LEVELS.high, level: string) => void }} options
 */
export function createQuality({ lights = [], apply } = {}) {
  const approved = lights.map((l) => l.shadow.mapSize.clone());
  let level = 'high';
  return {
    get level() { return level; },
    get flags() { return LEVELS[level]; },
    /** Number for setPixelRatio. On high it is the ratio of the screen. */
    pixelRatio: (width, height, ratio) => Math.min(ratio, LEVELS[level].lines / Math.min(width, height)),
    set(next) {
      if (!Object.hasOwn(LEVELS, next)) throw new Error(`Unknown graphics level ${next}`);
      level = next;
      lights.forEach(({ shadow }, i) => {
        const x = Math.min(approved[i].x, LEVELS[level].shadowMap), y = Math.min(approved[i].y, LEVELS[level].shadowMap);
        if (shadow.mapSize.x !== x || shadow.mapSize.y !== y) shadow.mapSize.set(x, y); // the renderer resizes the map on the next shadow pass
      });
      apply?.(LEVELS[level], level);
    },
  };
}

/** Returns a new level or null. target is the frame time in ms: 1000 / 60 on a computer, 1000 / 30 on a phone. */
export function createGovernor({ level, target, badSeconds = 3, goodSeconds = 15 }) {
  let at = ORDER.indexOf(level), bad = 0, good = 0, sum = 0, frames = 0, ceiling = ORDER.length - 1;
  if (at < 0 || !(target > 0)) throw new Error('The governor needs a level and a target frame time');
  const move = (to) => { at = to; bad = good = 0; return ORDER[at]; };
  return {
    update(frameMs) {
      if (!(frameMs > 0) || frameMs > 1000) { sum = frames = bad = good = 0; return null; } // hidden tab or a load
      sum += frameMs; frames++;
      if (sum < 1000) return null;
      const mean = sum / frames; sum = frames = 0;
      if (mean > target * 1.2) { bad++; good = 0; } else { bad = 0; good = mean < target * 1.05 ? good + 1 : 0; }
      if (bad >= badSeconds && at > 0) { ceiling = at - 1; return move(at - 1); }
      if (good >= goodSeconds && at < ceiling) return move(at + 1);
      return null;
    },
  };
}

/** Shows everything once, off the play, so no material compiles during it. Lights keep their state: their number changes every shader. */
export async function warmUp({ renderer, scene, camera, draw = () => renderer.render(scene, camera) }) {
  const before = [];
  scene.traverse((o) => {
    before.push([o, o.visible, o.frustumCulled]);
    o.frustumCulled = false;
    if (!hasLight(o)) o.visible = true;
  });
  try {
    await renderer.compileAsync(scene, camera);
    for (let i = 0; i < 2; i++) { draw(); await new Promise((r) => requestAnimationFrame(r)); }
  } finally {
    for (const [o, visible, culled] of before) { o.visible = visible; o.frustumCulled = culled; }
  }
}
function hasLight(object) { let found = false; object.traverse((o) => { found ||= !!o.isLight; }); return found; }
