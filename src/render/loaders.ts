import type { WebGPURenderer } from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Reads what tools/kit/pack.mjs writes: meshopt geometry and KTX2 textures. Call after renderer.init(). */
export function createGltfLoader(renderer: WebGPURenderer): GLTFLoader {
  const ktx2 = new KTX2Loader().setTranscoderPath('./basis/').detectSupport(renderer);
  return new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
}
