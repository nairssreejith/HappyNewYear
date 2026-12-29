import type { WebGLRenderer } from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

const DRACO_DECODER_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';
const KTX2_TRANSCODER_PATH = 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/basis/';

let dracoLoader: DRACOLoader | null = null;
let ktx2Loader: KTX2Loader | null = null;
let configuredGltfLoader: GLTFLoader | null = null;

/**
 * Returns a shared GLTFLoader configured for Draco-compressed meshes and
 * KTX2/Basis Universal compressed textures.
 *
 * For offline or self-hosted deployments, copy the decoder directories into
 * `/public/decoders/draco/` and `/public/decoders/basis/` and update the paths above.
 */
export function getOptimizedGltfLoader(renderer?: WebGLRenderer): GLTFLoader {
  if (!configuredGltfLoader) {
    configuredGltfLoader = new GLTFLoader();

    dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(DRACO_DECODER_PATH);
    configuredGltfLoader.setDRACOLoader(dracoLoader);
  }

  if (renderer && !ktx2Loader) {
    ktx2Loader = new KTX2Loader();
    ktx2Loader.setTranscoderPath(KTX2_TRANSCODER_PATH);
    ktx2Loader.detectSupport(renderer);
    configuredGltfLoader.setKTX2Loader(ktx2Loader);
  }

  return configuredGltfLoader;
}

export function disposeSharedLoaders(): void {
  dracoLoader?.dispose();
  dracoLoader = null;
  ktx2Loader?.dispose();
  ktx2Loader = null;
  configuredGltfLoader = null;
}
