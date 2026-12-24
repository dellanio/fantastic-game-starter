import * as THREE from 'three/webgpu';

/** WebGPU where the browser has it, WebGL 2 otherwise. Add ?webgl to the address to force WebGL 2. */
export async function createRenderer(canvas: HTMLCanvasElement): Promise<THREE.WebGPURenderer> {
  const forceWebGL = new URLSearchParams(location.search).has('webgl');
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', forceWebGL });
  await renderer.init(); // before the first frame and before KTX2Loader.detectSupport()
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

export function fitToWindow(renderer: THREE.WebGPURenderer, camera: THREE.PerspectiveCamera): void {
  const fit = () => {
    renderer.setPixelRatio(devicePixelRatio); // every pixel of the screen: a cap here would blur the picture without anyone noticing
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', fit);
  fit();
}
