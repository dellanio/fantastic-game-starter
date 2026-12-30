import { AgXToneMapping, RenderPipeline } from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

export function makePicture(renderer, scene, camera) {
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1;
  const world = pass(scene, camera);
  const hdr = world.getTextureNode('output');
  const glow = bloom(hdr, 0.12, 0.4, 2);
  const pipeline = new RenderPipeline(renderer, hdr.rgb.add(glow.rgb));
  return {
    render() { pipeline.render(); },
    dispose() { glow.dispose(); world.dispose(); pipeline.dispose(); },
  };
}
