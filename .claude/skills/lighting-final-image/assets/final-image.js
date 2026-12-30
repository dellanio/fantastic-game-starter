// One sun with cascaded shadows, one tone curve, one fixed exposure, a little bloom, and a list of cuts that nothing applies by itself.
import * as THREE from 'three/webgpu';
import { float, luminance, mix, pass, vec3 } from 'three/tsl';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

/** Direction toward the brightest spot of an equirectangular HDR sky, so that shadows agree with the picture. Not for compressed textures. */
export function sunDirectionFromSky(sky) {
  const { data, width, height } = sky.image, channels = data.length / (width * height);
  const value = sky.type === THREE.HalfFloatType ? (i) => THREE.DataUtils.fromHalfFloat(data[i]) : (i) => data[i];
  let best = -1, at = 0;
  for (let i = 0; i < width * height; i++) {
    const light = value(i * channels) + value(i * channels + 1) + value(i * channels + 2);
    if (light > best) { best = light; at = i; }
  }
  const u = ((at % width) + 0.5) / width, row = (Math.floor(at / width) + 0.5) / height, v = sky.flipY ? 1 - row : row;
  const around = (u - 0.5) * 2 * Math.PI, up = (v - 0.5) * Math.PI;
  return new THREE.Vector3(Math.cos(up) * Math.cos(around), Math.sin(up), Math.cos(up) * Math.sin(around));
}

/**
 * The main light. Give either `direction` (toward the sun) or `elevation` and `azimuth` in degrees; azimuth 0 is +Z, 90 is +X.
 * Shadows reach `shadowDistance` metres from the camera, sharp near and soft far, for `cascades` extra passes over the casters.
 */
export function createSun({ camera, scene, direction, elevation = 25, azimuth = 45, color = 0xffd9b0, intensity = 4, shadowDistance = 80, cascades = 3, mapSize = 2048 }) {
  const toward = direction?.clone().normalize() ?? new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth));
  const light = new THREE.DirectionalLight(color, intensity), margin = 60;
  light.position.copy(toward).multiplyScalar(50);
  light.castShadow = true;
  light.shadow.mapSize.set(mapSize, mapSize);
  Object.assign(light.shadow.camera, { near: 0.5, far: margin + shadowDistance * 3 });
  Object.assign(light.shadow, { bias: -0.0003, normalBias: 0.02 });
  const csm = new CSMShadowNode(light, { cascades, maxFar: shadowDistance, mode: 'practical', lightMargin: margin });
  csm.fade = true;
  light.shadow.shadowNode = csm;
  scene.add(light, light.target);
  const seen = new THREE.Matrix4();
  let frame = 0;
  return {
    light,
    direction: toward,
    /** Set by the cut order: the farthest cascade is drawn every other frame. */
    slowFar: false,
    /** Once per frame, before the render. createFinalImage does it when it is given the sun. */
    update() {
      frame++;
      if (!seen.equals(camera.projectionMatrix)) { seen.copy(camera.projectionMatrix); csm.updateFrustums(); }
      // Drawn on request, once a frame. Left to itself, three draws all cascades again for a mirror's camera.
      csm.lights.forEach(({ shadow }, i) => {
        shadow.autoUpdate = false;
        if (!(this.slowFar && i === cascades - 1 && frame % 2)) shadow.needsUpdate = true;
      });
    },
    dispose() { csm.dispose(); scene.remove(light, light.target); light.dispose(); },
  };
}

/**
 * @param {{ renderer, scene, camera, sun?, floor?, effect?: (picture: THREE.TextureNode) => THREE.Node, tone?: 'agx' | 'aces', exposure?: number, bloomStrength?: number, bloomThreshold?: number, contrast?: number, saturation?: number }} options
 *   Optional `effect` maps the scene texture to a TSL color node before bloom.
 *   `floor` is what createWetFloor() returns. `exposure` is set once: nothing here changes it while the game runs.
 */
export function createFinalImage({ renderer, scene, camera, sun, floor, effect, tone = 'agx', exposure = 1, bloomStrength = 0.12, bloomThreshold = 2, contrast = 1.1, saturation = 1.08 }) {
  renderer.toneMapping = tone === 'aces' ? THREE.ACESFilmicToneMapping : THREE.AgXToneMapping;
  renderer.toneMappingExposure = exposure;
  const scenePass = pass(scene, camera), source = scenePass.getTextureNode('output');
  const picture = effect ? effect(source) : source;
  let glow = bloomStrength > 0 ? bloom(picture, bloomStrength, 0.4, bloomThreshold) : null;
  const compose = () => {
    const light = (glow ? picture.rgb.add(glow.rgb) : picture.rgb).max(0);
    const grey = float(0.18); // contrast turns around middle grey, before the tone curve
    const punchy = light.div(grey).pow(vec3(contrast)).mul(grey);
    return mix(vec3(luminance(punchy)), punchy, saturation).max(0);
  };
  const pipeline = new THREE.RenderPipeline(renderer, compose());

  // Cheapest loss first. Each step stays on. Only the user decides to use them: see the skill.
  const steps = [
    floor && ['mirror at quarter resolution', () => { floor.reflection.resolutionScale = 0.25; }],
    sun && ['far shadows every other frame', () => { sun.slowFar = true; }],
    glow && ['no bloom', () => { glow.dispose(); glow = null; pipeline.outputNode = compose(); pipeline.needsUpdate = true; }],
    ['scene at 85%', () => scenePass.setResolutionScale(0.85)],
    floor && ['no mirror', () => { floor.reflection.enabled = false; }],
    ['scene at 70%', () => scenePass.setResolutionScale(0.7)],
  ].filter(Boolean);
  let level = 0;

  return {
    render() { sun?.update(); pipeline.render(); },
    /** Applies the next step and returns its name, or null when nothing is left to cut. */
    cut() { if (level >= steps.length) return null; const [name, apply] = steps[level++]; apply(); return name; },
    cuts: steps.map(([name]) => name),
    get level() { return level; },
    dispose() { glow?.dispose(); scenePass.dispose(); pipeline.dispose(); },
  };
}
