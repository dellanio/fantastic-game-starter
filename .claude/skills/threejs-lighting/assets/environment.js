import { AgXToneMapping, EquirectangularReflectionMapping, PCFShadowMap } from 'three/webgpu';
import { color, fog, rangeFogFactor } from 'three/tsl';

export function lightEnvironment(renderer, scene, sky) {
  sky.mapping = EquirectangularReflectionMapping;
  scene.background = scene.environment = sky;
  scene.environmentIntensity = 0.5;
  scene.fogNode = fog(color(0xbacbd9), rangeFogFactor(50, 240));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1;
}
